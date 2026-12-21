'use server'
import { redirect } from 'next/navigation'
import { sb } from '@/lib/supabase/server'
import { sbAdmin } from '@/lib/supabase/admin'

export async function definirSenha(fd: FormData) {
  const a = String(fd.get('senha') ?? '')
  const b = String(fd.get('confirmar') ?? '')
  const back = (m: string) => redirect('/definir-senha?erro=' + encodeURIComponent(m))
  if (a.length < 8 || !/[A-Z]/.test(a) || !/\d/.test(a)) back('A senha precisa de 8 caracteres, uma letra maiúscula e um número')
  if (a !== b) back('As duas senhas não são iguais')
  const supabase = await sb()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { error } = await supabase.auth.updateUser({ password: a })
  if (error && !/same/i.test(error.message)) back('Não foi possível salvar a senha: ' + error.message)
  if (user.app_metadata?.trocar_senha || user.app_metadata?.convite_nonce) {
    // Senha definida: o link de convite usado deixa de valer
    await sbAdmin().auth.admin.updateUserById(user.id, { app_metadata: { ...user.app_metadata, trocar_senha: false, convite_nonce: null } })
    await supabase.auth.refreshSession()
  }
  await supabase.rpc('sponsor_activate')
  redirect('/?ok=' + encodeURIComponent('Senha definida. Bem-vindo ao CAEX!'))
}
