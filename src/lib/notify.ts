import 'server-only'
import { sbAdmin } from './supabase/admin'
import { sendEmail } from './email'

/** true quando a Gestão desativou toda comunicação por e-mail deste patrocinador */
export async function emailBloqueado(pid: string) {
  const { data } = await sbAdmin().from('participations').select('email_desativado').eq('id', pid).maybeSingle()
  return !!data?.email_desativado
}

/** E-mails dos contatos com acesso ativo a uma participação */
export async function contatosDaParticipacao(pid: string) {
  const a = sbAdmin()
  const { data } = await a
    .from('contact_access')
    .select('ativo, convite, contact:contacts(email, user_id)')
    .eq('participation_id', pid)
    .eq('ativo', true)
    .neq('convite', 'invalidado')
  return (data ?? []).map((r: any) => r.contact?.email).filter(Boolean) as string[]
}

/** E-mails da Gestão com acesso à edição e permissão no módulo */
export async function gestaoDaEdicao(eventId: string, modulo: string) {
  const a = sbAdmin()
  const [{ data: admins }, { data: links }] = await Promise.all([
    a.from('admin_users').select('*').eq('ativo', true),
    a.from('admin_user_events').select('user_id').eq('event_id', eventId),
  ])
  const linked = new Set((links ?? []).map((l) => l.user_id))
  return (admins ?? [])
    .filter((u: any) => (u.perfil === 'admin_geral' || u.todos_eventos || linked.has(u.user_id)) && (u.perfil === 'admin_geral' || (u.permissions?.[modulo] ?? []).includes('ver')))
    .map((u: any) => u.email as string)
}

export async function avisarPatrocinador(pid: string, assunto: string, linhas: string[], path: string) {
  try {
    if (await emailBloqueado(pid)) return
    await sendEmail(await contatosDaParticipacao(pid), assunto, linhas, { label: 'Abrir o CAEX', path })
  } catch (e) {
    console.error(e)
  }
}

export async function avisarGestao(eventId: string, modulo: string, assunto: string, linhas: string[], path: string, pid?: string) {
  try {
    if (pid && (await emailBloqueado(pid))) return
    await sendEmail(await gestaoDaEdicao(eventId, modulo), assunto, linhas, { label: 'Abrir o CAEX', path })
  } catch (e) {
    console.error(e)
  }
}
