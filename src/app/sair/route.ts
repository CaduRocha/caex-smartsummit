import { NextResponse, type NextRequest } from 'next/server'
import { sb } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await sb()
  await supabase.auth.signOut()
  const res = NextResponse.redirect(new URL('/login', request.url))
  ;['caex_preview', 'caex_part', 'caex_evento'].forEach((c) => res.cookies.delete(c))
  return res
}
