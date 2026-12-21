import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const PROTEGIDAS = ['/gestao', '/portal', '/escolher', '/arquivo', '/documento', '/sem-acesso']

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  // Renova a sessão a cada requisição
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname
  // Link de e-mail que caiu na raiz com ?code= (sem passar por /auth/callback): completa o login
  if (path === '/' && request.nextUrl.searchParams.get('code')) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/callback'
    url.searchParams.set('next', '/definir-senha')
    return NextResponse.redirect(url)
  }
  if (!user && (path === '/' || PROTEGIDAS.some((p) => path.startsWith(p)))) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = path === '/' ? '' : `?next=${encodeURIComponent(path + request.nextUrl.search)}`
    return NextResponse.redirect(url)
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manual/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|html)$).*)'],
}
