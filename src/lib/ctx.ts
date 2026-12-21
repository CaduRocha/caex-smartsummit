import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { sb } from './supabase/server'
import type { Row } from './format'
import { evDe } from './entregas'

/** Usuário logado + vínculos (Gestão e/ou contato de patrocinador). */
export const getCtx = cache(async () => {
  const supabase = await sb()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const [{ data: admin }, { data: contact }] = await Promise.all([
    supabase.from('admin_users').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('contacts').select('*').eq('user_id', user.id).maybeSingle(),
  ])
  return { supabase, user, admin: admin?.ativo ? (admin as Row) : null, contact: (contact as Row) ?? null }
})

export async function requireUser() {
  const c = await getCtx()
  if (!c) redirect('/login')
  if (c.user.app_metadata?.trocar_senha) redirect('/definir-senha')
  return c
}

/** Participações ativas do contato logado */
export async function myParticipationIds(c: Awaited<ReturnType<typeof requireUser>>) {
  if (!c.contact) return [] as string[]
  const { data } = await c.supabase
    .from('contact_access')
    .select('participation_id, convite, ativo')
    .eq('contact_id', c.contact.id)
    .eq('ativo', true)
    .neq('convite', 'invalidado')
  return (data ?? []).map((r) => r.participation_id as string)
}

export const gestaoCtx = cache(async () => {
  const c = await requireUser()
  if (!c.admin) redirect('/')
  const { data: events } = await c.supabase.from('events').select('*').order('inicio', { ascending: false })
  const list = (events ?? []) as Row[]
  const store = await cookies()
  const sel = store.get('caex_evento')?.value
  const event =
    list.find((e) => e.id === sel && e.status !== 'arquivada') ?? list.find((e) => e.status === 'ativa') ?? list[0] ?? null
  return { ...c, admin: c.admin as Row, events: list, event }
})

export type GestaoCtx = Awaited<ReturnType<typeof gestaoCtx>>

/** Contexto do portal do patrocinador (ou da visualização pela Gestão). */
export const portalCtx = cache(async () => {
  const c = await requireUser()
  const store = await cookies()
  const prev = store.get('caex_preview')?.value
  let pid: string | null = null
  let preview = false
  let mine: string[] = []
  if (prev && c.admin) {
    pid = prev
    preview = true
  } else {
    mine = await myParticipationIds(c)
    if (!mine.length) redirect('/')
    const sel = store.get('caex_part')?.value
    pid = sel && mine.includes(sel) ? sel : mine.length === 1 ? mine[0] : null
    if (!pid) redirect('/escolher')
  }
  const { data: p } = await c.supabase
    .from('participations')
    .select('*, company:companies(*), event:events(*), quota:quotas(*)')
    .eq('id', pid)
    .maybeSingle()
  if (!p) {
    if (preview) redirect('/portal/sair-visualizacao')
    redirect('/escolher')
  }
  const [{ data: pecas }, { data: deliveries }, { data: unread }] = await Promise.all([
    c.supabase.from('quota_pieces').select('*').eq('quota_id', p.quota_id).order('ordem'),
    c.supabase.from('deliveries').select('*, versions:delivery_versions(*)').eq('participation_id', pid),
    c.supabase.from('threads').select('id').eq('participation_id', pid).eq('lida_patrocinador', false),
  ])
  const part = p as Row
  const readOnly = preview || part.acesso !== 'ativo' || part.event.status !== 'ativa'
  ;(deliveries ?? []).forEach((d: Row) => d.versions?.sort((a: Row, b: Row) => a.n - b.n))
  return {
    ...c,
    preview,
    part,
    company: part.company as Row,
    event: evDe(part.event as Row, part),
    quota: part.quota as Row,
    pecas: (pecas ?? []) as Row[],
    deliveries: (deliveries ?? []) as Row[],
    unread: (unread ?? []).length,
    multi: !preview && mine.length > 1,
    readOnly,
  }
})

export type PortalCtx = Awaited<ReturnType<typeof portalCtx>>
