import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { sb } from '@/lib/supabase/server'

/** Retorno dos links de e-mail no formato ?token_hash=&type= (convite e recuperação) */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const token_hash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null
  const next = url.searchParams.get('next') || '/definir-senha'
  if (token_hash && type) {
    const supabase = await sb()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })
    if (!error) return NextResponse.redirect(new URL(next, url.origin))
    console.error('[auth/confirm] verifyOtp falhou', type, error.status, error.message)
  }
  return NextResponse.redirect(new URL('/login?erro=' + encodeURIComponent('Link inválido ou expirado. Peça um novo à organização.'), url.origin))
}
