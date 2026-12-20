import { NextResponse, type NextRequest } from 'next/server'
import { getCtx } from '@/lib/ctx'
import { canPreview } from '@/lib/perms'
import { audit } from '@/lib/audit'

/** Abre o portal como o patrocinador vê (somente leitura) */
export async function GET(request: NextRequest, { params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params
  const c = await getCtx()
  if (!c || !canPreview(c.admin)) return NextResponse.redirect(new URL('/gestao', request.url))
  const { data: p } = await c.supabase.from('participations').select('id, event_id, company:companies(nome_fantasia)').eq('id', pid).maybeSingle()
  if (!p) return NextResponse.redirect(new URL('/gestao/patrocinadores', request.url))
  await audit({ id: c.user.id, nome: c.admin!.nome }, 'Abriu a visualização do patrocinador', (p as any).company?.nome_fantasia ?? pid, p.event_id)
  const res = NextResponse.redirect(new URL('/portal', request.url))
  res.cookies.set('caex_preview', pid, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 4 })
  return res
}
