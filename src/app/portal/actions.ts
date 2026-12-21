'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { portalCtx } from '@/lib/ctx'
import { avisarGestao } from '@/lib/notify'
import { str, okUrl, erroUrl } from '@/lib/format'

const fail = (back: string, e: unknown): never => redirect(erroUrl(back, e instanceof Error ? e.message : String((e as any)?.message ?? e)))

async function ctxEscrita(back: string) {
  const c = await portalCtx()
  if (c.preview) redirect(erroUrl(back, 'Modo visualização: nada é enviado ou alterado.'))
  if (c.readOnly) redirect(erroUrl(back, 'Somente consulta nesta participação.'))
  return c
}

/** Chamada pelo envio de arquivo, depois que o arquivo chegou ao Storage */
export async function registerVersion(item: string, path: string, name: string, size: number) {
  const c = await portalCtx()
  if (c.preview || c.readOnly) return { error: 'Somente consulta.' }
  const { error } = await c.supabase.rpc('sponsor_register_version', { p_participation: c.part.id, p_item: item, p_path: path, p_name: name, p_size: size })
  if (error) return { error: error.message }
  revalidatePath('/portal', 'layout')
  return { ok: true }
}

export async function setBrandbook(fd: FormData) {
  const back = '/portal/identidade'
  const c = await ctxEscrita(back)
  const { error } = await c.supabase.rpc('sponsor_set_brandbook', { p_participation: c.part.id, p_tem: str(fd, 'tem') === 'sim' })
  if (error) fail(back, error)
  redirect(okUrl(back, 'Resposta registrada'))
}

export async function sendMessagePatrocinador(fd: FormData) {
  const thread = str(fd, 'thread_id') || null
  const back = thread ? `/portal/mensagens?t=${thread}` : '/portal/mensagens?novo=1'
  const c = await ctxEscrita(back)
  const { data: tid, error } = await c.supabase.rpc('send_message', {
    p_thread: thread, p_participation: c.part.id, p_lado: 'patrocinador', p_assunto: str(fd, 'assunto'), p_categoria: str(fd, 'categoria'), p_texto: str(fd, 'texto'),
  })
  if (error) fail(back, error)
  const assunto = thread ? (await c.supabase.from('threads').select('assunto').eq('id', tid).single()).data?.assunto : str(fd, 'assunto')
  await avisarGestao(c.event.id, 'comunicacao', `Mensagem de ${c.company.nome_fantasia}: ${assunto}`, [`${c.company.nome_fantasia} enviou uma mensagem sobre "${assunto}".`], '/gestao/comunicacao?t=' + tid, c.part.id)
  redirect(okUrl(`/portal/mensagens?t=${tid}`, 'Mensagem enviada à organização'))
}

export async function updateMyProfile(fd: FormData) {
  const back = '/portal/acesso'
  const c = await portalCtx()
  if (c.preview) redirect(erroUrl(back, 'Modo visualização: nada é alterado.'))
  const { error } = await c.supabase.rpc('sponsor_update_profile', { p_nome: str(fd, 'nome'), p_telefone: str(fd, 'telefone'), p_cargo: str(fd, 'cargo') })
  if (error) fail(back, error)
  redirect(okUrl(back, 'Dados salvos'))
}

export async function changePassword(fd: FormData) {
  const back = '/portal/acesso'
  const c = await portalCtx()
  if (c.preview) redirect(erroUrl(back, 'Modo visualização: nada é alterado.'))
  const a = String(fd.get('senha') ?? ''), b = String(fd.get('confirmar') ?? '')
  if (a.length < 8 || !/[A-Z]/.test(a) || !/\d/.test(a)) redirect(erroUrl(back, 'A senha precisa de 8 caracteres, uma letra maiúscula e um número'))
  if (a !== b) redirect(erroUrl(back, 'As duas senhas não são iguais'))
  const { error } = await c.supabase.auth.updateUser({ password: a })
  if (error) fail(back, error)
  redirect(okUrl(back, 'Senha alterada'))
}
