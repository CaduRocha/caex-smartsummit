import { NextResponse, type NextRequest } from 'next/server'
import { sb } from '@/lib/supabase/server'
import { sbAdmin } from '@/lib/supabase/admin'
import { lerConvite } from '@/lib/convite'

/** Abre o link de convite/senha enviado por e-mail (sem prazo de validade) e leva para "definir senha" */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const volta = (m: string) => NextResponse.redirect(new URL('/login?erro=' + encodeURIComponent(m), url.origin))
  const v = lerConvite(url.searchParams.get('t') || '')
  if (!v) return volta('Link inválido. Peça um novo convite à organização.')
  const a = sbAdmin()
  const { data, error } = await a.auth.admin.generateLink({ type: 'recovery', email: v.email })
  const u = data?.user
  if (error || !u || !data.properties?.hashed_token) return volta('Link inválido. Peça um novo convite à organização.')
  if (u.app_metadata?.convite_nonce !== v.nonce) return volta('Este link já foi usado ou foi substituído por um mais novo. Use o convite mais recente ou peça um novo à organização.')
  // O acesso não pode ter sido bloqueado pela Gestão
  const { data: adm } = await a.from('admin_users').select('ativo').eq('user_id', u.id).maybeSingle()
  let liberado = !!adm?.ativo
  if (!liberado) {
    const { data: k } = await a.from('contacts').select('id').eq('user_id', u.id).maybeSingle()
    if (k) {
      const { data: acc } = await a.from('contact_access').select('convite, ativo').eq('contact_id', k.id)
      liberado = (acc ?? []).some((x) => x.ativo && x.convite !== 'invalidado')
    }
  }
  if (!liberado) return volta('Este acesso está bloqueado. Fale com a organização.')
  const supabase = await sb()
  const { error: e2 } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: data.properties.hashed_token })
  if (e2) return volta('Não foi possível abrir o link. Tente de novo ou peça um novo convite.')
  return NextResponse.redirect(new URL('/definir-senha', url.origin))
}
