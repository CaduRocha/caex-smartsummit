import { portalCtx } from '@/lib/ctx'
import { PageHead } from '@/components/ui'
import { Submit } from '@/components/client'
import { Icon } from '@/components/Icon'
import { updateMyProfile, changePassword } from '../actions'

export default async function Acesso() {
  const c = await portalCtx()
  const k = c.contact
  const dis = c.preview
  return (
    <>
      <PageHead crumbs={[['Meu acesso']]} title="Meu acesso" desc="Seus dados de usuário, senha e sessão." />
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <form action={updateMyProfile} className="card pad" style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ fontSize: 17 }}>Dados do usuário</h2>
          <div className="f"><label htmlFor="n">Nome</label><input id="n" name="nome" className="in-t" defaultValue={k?.nome ?? ''} disabled={dis} /></div>
          <div className="f"><label>E-mail de acesso</label><input className="in-t" value={k?.email ?? c.user.email ?? ''} disabled /><small>Para trocar o e-mail, peça à organização.</small></div>
          <div className="f"><label htmlFor="t">Telefone</label><input id="t" name="telefone" type="tel" className="in-t" defaultValue={k?.telefone ?? ''} disabled={dis} /></div>
          <div className="f"><label htmlFor="cg">Cargo</label><input id="cg" name="cargo" className="in-t" defaultValue={k?.cargo ?? ''} disabled={dis} /></div>
          {!dis && <div className="row"><Submit>Salvar dados</Submit></div>}
        </form>
        <form action={changePassword} className="card pad" style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ fontSize: 17 }}>Alterar senha</h2>
          <div className="f"><label htmlFor="s1">Nova senha</label><input id="s1" name="senha" type="password" autoComplete="new-password" className="in-t" disabled={dis} /><small>Mínimo de 8 caracteres, com maiúscula e número.</small></div>
          <div className="f"><label htmlFor="s2">Confirmar nova senha</label><input id="s2" name="confirmar" type="password" autoComplete="new-password" className="in-t" disabled={dis} /></div>
          {!dis && <div className="row"><Submit>Alterar senha</Submit></div>}
        </form>
      </div>
      {!dis && (
        <section className="card pad row" style={{ justifyContent: 'space-between' }}>
          <div><h2 style={{ fontSize: 17 }}>Sessão</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>Autenticação gerenciada pelo Supabase Auth.</p></div>
          <a className="btn" href="/sair"><Icon n="out" s={16} />Encerrar sessão</a>
        </section>
      )}
    </>
  )
}
