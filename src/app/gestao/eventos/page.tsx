import Link from 'next/link'
import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, Chip, NoPerm, Empty } from '@/components/ui'
import { EVENT_STATUS } from '@/lib/labels'
import { dt } from '@/lib/format'
import { Icon } from '@/components/Icon'

export default async function Eventos() {
  const c = await gestaoCtx()
  if (!can(c.admin, 'eventos')) return <NoPerm />
  const { data: counts } = await c.supabase.from('participations').select('event_id')
  const n = (id: string) => (counts ?? []).filter((x) => x.event_id === id).length
  return (
    <>
      <PageHead
        crumbs={[['Eventos']]}
        title="Eventos e edições"
        desc="Cada edição mantém cotas, patrocinadores, entregas e mensagens próprios."
        actions={can(c.admin, 'eventos', 'criar') ? <Link className="btn pri" href="/gestao/eventos/novo"><Icon n="plus" s={16} w={2} />Nova edição</Link> : undefined}
      />
      <section className="card">
        {c.events.length ? (
          <div className="scroll">
            <table className="t">
              <thead><tr><th style={{ width: '32%' }}>Edição</th><th>Datas</th><th>Local</th><th>Patrocinadores</th><th>Status</th><th /></tr></thead>
              <tbody>
                {c.events.map((e) => (
                  <tr key={e.id} className="cl">
                    <td><Link href={`/gestao/eventos/${e.id}`} style={{ color: 'var(--ink)' }}>{e.nome} {e.edicao}</Link><div className="sm soft">/{e.slug}</div></td>
                    <td>{dt(e.inicio)} a {dt(e.fim)}</td>
                    <td>{e.local}</td>
                    <td>{n(e.id)}</td>
                    <td><Chip t={EVENT_STATUS[e.status]} /> {e.id === c.event?.id && <span className="chip br">Selecionada</span>}</td>
                    <td>{e.id !== c.event?.id && e.status !== 'arquivada' && <a className="btn sm" href={`/gestao/evento?id=${e.id}`}>Selecionar</a>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon="cal" title="Nenhuma edição" text="Rode o arquivo 02_carga_ss27.sql ou crie a primeira edição." />
        )}
      </section>
    </>
  )
}
