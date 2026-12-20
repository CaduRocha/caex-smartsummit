import { NextResponse, type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const pid = request.cookies.get('caex_preview')?.value
  const res = NextResponse.redirect(new URL(pid ? `/gestao/patrocinadores/${pid}` : '/gestao', request.url))
  res.cookies.delete('caex_preview')
  return res
}
