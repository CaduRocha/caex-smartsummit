import Link from 'next/link'
import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, Bar, Chip, Empty, NoPerm } from '@/components/ui'
import { concl, situacao, atrasado, evDe } from '@/lib/entregas'
import { diasAte, dt, dtHora, type Row } from '@/lib/format'

export default async function Dashboard() {
  const c = await gestaoCtx()
  if (!can(c.admin, 'dashboard')) return <NoPerm />
  const ev = c.event
  if (!ev)
    return (
      <div className="card">
        <Empty icon="cal" title="Nenhuma edição cadastrada" text="Crie a primeira edição do evento para começar.">
          {can(c.admin, 'eventos', 'criar') && <Link className="btn pri" href="/gestao/eventos/novo">Criar edição</Link>}
        </Empty>
      </div>
    )
  const [{ data: parts }, { data: dels }, { data: logs }, { count: unread }] = await Promise.all([
    c.supabase.from('participations').select('*, company:companies(nome_fantasia), quota:quotas(nome)').eq('event_id', ev.id).order('created_at'),
    c.supabase.from('deliveries').select('*, participations!inner(event_id)').eq('participations.event_id', ev.id),
    c.supabase.from('audit_log').select('*').eq('event_id', ev.id).order('at', { ascending: false }).limit(5),
    c.supabase.from('threads').select('id, participations!inner(event_id)', { count: 'exact', head: true }).eq('participations.event_id', ev.id).eq('lida_gestao', false),
  ])
  const ps = (parts ?? []) as Row[]
  const ds = ((dels ?? []) as Row[]).filter((d) => ps.find((p) => p.id === d.participation_id)?.acesso !== 'encerrado')
  const byP = (pid: string) => ds.filter((d) => d.participation_id === pid)
  const k = {
    pend: ds.filter((d) => d.status === 'pendente' || d.status === 'correcao').length,
    anal: ds.filter((d) => d.status === 'analise').length,
    apr: ds.filter((d) => d.status === 'aprovado').length,
    atr: ds.filter((d) => atrasado(d, evDe(ev, ps.find((p) => p.id === d.participation_id)))).length,
    tot: ds.filter((d) => d.status !== 'na').length,
  }
  const dias = diasAte(ev.inicio)
  const prazos: [string, string | null][] = [['Logomarca', ev.prazo_logo], ['Brandbook', ev.prazo_brandbook], ['Artes do estande', ev.prazo_artes]]
  return (
    <>
      <PageHead
        crumbs={[['Dashboard']]}
        title="Visão geral da edição"
        desc="Andamento das entregas e da comunicação com os patrocinadores."
        actions={dias != null && dias > 0 ? <div className="card row" style={{ padding: '10px 14px', gap: 10 }}><span style={{ fontSize: 22, fontWeight: 600 }}>{dias}</span><span className="sm mut" style={{ lineHeight: 1.3 }}>dias para<br />o evento</span></div> : undefined}
      />
      <div className="kpis">
        <div className="kpi"><div className="sm mut">Patrocinadores</div><div className="v">{ps.length}</div><div className="s">{ps.filter((p) => p.acesso === 'ativo').length} com acesso ativo</div></div>
        <div className="kpi"><div className="sm mut">Entregas pendentes</div><div className="v">{k.pend}</div><div className="s">não enviadas ou em correção</div></div>
        <div className="kpi"><div className="sm mut">Em análise</div><div className="v" style={{ color: 'var(--acci)' }}>{k.anal}</div><div className="s">aguardando a Gestão</div></div>
        <div className="kpi"><div className="sm mut">Aprovadas</div><div className="v" style={{ color: 'var(--ok)' }}>{k.apr}</div><div className="s">de {k.tot} itens</div></div>
        <div className="kpi" style={k.atr ? { borderColor: '#FECACA' } : undefined}><div className="sm mut">Atrasadas</div><div className="v" style={{ color: k.atr ? 'var(--er)' : undefined }}>{k.atr}</div><div className="s">prazo vencido</div></div>
      </div>
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <section className="card" style={{ flex: '999 1 560px' }}>
          <div className="row pad" style={{ justifyContent: 'space-between' }}>
            <div><h2 style={{ fontSize: 17 }}>Patrocinadores</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>Conclusão das entregas por empresa</p></div>
            <Link className="btn sm" href="/gestao/patrocinadores">Ver todos</Link>
          </div>
          {ps.length ? (
            <div className="scroll">
              <table className="t">
                <thead><tr><th style={{ width: '38%' }}>Empresa</th><th>Cota</th><th style={{ width: '26%' }}>Conclusão</th><th>Situação</th></tr></thead>
                <tbody>
                  {ps.slice(0, 8).map((p) => (
                    <tr key={p.id} className="cl">
                      <td><Link href={`/gestao/patrocinadores/${p.id}`} style={{ color: 'var(--ink)' }}>{p.company.nome_fantasia}</Link></td>
                      <td>{p.quota.nome}</td>
                      <td><Bar pct={concl(byP(p.id))} /></td>
                      <td><Chip t={situacao(p, byP(p.id), evDe(ev, p))} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty icon="bld" title="Nenhum patrocinador nesta edição" text="Cadastre a primeira empresa, defina a cota e libere o acesso aos contatos.">
              {can(c.admin, 'patrocinadores', 'criar') && <Link className="btn pri" href="/gestao/patrocinadores/novo">Cadastrar patrocinador</Link>}
            </Empty>
          )}
        </section>
        <aside style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card pad">
            <h2 style={{ fontSize: 17, marginBottom: 14 }}>Pendências e prazos</h2>
            {[
              k.anal ? [`${k.anal} ${k.anal === 1 ? 'entrega aguardando' : 'entregas aguardando'} análise`, '/gestao/entregas', 'Analisar'] : null,
              unread ? [`${unread} ${unread === 1 ? 'mensagem não lida' : 'mensagens não lidas'}`, '/gestao/comunicacao?f=naolidas', 'Responder'] : null,
            ]
              .filter(Boolean)
              .map((x) => (
                <div key={x![0]} className="row" style={{ flexWrap: 'nowrap', marginBottom: 12 }}>
                  <span className="dot" style={{ background: '#0F766E' }} />
                  <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{x![0]}</span>
                  <Link className="sm" href={x![1]}>{x![2]}</Link>
                </div>
              ))}
            {prazos.map(([l, d]) => (
              <div key={l} className="row" style={{ flexWrap: 'nowrap', marginBottom: 10, fontSize: 14 }}>
                <span className="dot" style={{ background: '#94A3B8' }} />
                <span style={{ flex: 1 }}>{l}</span>
                <span className="soft">{d ? dt(d) : 'Prazo a definir'}</span>
              </div>
            ))}
            {can(c.admin, 'eventos', 'editar') && <Link className="sm" href={`/gestao/eventos/${ev.id}?tab=prazos`}>Alterar prazos</Link>}
          </section>
          <section className="card pad">
            <h2 style={{ fontSize: 17, marginBottom: 14 }}>Atividades recentes</h2>
            {(logs ?? []).length ? (
              (logs ?? []).map((a: Row) => (
                <div key={a.id} style={{ fontSize: 14, marginBottom: 12 }}>
                  <b style={{ fontWeight: 500 }}>{a.user_nome}</b> · {a.acao}{a.alvo ? `: ${a.alvo}` : ''}
                  <div className="sm soft">{dtHora(a.at)}</div>
                </div>
              ))
            ) : (
              <p className="sm mut" style={{ margin: 0 }}>Sem atividades registradas.</p>
            )}
          </section>
        </aside>
      </div>
    </>
  )
}
