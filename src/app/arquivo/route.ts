import { NextResponse, type NextRequest } from 'next/server'
import { sb } from '@/lib/supabase/server'

/** Download de arquivo enviado: link assinado de 60 s, liberado pelas regras do Storage */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const path = url.searchParams.get('path') || ''
  const nome = url.searchParams.get('nome') || undefined
  const supabase = await sb()
  const { data, error } = await supabase.storage.from('entregas').createSignedUrl(path, 60, { download: nome ?? true })
  if (error || !data) return new NextResponse('Arquivo não encontrado ou sem permissão.', { status: 404 })
  return NextResponse.redirect(data.signedUrl)
}
