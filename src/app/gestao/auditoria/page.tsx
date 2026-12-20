import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, NoPerm, Empty } from '@/components/ui'
import { dtHora, type Row } from '@/lib/format'

export default async function Auditoria() {
  const c = await gestaoCtx()
  if (!can(c.admin, 'configuracoes')) return <NoPerm />
  const { data } = await c.supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(300)
  const ev = (id: string | null) => (id ? c.events.find((e) => e.id === id) : null)
  return (
    <>
      <PageHead crumbs={[['Auditoria']]} title="Registro de auditoria" desc="Toda ação relevante fica registrada com autor e horário. Os registros não podem ser apagados." />
      <section className="card">
        {(data ?? []).length ? (
          <div className="scroll">
            <table className="t">
              <thead><tr><th>Quando</th><th>Quem</th><th style={{ width: '36%' }}>Ação</th><th>Alvo</th><th>Edição</th></tr></thead>
              <tbody>{(data ?? []).map((a: Row) => { const e = ev(a.event_id); return <tr key={a.id}><td className="sm" style={{ whiteSpace: 'nowrap' }}>{dtHora(a.at)}</td><td>{a.user_nome}</td><td>{a.acao}</td><td className="sm">{a.alvo}</td><td className="sm">{e ? `${e.nome} ${e.edicao}` : 'Plataforma'}</td></tr> })}</tbody>
            </table>
          </div>
        ) : <Empty icon="list" title="Nenhum registro ainda" />}
        <p className="pad sm soft" style={{ margin: 0, borderTop: '1px solid var(--line2)' }}>Últimos 300 registros.</p>
      </section>
    </>
  )
}
