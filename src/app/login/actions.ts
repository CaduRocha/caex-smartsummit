'use server'
import { redirect } from 'next/navigation'
import { sb } from '@/lib/supabase/server'
import { str } from '@/lib/format'

export async function login(fd: FormData) {
  const email = str(fd, 'email').toLowerCase()
  const senha = String(fd.get('senha') ?? '')
  const next = str(fd, 'next')
  if (!email || !senha) redirect('/login?erro=' + encodeURIComponent('Informe e-mail e senha'))
  const supabase = await sb()
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
  if (error) redirect('/login?erro=' + encodeURIComponent('E-mail ou senha incorretos') + (next ? '&next=' + encodeURIComponent(next) : ''))
  redirect(next && next.startsWith('/') && !next.startsWith('//') ? next : '/')
}

export async function esqueci(fd: FormData) {
  const email = str(fd, 'email').toLowerCase()
  if (email) {
    const supabase = await sb()
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${(process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/+$/, '')}/auth/callback?next=/definir-senha`,
    })
  }
  // Mesma resposta exista ou não a conta
  redirect('/esqueci-senha?enviado=1')
}
