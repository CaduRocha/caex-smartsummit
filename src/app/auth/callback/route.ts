import { NextResponse, type NextRequest } from 'next/server'
import { sb } from '@/lib/supabase/server'

/** Retorno dos links de e-mail no formato ?code= (recuperação de senha) */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const next = url.searchParams.get('next') || '/'
  if (code) {
    const supabase = await sb()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) return NextResponse.redirect(new URL('/login?erro=' + encodeURIComponent('Link inválido ou já usado. Peça um novo.'), url.origin))
  }
  // Sem ?code=: o link trouxe a sessão no endereço (#access_token); a página de senha cuida disso
  return NextResponse.redirect(new URL(next.startsWith('/') ? next : '/', url.origin))
}
