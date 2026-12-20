import Link from 'next/link'
import { gestaoCtx } from '@/lib/ctx'
import { can, MODULOS, ACOES, permsDe } from '@/lib/perms'
import { PageHead, NoPerm, Tabs } from '@/components/ui'
import { Submit, Confirm, AccessModeFields } from '@/components/client'
import { Icon } from '@/components/Icon'
import { PERFIS, EVENT_STATUS } from '@/lib/labels'
import { dtHora, ini, type Row } from '@/lib/format'
import { createAdmin, updateAdmin, resetAdminAccess, deleteAdmin } from '../actions'

export default async function Usuarios({ searchParams }: { searchParams: Promise<{ tab?: string; novo?: string; edit?: string }> }) {
  const { tab = 'usuarios', novo, edit } = await searchParams
  const c = await gestaoCtx()
  if (!can(c.admin, 'usuarios')) return <NoPerm />
  const adm = can(c.admin, 'usuarios', 'admin')
  const [{ data: users }, { data: links }] = await Promise.all([
    c.supabase.from('admin_users').select('*').order('nome'),
    c.supabase.from('admin_user_events').select('*'),
  ])
  const evName = (id: string) => c.events.find((e) => e.id === id)
  const evsOf = (u: Row) => (u.perfil === 'admin_geral' || u.todos_eventos ? ['*'] : (links ?? []).filter((l) => l.user_id === u.user_id).map((l) => l.event_id))
  const editing = edit ? (users ?? []).find((u) => u.user_id === edit) : null
  return (
    <>
      <PageHead
        crumbs={[['Usuários e permissões']]}
        title="Usuários e permissões"
        desc="Equipe da organização com acesso à Gestão. Contatos de patrocinadores são gerenciados em cada empresa."
        actions={adm ? <Link className="btn pri" href="/gestao/usuarios?novo=1"><Icon n="plus" s={16} w={2} />Adicionar usuário</Link> : undefined}
      />
      <Tabs current={tab} items={[['usuarios', `Usuários (${(users ?? []).length})`, '/gestao/usuarios'], ['perfis', 'Perfis e permissões', '/gestao/usuarios?tab=perfis']]} />
      {novo && adm && (
        <form action={createAdmin} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ fontSize: 17 }}>Adicionar usuário da Gestão</h2><Link className="btn sm ghost" href="/gestao/usuarios">Cancelar</Link></div>
          <div className="grid2">
            <div className="f"><label htmlFor="nome">Nome</label><input id="nome" name="nome" className="in-t" required /></div>
            <div className="f"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" className="in-t" required /></div>
          </div>
          <PerfilEventos events={c.events} perfil="operacional" eventos={c.event ? [c.event.id] : []} />
          <AccessModeFields allowLater={false} />
          <div className="row"><Submit>Adicionar usuário</Submit></div>
        </form>
      )}
      {editing && adm && (
        <form action={updateAdmin} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <input type="hidden" name="user_id" value={editing.user_id} />
          <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ fontSize: 17 }}>Editar {editing.nome}</h2><Link className="btn sm ghost" href="/gestao/usuarios">Fechar</Link></div>
          <div className="grid2">
            <div className="f"><label htmlFor="en">Nome</label><input id="en" name="nome" className="in-t" defaultValue={editing.nome} /></div>
            <div className="f"><label>E-mail</label><input className="in-t" value={editing.email} disabled /></div>
          </div>
          <PerfilEventos events={c.events} perfil={editing.perfil} eventos={evsOf(editing)} />
          <div className="f">
            <label className="chk"><input type="checkbox" name="custom" />Ajustar permissões manualmente (sem isso, vale o padrão do perfil)</label>
            <div className="scroll" style={{ border: '1px solid var(--line)', borderRadius: 10 }}>
              <table className="t">
                <thead><tr><th>Módulo</th>{ACOES.map(([, l]) => <th key={l} style={{ textAlign: 'center' }}>{l}</th>)}</tr></thead>
                <tbody>{MODULOS.map(([m, l]) => <tr key={m}><td style={{ fontWeight: 500, fontSize: 13 }}>{l}</td>{ACOES.map(([a]) => <td key={a} style={{ textAlign: 'center' }}><input type="checkbox" name={`p_${m}_${a}`} aria-label={`${l}: ${a}`} defaultChecked={(editing.permissions?.[m] ?? []).includes(a)} style={{ width: 18, height: 18, accentColor: 'var(--acci)' }} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          </div>
          <label className="chk"><input type="checkbox" name="ativo" defaultChecked={editing.ativo} />Usuário ativo</label>
          <div className="row"><Submit>Salvar alterações</Submit></div>
        </form>
      )}
      {editing && adm && (
        <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: 17 }}>Acesso de {editing.nome}</h2>
          <div className="row">
            <form action={resetAdminAccess}><input type="hidden" name="user_id" value={editing.user_id} /><input type="hidden" name="modo" value="convite" /><Submit className="btn sm"><Icon n="send" s={14} />Enviar link para definir senha</Submit></form>
            <form action={resetAdminAccess} className="row"><input type="hidden" name="user_id" value={editing.user_id} /><input type="hidden" name="modo" value="senha" /><input name="senha" className="in-t" style={{ width: 220, height: 36 }} placeholder="Nova senha provisória" minLength={8} required aria-label="Nova senha provisória" autoComplete="off" /><Submit className="btn sm">Definir senha provisória</Submit></form>
            {editing.user_id !== c.user.id && <form action={deleteAdmin}><input type="hidden" name="user_id" value={editing.user_id} /><Confirm label="Confirmar: excluir usuário"><Icon n="x" s={14} />Excluir usuário</Confirm></form>}
          </div>
        </section>
      )}
      {tab === 'usuarios' && (
        <section className="card">
          <div className="scroll">
            <table className="t">
              <thead><tr><th style={{ width: '30%' }}>Usuário</th><th>Perfil</th><th>Edições</th><th>Status</th><th>Último acesso</th><th /></tr></thead>
              <tbody>
                {(users ?? []).map((u: Row) => {
                  const es = evsOf(u)
                  return (
                    <tr key={u.user_id}>
                      <td><div className="row" style={{ flexWrap: 'nowrap', gap: 10 }}><span style={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', background: 'var(--tint)', color: 'var(--acci)', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{ini(u.nome)}</span><div><div style={{ fontWeight: 500 }}>{u.nome}</div><div className="sm soft">{u.email}</div></div></div></td>
                      <td>{PERFIS[u.perfil]?.[0]}</td>
                      <td className="sm">{es.includes('*') ? 'Todas' : es.map((id) => { const e = evName(id); return e ? `${e.nome} ${e.edicao}` : '' }).join(', ') || '—'}</td>
                      <td>{u.ativo ? <span className="chip ok">Ativo</span> : <span className="chip mu">Desativado</span>}</td>
                      <td className="sm">{u.ultimo_acesso ? dtHora(u.ultimo_acesso) : '—'}</td>
                      <td>{adm && <Link className="btn sm" href={`/gestao/usuarios?edit=${u.user_id}`}>Editar</Link>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {tab === 'perfis' && (
        <>
          <div className="grid2">{Object.entries(PERFIS).map(([k, [n, d]]) => <div key={k} className="card pad"><b style={{ fontWeight: 600 }}>{n}</b><p className="sm mut" style={{ margin: '6px 0 0' }}>{d}</p></div>)}</div>
          <section className="card">
            <div className="pad"><h2 style={{ fontSize: 17 }}>Permissões padrão por perfil</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>Aplicadas também no banco de dados (RLS).</p></div>
            <div className="scroll"><table className="t"><thead><tr><th>Módulo</th>{Object.values(PERFIS).map(([n]) => <th key={n}>{n}</th>)}</tr></thead>
              <tbody>{MODULOS.map(([m, l]) => <tr key={m}><td style={{ fontWeight: 500 }}>{l}</td>{Object.keys(PERFIS).map((k) => { const a = permsDe(k)[m]; return <td key={k} className="sm">{a.length === 6 ? 'Total' : a.length ? a.map((x) => ACOES.find((y) => y[0] === x)![1]).join(', ') : '—'}</td> })}</tr>)}</tbody></table></div>
          </section>
        </>
      )}
    </>
  )

  function PerfilEventos({ events, perfil, eventos }: { events: Row[]; perfil: string; eventos: string[] }) {
    return (
      <>
        <div className="f"><span className="lbl">Perfil de acesso</span>
          <div style={{ display: 'grid', gap: 8 }}>{Object.entries(PERFIS).map(([k, [n, d]]) => <label key={k} className="opt"><input type="radio" name="perfil" value={k} defaultChecked={perfil === k} /><span><b style={{ fontWeight: 600 }}>{n}</b><br /><span className="sm mut">{d}</span></span></label>)}</div>
        </div>
        <div className="f"><span className="lbl">Edições autorizadas</span><small style={{ marginTop: -2 }}>O Administrador geral acessa todas, independentemente desta escolha.</small>
          <div style={{ display: 'grid', gap: 8 }}>{events.map((e) => <label key={e.id} className="chk"><input type="checkbox" name="eventos" value={e.id} defaultChecked={eventos.includes('*') || eventos.includes(e.id)} />{e.nome} {e.edicao} <span className={`chip ${EVENT_STATUS[e.status]?.[1]}`}>{EVENT_STATUS[e.status]?.[0]}</span></label>)}</div>
        </div>
      </>
    )
  }
}
