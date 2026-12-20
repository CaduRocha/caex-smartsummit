import { redirect } from 'next/navigation'
import { requireUser, myParticipationIds } from '@/lib/ctx'

export const dynamic = 'force-dynamic'

/** Depois do login: decide o ambiente pelo perfil gravado no banco */
export default async function Home() {
  const c = await requireUser()
  if (c.contact) await c.supabase.rpc('sponsor_activate')
  const parts = await myParticipationIds(c)
  if (c.admin) await c.supabase.rpc('touch_admin_access')
  if (c.admin && parts.length) redirect('/escolher')
  if (c.admin) redirect('/gestao')
  if (parts.length) redirect('/portal')
  redirect('/sem-acesso')
}
