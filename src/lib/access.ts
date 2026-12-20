import 'server-only'
import { sbAdmin } from './supabase/admin'
import { sendEmail } from './email'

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
  const { data, error } = await a.auth.admin.inviteUserByEmail(email, { redirectTo: redirectTo(), data: { nome } })
  if (!error && data.user) return { userId: data.user.id, estado: 'enviado' as const }
  if (error && !/already|registered|exists/i.test(error.message)) throw new Error(error.message)
  // A conta já existe (ex.: patrocinador de outra edição, usuário da Gestão): envia link para definir senha
  // pelo mesmo serviço de e-mail do sistema (o envio nativo do Supabase é limitado e falhava em silêncio)
  const { data: l, error: le } = await a.auth.admin.generateLink({ type: 'recovery', email })
  if (le || !l?.user || !l.properties?.hashed_token) throw new Error(le?.message || 'Conta não encontrada para ' + email)
  const id = l.user.id
  await sendEmail([email], 'Defina sua senha no CAEX', [
    `Olá, ${nome}.`,
    'Use o botão abaixo para definir a sua senha de acesso ao CAEX. O link é pessoal e expira em pouco tempo.',
  ], { label: 'Definir minha senha', path: `/auth/confirm?token_hash=${encodeURIComponent(l.properties.hashed_token)}&type=recovery&next=/definir-senha` })
  return { userId: id, estado: 'enviado' as const }
}
