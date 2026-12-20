import { AuthShell } from '@/components/auth/AuthShell'
import { sb } from '@/lib/supabase/server'
import { HashSession, SenhaForm } from './form'

export const dynamic = 'force-dynamic'

export default async function DefinirSenha() {
  const supabase = await sb()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return (
    <AuthShell>
      {user ? (
        <>
          <h2 style={{ fontSize: 28 }}>{user.app_metadata?.trocar_senha ? 'Troque a senha provisória' : 'Crie a sua senha'}</h2>
          <p className="mut" style={{ margin: '8px 0 20px' }}>
            Acesso de <b style={{ color: 'var(--ink)', fontWeight: 600 }}>{user.email}</b>.
          </p>
          <SenhaForm />
        </>
      ) : (
        <HashSession />
      )}
    </AuthShell>
  )
}
