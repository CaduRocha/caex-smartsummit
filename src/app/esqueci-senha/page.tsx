import Link from 'next/link'
import { AuthShell } from '@/components/auth/AuthShell'
import { Icon } from '@/components/Icon'
import { Submit } from '@/components/client'
import { esqueci } from '../login/actions'

export default async function Esqueci({ searchParams }: { searchParams: Promise<{ enviado?: string }> }) {
  const { enviado } = await searchParams
  return (
    <AuthShell>
      {enviado ? (
        <>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--okb)', color: 'var(--ok)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon n="mail" s={24} />
          </div>
          <h2 style={{ fontSize: 26, marginTop: 18 }}>Verifique o seu e-mail</h2>
          <p className="mut">Se o endereço estiver cadastrado, você vai receber um link para criar uma nova senha.</p>
          <Link className="btn" href="/login" style={{ marginTop: 12 }}><Icon n="lt" s={16} />Voltar para o login</Link>
        </>
      ) : (
        <>
          <Link href="/login" className="sm" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><Icon n="lt" s={16} />Voltar</Link>
          <h2 style={{ fontSize: 26, marginTop: 16 }}>Recuperar senha</h2>
          <p className="mut" style={{ margin: '8px 0 24px' }}>Informe o e-mail de acesso. Enviaremos um link para criar uma nova senha.</p>
          <form action={esqueci} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="f">
              <label htmlFor="email">E-mail</label>
              <input id="email" name="email" type="email" required className="in-t" placeholder="nome@empresa.com.br" />
            </div>
            <Submit className="btn dark" style={{ height: 48 }} pending="Enviando…">Enviar link</Submit>
          </form>
        </>
      )}
    </AuthShell>
  )
}
