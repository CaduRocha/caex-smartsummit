import Link from 'next/link'
import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, Chip, Tabs, NoPerm, Empty, Bar } from '@/components/ui'
import { ENTREGA, itemNome } from '@/lib/labels'
import { dt, dtHora, mb, type Row } from '@/lib/format'
import { concl } from '@/lib/entregas'

export default async function Entregas({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = 'fila' } = await searchParams
  const c = await gestaoCtx()
  if (!can(c.admin, 'entregas')) return <NoPerm />
  const ev = c.event
  if (!ev) return <div className="card"><Empty icon="cal" title="Nenhuma edição selecionada" /></div>
  const [{ data: parts }, { data: dels }, { data: pecas }] = await Promise.all([
    c.supabase.from('participations').select('*, company:companies(nome_fantasia), quota:quotas(nome)').eq('event_id', ev.id).neq('acesso', 'encerrado').order('created_at'),
    c.supabase.from('deliveries').select('*, versions:delivery_versions(*), participations!inner(event_id)').eq('participations.event_id', ev.id),
    c.supabase.from('quota_pieces').select('*, quotas!inner(event_id)').eq('quotas.event_id', ev.id),
  ])
  const ps = (parts ?? []) as Row[]
  const ds = (dels ?? []) as Row[]
  const fila = ds.filter((d) => d.status === 'analise').map((d) => ({ d, p: ps.find((p) => p.id === d.participation_id)!, v: [...(d.versions ?? [])].sort((a: Row, b: Row) => b.n - a.n)[0] })).filter((x) => x.p)
  fila.sort((a, b) => String(a.v?.created_at).localeCompare(String(b.v?.created_at)))
  const nome = (item: string, p: Row) => itemNome(item, (pecas ?? []).filter((x: Row) => x.quota_id === p.quota_id))
  const base = '/gestao/entregas'
  return (
    <>
      <PageHead crumbs={[[`${ev.nome} ${ev.edicao}`, '/gestao'], ['Entregas e obrigações']]} title="Entregas e obrigações" desc="Receba, analise e aprove os materiais enviados pelos patrocinadores." />
      <Tabs current={tab} items={[['fila', `Fila de análise (${fila.length})`, base], ['matriz', 'Por patrocinador', base + '?tab=matriz'], ['prazos', 'Prazos', base + '?tab=prazos']]} />
      {tab === 'fila' && (
        <section className="card">
          {fila.length ? (
            <div className="scroll">
              <table className="t">
                <thead><tr><th style={{ width: '26%' }}>Patrocinador</th><th style={{ width: '24%' }}>Item</th><th>Arquivo</th><th>Enviado</th><th /></tr></thead>
                <tbody>
                  {fila.map(({ d, p, v }) => (
                    <tr key={d.id}>
                      <td><div style={{ fontWeight: 500 }}>{p.company.nome_fantasia}</div><div className="sm soft">{p.quota.nome}</div></td>
                      <td>{nome(d.item, p)}</td>
                      <td className="sm"><div style={{ overflowWrap: 'anywhere' }}>v{v?.n} · {v?.file_name}</div><div className="soft">{v ? mb(v.size_bytes) : ''}</div></td>
                      <td className="sm">{dtHora(v?.created_at)}<div className="soft">{v?.enviado_por_nome}</div></td>
                      <td><Link className="btn sm pri" href={`/gestao/entregas/${d.id}`}>Analisar</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty title="Nada aguardando análise" text="Quando um patrocinador enviar um arquivo, ele aparece aqui." />}
        </section>
      )}
      {tab === 'matriz' && (
        <section className="card">
          {ps.length ? (
            <div className="scroll">
              <table className="t">
                <thead><tr><th style={{ width: '24%' }}>Patrocinador</th><th>Logomarca</th><th>Brandbook</th><th>Artes</th><th style={{ width: '16%' }}>Conclusão</th></tr></thead>
                <tbody>
                  {ps.map((p) => {
                    const mine = ds.filter((d) => d.participation_id === p.id)
                    const g = (i: string) => mine.find((d) => d.item === i)
                    const arts = mine.filter((d) => d.item.startsWith('art:'))
                    const ao = arts.filter((d) => d.status === 'aprovado').length
                    const tone = arts.some((d) => d.status === 'correcao') ? 'er' : arts.some((d) => d.status === 'analise') ? 'in' : ao === arts.length && ao ? 'ok' : 'mu'
                    const bb = g('brandbook')
                    return (
                      <tr key={p.id}>
                        <td><Link href={`/gestao/patrocinadores/${p.id}?tab=entregas`} style={{ color: 'var(--ink)' }}>{p.company.nome_fantasia}</Link><div className="sm soft">{p.quota.nome}</div></td>
                        <td><Chip t={ENTREGA[g('logo')?.status ?? 'pendente']} /></td>
                        <td><Chip t={bb?.tem_brandbook === null && bb?.status === 'pendente' ? ['Não informado', 'mu'] : ENTREGA[bb?.status ?? 'pendente']} /></td>
                        <td><span className={`chip ${tone}`}>{ao} de {arts.length} aprovadas</span></td>
                        <td><Bar pct={concl(mine)} /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : <Empty icon="bld" title="Nenhum patrocinador nesta edição" />}
        </section>
      )}
      {tab === 'prazos' && (
        <section className="card">
          <div className="row pad" style={{ justifyContent: 'space-between' }}>
            <div><h2 style={{ fontSize: 17 }}>Prazos desta edição</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>Este é o padrão da edição e vale para todos. Para uma empresa específica, abra o patrocinador → aba Entregas → Prazos desta empresa.</p></div>
            {can(c.admin, 'eventos', 'editar') && <Link className="btn sm" href={`/gestao/eventos/${ev.id}?tab=prazos`}>Alterar prazos</Link>}
          </div>
          <div className="scroll">
            <table className="t">
              <thead><tr><th style={{ width: '40%' }}>Obrigação</th><th>Prazo</th><th>Regra</th></tr></thead>
              <tbody>
                <tr><td style={{ fontWeight: 500 }}>Logomarca vetorizada</td><td>{ev.prazo_logo ? dt(ev.prazo_logo) : <span className="chip wa">A definir</span>}</td><td className="sm mut">Obrigatória. AI, EPS, SVG ou PDF vetorial.</td></tr>
                <tr><td style={{ fontWeight: 500 }}>Manual da marca (Brandbook)</td><td>{ev.prazo_brandbook ? dt(ev.prazo_brandbook) : <span className="chip wa">A definir</span>}</td><td className="sm mut">Opcional quando a empresa não possui.</td></tr>
                <tr><td style={{ fontWeight: 500 }}>Artes do estande</td><td>{ev.prazo_artes ? dt(ev.prazo_artes) : <span className="chip wa">A definir</span>}</td><td className="sm mut">Tamanho 1:1, mínimo 150 DPI, com sangria de 5 cm. Peças por cota.</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
