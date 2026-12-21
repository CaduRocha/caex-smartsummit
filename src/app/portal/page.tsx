import Link from 'next/link'
import { portalCtx } from '@/lib/ctx'
import { Chip } from '@/components/ui'
import { Icon } from '@/components/Icon'
import { ENTREGA, itemNome } from '@/lib/labels'
import { ddmm, diasAte, dt, dtHora, type Row } from '@/lib/format'
import { prazoDe, ordemItem, atrasado } from '@/lib/entregas'
import { mb } from '@/lib/format'

export default async function Inicio() {
  const c = await portalCtx()
  const { event: ev, quota: q, deliveries } = c
  const nome = (c.preview ? 'equipe' : c.contact?.nome?.split(' ')[0]) ?? ''
  const its = deliveries.filter((d) => d.status !== 'na')
  const done = its.filter((d) => d.status === 'aprovado').length
  const pc = its.length ? Math.round((100 * done) / its.length) : 0
  const ord: Record<string, number> = { correcao: 0, pendente: 1, analise: 2, aprovado: 3, na: 4 }
  const sorted = [...deliveries].sort((a, b) => ord[a.status] - ord[b.status] || ordemItem(a.item) - ordemItem(b.item))
  const first = sorted.find((d) => d.status === 'correcao' || d.status === 'pendente')
  const dias = diasAte(ev.inicio)
  const { data: docs } = await c.supabase.from('documents').select('id, nome, size_bytes').eq('event_id', ev.id).or(`quota_id.is.null,quota_id.eq.${c.part.quota_id}`).order('created_at', { ascending: false }).limit(5)
  const C = 251.3
  const href = (d: Row) => (d.item.startsWith('art:') ? '/portal/materiais' : '/portal/identidade')
  const desc = (d: Row) => {
    const lv = d.versions?.[d.versions.length - 1]
    if (d.status === 'correcao') return lv?.feedback ?? 'A organização pediu uma correção.'
    if (d.status === 'analise') return `Versão ${lv?.n} enviada em ${dtHora(lv?.created_at).slice(0, 10)}. Em análise.`
    if (d.status === 'aprovado') return `Versão ${lv?.n} aprovada.`
    if (d.status === 'na') return 'A empresa informou que não tem brandbook.'
    if (d.item === 'logo') return 'Obrigatória. AI, EPS, SVG ou PDF vetorial.'
    if (d.item === 'brandbook') return 'Opcional. Informe se a empresa tem manual da marca.'
    return 'Tamanho 1:1, mínimo 150 DPI, com sangria de 5 cm.'
  }
  const prazos = ([['Logomarca vetorizada', ev.prazo_logo], ['Manual da marca', ev.prazo_brandbook], ['Artes do estande', ev.prazo_artes]] as [string, string | null][]).filter((x) => x[1]).sort((a, b) => a[1]!.localeCompare(b[1]!))
  return (
    <>
      <section className="card" style={{ padding: '24px 28px', borderRadius: 16 }}>
        <div className="row" style={{ gap: 28 }}>
          <div style={{ position: 'relative', width: 96, height: 96, flex: 'none' }}>
            <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={`${pc}% concluído`}>
              <circle cx="48" cy="48" r="40" fill="none" stroke="#F1E8FA" strokeWidth="9" />
              <circle cx="48" cy="48" r="40" fill="none" stroke="#4E008E" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${((C * pc) / 100).toFixed(1)} ${C}`} transform="rotate(-90 48 48)" />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: '#000049' }}>{pc}%</div>
          </div>
          <div style={{ flex: '1 1 300px' }}>
            <h1 style={{ fontSize: 26 }}>Olá{nome ? `, ${nome}` : ''}. {its.length - done ? `Faltam ${its.length - done} ${its.length - done > 1 ? 'itens' : 'item'}.` : 'Tudo concluído!'}</h1>
            <p className="mut" style={{ margin: '6px 0 0' }}>{done} de {its.length} itens da cota {q.nome} concluídos. {ev.nome} {ev.edicao}: {dt(ev.inicio)} a {dt(ev.fim)}, no {ev.local}{dias != null && dias > 0 ? `, daqui a ${dias} dias` : ''}.</p>
          </div>
          {first && !c.readOnly && <Link className="btn pri" href={href(first)} style={{ height: 44 }}>Continuar pendências<Icon n="arr" s={16} w={2} /></Link>}
        </div>
      </section>
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <section style={{ flex: '999 1 520px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ fontSize: 17 }}>Suas entregas</h2><span className="sm mut">Ordenadas por prioridade</span></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 14 }}>
            {sorted.map((d) => {
              const pz = prazoDe(d.item, ev)
              const late = atrasado(d, ev)
              return (
                <Link key={d.id} className="ocard" href={href(d)} style={d.status === 'correcao' || late ? { borderColor: '#FECACA' } : undefined}>
                  <span className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <h3 style={{ fontSize: 15 }}>{itemNome(d.item, c.pecas)}</h3>
                    <Chip t={d.item === 'brandbook' && d.tem_brandbook === null && d.status === 'pendente' ? ['Não informado', 'mu'] : ENTREGA[d.status]} />
                  </span>
                  <span className="sm mut" style={{ lineHeight: 1.5 }}>{desc(d)}</span>
                  <span className="row" style={{ justifyContent: 'space-between', marginTop: 'auto' }}>
                    <span className="sm" style={{ color: late || d.status === 'correcao' ? 'var(--er)' : 'var(--mut)', fontWeight: 500 }}>{pz ? `${late ? 'Venceu em' : 'Até'} ${ddmm(pz)}` : 'Prazo a definir'}</span>
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--acci)' }}>{d.status === 'pendente' ? 'Enviar' : d.status === 'correcao' ? 'Enviar nova versão' : 'Ver'}</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
        <aside style={{ flex: '1 1 290px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card pad">
            <h2 style={{ fontSize: 17, marginBottom: 14 }}>Prazos</h2>
            {prazos.length ? prazos.map(([t, d]) => (
              <div key={t} className="row" style={{ flexWrap: 'nowrap', gap: 14, marginBottom: 12 }}>
                <div className="br" style={{ width: 52, textAlign: 'center', borderRadius: 8, padding: '6px 0', flex: 'none', fontWeight: 700 }}>{ddmm(d)}</div>
                <span style={{ fontSize: 14, fontWeight: 500 }}>{t}</span>
              </div>
            )) : <p className="sm mut" style={{ margin: 0 }}>A organização ainda vai definir os prazos.</p>}
            <Link className="sm" href="/portal/ajuda">Ver o cronograma completo no manual</Link>
          </section>
          <section className="card pad">
            <h2 style={{ fontSize: 17, marginBottom: 14 }}>Documentos importantes</h2>
            {(docs ?? []).length ? (docs ?? []).map((d) => (
              <div key={d.id} className="row" style={{ flexWrap: 'nowrap', gap: 10, marginBottom: 10 }}>
                <span style={{ color: 'var(--acci)', flex: 'none' }}><Icon n="file" s={18} /></span>
                <a href={`/documento?id=${d.id}`} style={{ flex: 1, fontSize: 14, fontWeight: 500, overflowWrap: 'anywhere' }}>{d.nome}</a>
                <span className="sm soft" style={{ flex: 'none' }}>{mb(d.size_bytes)}</span>
              </div>
            )) : <p className="sm mut" style={{ margin: 0 }}>Nenhum documento publicado ainda.</p>}
            <Link className="sm" href="/portal/documentos">Ver todos os documentos</Link>
          </section>
          <section className="card pad">
            <h2 style={{ fontSize: 17, marginBottom: 6 }}>Precisa de ajuda?</h2>
            <p className="sm mut" style={{ margin: '0 0 12px' }}>Fale com a organização pelo portal.</p>
            {!c.readOnly && <Link className="btn sm pri" href="/portal/mensagens?novo=1"><Icon n="mail" s={16} />Enviar mensagem</Link>}
          </section>
        </aside>
      </div>
    </>
  )
}
