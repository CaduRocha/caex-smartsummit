import 'server-only'
import { sbAdmin } from './supabase/admin'
import { sendEmail } from './email'
import { assinarConvite } from './convite'
import { randomBytes } from 'crypto'

const redirectTo = () => `${(process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/+$/, '')}/auth/callback?next=/definir-senha`

async function findUserId(email: string) {
  const { data, error } = await sbAdmin().auth.admin.generateLink({ type: 'magiclink', email })
  if (error || !data?.user) throw new Error('Conta não encontrada para ' + email)
  return data.user.id
}

/**
 * Garante uma conta no Supabase Auth para o e-mail.
 * - convite: envia o e-mail de convite (ou, se a conta já existe, um link para definir senha)
 * - senha: cria a conta com senha provisória, trocada no primeiro acesso
 */
export async function ensureAuthUser(email: string, nome: string, modo: 'convite' | 'senha', senha?: string) {
  const a = sbAdmin()
  if (modo === 'senha') {
    if (!senha || senha.length < 8 || !/[A-Z]/.test(senha) || !/\d/.test(senha))
      throw new Error('A senha provisória precisa de 8 caracteres, uma letra maiúscula e um número')
    const { data, error } = await a.auth.admin.createUser({ email, password: senha, email_confirm: true, app_metadata: { trocar_senha: true }, user_metadata: { nome } })
    if (!error && data.user) return { userId: data.user.id, estado: 'senha_provisoria' as const }
    if (error && !/already|registered|exists/i.test(error.message)) throw new Error(error.message)
    const id = await findUserId(email)
    await a.auth.admin.updateUserById(id, { password: senha, app_metadata: { trocar_senha: true } })
    return { userId: id, estado: 'senha_provisoria' as const }
  }
  // Sem serviço de e-mail próprio configurado: usa o convite do Supabase (link com prazo de 24 h)
  if (!process.env.RESEND_API_KEY) {
    const { data, error } = await a.auth.admin.inviteUserByEmail(email, { redirectTo: redirectTo(), data: { nome } })
    if (!error && data.user) return { userId: data.user.id, estado: 'enviado' as const }
    if (error && !/already|registered|exists/i.test(error.message)) throw new Error(error.message)
    const id = await findUserId(email)
    await a.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() })
    return { userId: id, estado: 'enviado' as const }
  }
  // Link próprio, sem prazo de validade (vale até a senha ser definida ou um novo link ser enviado)
  let id: string
  const { data, error } = await a.auth.admin.createUser({ email, email_confirm: true, user_metadata: { nome } })
  if (!error && data.user) id = data.user.id
  else if (error && !/already|registered|exists/i.test(error.message)) throw new Error(error.message)
  else id = await findUserId(email)
  const { data: atual } = await a.auth.admin.getUserById(id)
  const nonce = randomBytes(16).toString('hex')
  await a.auth.admin.updateUserById(id, { app_metadata: { ...(atual?.user?.app_metadata ?? {}), convite_nonce: nonce } })
  await sendEmail([email], 'Defina sua senha de acesso ao CAEX', [
    `Olá, ${nome}.`,
    'Use o botão abaixo para criar ou redefinir a sua senha de acesso ao CAEX. O link não tem prazo de validade e deixa de valer quando a senha for definida.',
  ], { label: 'Definir minha senha', path: `/convite?t=${assinarConvite(email, nonce)}` })
  return { userId: id, estado: 'enviado' as const }
}
