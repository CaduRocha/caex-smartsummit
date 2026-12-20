import { NextResponse, type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const id = new URL(request.url).searchParams.get('id') || ''
  const back = request.headers.get('referer')
  const target = back && new URL(back).pathname.startsWith('/gestao') ? new URL(back).pathname : '/gestao'
  const res = NextResponse.redirect(new URL(target.split('/').slice(0, 3).join('/') || '/gestao', request.url))
  res.cookies.set('caex_evento', id, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 })
  return res
}
