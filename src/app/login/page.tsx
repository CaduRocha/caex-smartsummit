import Link from 'next/link'
import { AuthShell } from '@/components/auth/AuthShell'
import { Icon } from '@/components/Icon'
import { Submit } from '@/components/client'
import { login } from './actions'
import { HashRedirect } from './HashRedirect'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return (
    <AuthShell>
      <HashRedirect />
      <h2 style={{ fontSize: 28 }}>Entrar no CAEX</h2>
      <p className="mut" style={{ margin: '8px 0 28px' }}>Use o e-mail cadastrado pela organização do evento.</p>
      <form action={login} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <input type="hidden" name="next" value={next ?? ''} />
        <div className="f">
          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="username" required className="in-t" placeholder="nome@empresa.com.br" />
        </div>
        <div className="f">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <label htmlFor="senha">Senha</label>
            <Link href="/esqueci-senha" style={{ fontSize: 14 }}>Esqueci minha senha</Link>
          </div>
          <input id="senha" name="senha" type="password" autoComplete="current-password" required className="in-t" />
        </div>
        <Submit className="btn dark" style={{ height: 48 }} pending="Entrando…">Entrar</Submit>
      </form>
      <div className="card" style={{ marginTop: 24, padding: '14px 16px', display: 'flex', gap: 12 }}>
        <span style={{ color: 'var(--acci)' }}><Icon n="mail" s={20} /></span>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--mu)' }}>
          <b style={{ fontWeight: 600, color: 'var(--ink)' }}>Primeiro acesso?</b> Abra o link do convite enviado para o seu e-mail para criar a senha, ou use a senha provisória que a organização passou.
        </p>
      </div>
    </AuthShell>
  )
}
