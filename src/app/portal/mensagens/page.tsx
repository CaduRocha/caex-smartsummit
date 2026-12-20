import Link from 'next/link'
import { portalCtx } from '@/lib/ctx'
import { PageHead, Empty } from '@/components/ui'
import { ThreadList, Conversa, NovaMensagem } from '@/components/Mensagens'
import { Icon } from '@/components/Icon'
import type { Row } from '@/lib/format'
import { sendMessagePatrocinador } from '../actions'

export default async function Mensagens({ searchParams }: { searchParams: Promise<{ t?: string; novo?: string }> }) {
  const { t, novo } = await searchParams
  const c = await portalCtx()
  const { data: ths } = await c.supabase.from('threads').select('*, messages(texto, autor_tipo, created_at)').eq('participation_id', c.part.id).order('updated_at', { ascending: false })
  const all = ((ths ?? []) as Row[]).map((x): Row => ({ ...x, last: [...(x.messages ?? [])].sort((a: Row, b: Row) => b.created_at.localeCompare(a.created_at))[0] }))
  const sel = t ? all.find((x) => x.id === t) : undefined
  let msgs: Row[] = []
  if (sel) {
    if (!sel.lida_patrocinador && !c.preview) await c.supabase.rpc('mark_thread_read', { p_thread: sel.id, p_lado: 'patrocinador' })
    msgs = (await c.supabase.from('messages').select('*').eq('thread_id', sel.id).order('created_at')).data ?? []
  }
  const nw = !!novo && !c.readOnly
  return (
    <>
      <PageHead
        crumbs={[['Início', '/portal'], ['Mensagens']]}
        title="Mensagens"
        desc="Fale com a organização do Smart Summit. Todos os contatos da sua empresa veem as conversas."
        actions={!c.readOnly ? <Link className="btn pri" href="/portal/mensagens?novo=1"><Icon n="plus" s={16} w={2} />Nova mensagem</Link> : undefined}
      />
      <div className={`msplit ${sel || nw ? 'has-sel' : ''}`}>
        <section className="card mlist" style={{ flex: '1 1 300px', padding: 8, alignSelf: 'flex-start' }}>
          <ThreadList threads={all} lado="patrocinador" base="/portal/mensagens" sel={sel?.id} />
        </section>
        <div className="mconv" style={{ flex: '999 1 480px' }}>
          {nw ? <NovaMensagem action={sendMessagePatrocinador} back="/portal/mensagens" />
            : sel ? <Conversa t={sel} msgs={msgs} lado="patrocinador" back="/portal/mensagens" replyAction={sendMessagePatrocinador} readOnly={c.readOnly} />
            : <div className="card"><Empty icon="mail" title="Escolha uma conversa" text="Ou comece uma nova mensagem para a organização." /></div>}
        </div>
      </div>
    </>
  )
}
