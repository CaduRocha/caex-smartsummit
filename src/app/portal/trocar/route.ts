import { NextResponse, type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const id = new URL(request.url).searchParams.get('id') || ''
  const res = NextResponse.redirect(new URL('/portal', request.url))
  res.cookies.set('caex_part', id, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 })
  res.cookies.delete('caex_preview')
  return res
}
