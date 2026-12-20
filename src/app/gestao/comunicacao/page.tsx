import Link from 'next/link'
import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, Tabs, NoPerm, Empty } from '@/components/ui'
import { ThreadList, Conversa, NovaMensagem } from '@/components/Mensagens'
import { Icon } from '@/components/Icon'
import type { Row } from '@/lib/format'
import { sendMessageGestao, setThreadStatus } from '../actions'

export default async function Comunicacao({ searchParams }: { searchParams: Promise<{ f?: string; t?: string; novo?: string }> }) {
  const { f = 'todas', t, novo } = await searchParams
  const c = await gestaoCtx()
  if (!can(c.admin, 'comunicacao')) return <NoPerm />
  const ev = c.event
  if (!ev) return <div className="card"><Empty icon="cal" title="Nenhuma edição selecionada" /></div>
  const { data: ths } = await c.supabase
    .from('threads')
    .select('*, p:participations!inner(event_id, company:companies(nome_fantasia), quota:quotas(nome)), messages(texto, autor_tipo, created_at)')
    .eq('p.event_id', ev.id)
    .order('updated_at', { ascending: false })
  const all = ((ths ?? []) as Row[]).map((x): Row => ({ ...x, last: [...(x.messages ?? [])].sort((a: Row, b: Row) => b.created_at.localeCompare(a.created_at))[0] }))
  const list = all.filter((x) => f === 'todas' || (f === 'naolidas' && !x.lida_gestao) || (f === 'abertas' && x.status === 'aberta') || (f === 'resolvidas' && x.status === 'resolvida'))
  const sel = t ? all.find((x) => x.id === t) : undefined
  let msgs: Row[] = []
  if (sel) {
    if (!sel.lida_gestao) await c.supabase.rpc('mark_thread_read', { p_thread: sel.id, p_lado: 'gestao' })
    const { data } = await c.supabase.from('messages').select('*').eq('thread_id', sel.id).order('created_at')
    msgs = data ?? []
  }
  const podeEscrever = can(c.admin, 'comunicacao', 'criar') && ev.status === 'ativa'
  let parts: [string, string][] = []
  if (novo && podeEscrever) {
    const { data } = await c.supabase.from('participations').select('id, company:companies(nome_fantasia), quota:quotas(nome)').eq('event_id', ev.id).neq('acesso', 'encerrado')
    parts = (data ?? []).map((p: Row) => [p.id, `${p.company.nome_fantasia} · ${p.quota.nome}`])
  }
  const base = `/gestao/comunicacao?f=${f}`
  const n = (k: string) => all.filter((x) => k === 'todas' || (k === 'naolidas' && !x.lida_gestao) || (k === 'abertas' && x.status === 'aberta') || (k === 'resolvidas' && x.status === 'resolvida')).length
  return (
    <>
      <PageHead
        crumbs={[[`${ev.nome} ${ev.edicao}`, '/gestao'], ['Comunicação']]}
        title="Comunicação"
        desc="Conversas com os patrocinadores desta edição. Qualquer pessoa da Gestão pode responder."
        actions={podeEscrever ? <Link className="btn pri" href="/gestao/comunicacao?novo=1"><Icon n="plus" s={16} w={2} />Nova mensagem</Link> : undefined}
      />
      <Tabs current={f} items={[['todas', `Todas (${n('todas')})`, '/gestao/comunicacao'], ['naolidas', `Não lidas (${n('naolidas')})`, '/gestao/comunicacao?f=naolidas'], ['abertas', `Aguardando resposta (${n('abertas')})`, '/gestao/comunicacao?f=abertas'], ['resolvidas', `Resolvidas (${n('resolvidas')})`, '/gestao/comunicacao?f=resolvidas']]} />
      <div className={`msplit ${sel || novo ? 'has-sel' : ''}`}>
        <section className="card mlist" style={{ flex: '1 1 320px', padding: 8, alignSelf: 'flex-start' }}>
          <ThreadList threads={list} lado="gestao" base={base} sel={sel?.id} empresa={(x) => x.p.company.nome_fantasia} />
        </section>
        <div className="mconv" style={{ flex: '999 1 480px' }}>
          {novo && podeEscrever ? (
            parts.length ? <NovaMensagem action={sendMessageGestao} back={base} participacoes={parts} /> : <div className="card"><Empty icon="bld" title="Nenhum patrocinador nesta edição" /></div>
          ) : sel ? (
            <Conversa t={sel} msgs={msgs} lado="gestao" back={base} titulo={`${sel.p.company.nome_fantasia} · ${sel.p.quota.nome}`} replyAction={sendMessageGestao} statusAction={setThreadStatus} readOnly={!podeEscrever} />
          ) : (
            <div className="card"><Empty icon="mail" title="Escolha uma conversa" text={`${n('naolidas')} não lida(s) nesta edição.`} /></div>
          )}
        </div>
      </div>
    </>
  )
}
