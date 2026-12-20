import 'server-only'
import { sbAdmin } from './supabase/admin'

export async function audit(user: { id: string; nome: string }, acao: string, alvo: string, eventId: string | null) {
  try {
    await sbAdmin().from('audit_log').insert({ user_id: user.id, user_nome: user.nome, acao, alvo, event_id: eventId })
  } catch (e) {
    console.error('[auditoria]', e)
  }
}
