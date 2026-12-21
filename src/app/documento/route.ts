import { NextResponse, type NextRequest } from 'next/server'
import { sb } from '@/lib/supabase/server'
import { sbAdmin } from '@/lib/supabase/admin'

/** Download de documento importante: a visibilidade vem das regras do banco (RLS); o link assinado vale 60 s */
export async function GET(request: NextRequest) {
  const id = new URL(request.url).searchParams.get('id') || ''
  const supabase = await sb()
  const { data: d } = await supabase.from('documents').select('file_path, file_name').eq('id', id).maybeSingle()
  if (!d) return new NextResponse('Documento não encontrado ou sem permissão.', { status: 404 })
  const { data, error } = await sbAdmin().storage.from('documentos').createSignedUrl(d.file_path, 60, { download: d.file_name })
  if (error || !data) return new NextResponse('Arquivo indisponível.', { status: 404 })
  return NextResponse.redirect(data.signedUrl)
}
