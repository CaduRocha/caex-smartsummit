import Link from 'next/link'
import { Chip, Empty } from './ui'
import { Submit } from './client'
import { Icon } from './Icon'
import { THREAD, CATEGORIAS } from '@/lib/labels'
import { dtHora, type Row } from '@/lib/format'

type Lado = 'gestao' | 'patrocinador'

export function ThreadList({ threads, lado, base, sel, empresa }: { threads: Row[]; lado: Lado; base: string; sel?: string; empresa?: (t: Row) => string }) {
  if (!threads.length) return <Empty icon="mail" title="Nenhuma conversa" text={lado === 'gestao' ? 'Nada neste filtro.' : 'Comece uma nova mensagem para a organização.'} />
  return (
    <>
      {threads.map((t) => {
        const un = lado === 'gestao' ? !t.lida_gestao : !t.lida_patrocinador
        const last = t.last as Row | undefined
        return (
          <Link key={t.id} className="mitem" href={`${base}${base.includes('?') ? '&' : '?'}t=${t.id}`} aria-current={sel === t.id ? 'page' : undefined}>
            <span className="row" style={{ flexWrap: 'nowrap', gap: 8, width: '100%' }}>
              <b style={{ fontWeight: un ? 700 : 500, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{empresa ? empresa(t) : t.assunto}</b>
              {un && <span className="dot" aria-label="Não lida" />}
              <span className="sm soft" style={{ flex: 'none' }}>{dtHora(t.updated_at).slice(0, 5)}</span>
            </span>
            {empresa && <span className="sm" style={{ fontWeight: un ? 600 : 400 }}>{t.assunto}</span>}
            {last && <span className="sm soft" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>{last.autor_tipo === lado ? 'Você: ' : ''}{last.texto}</span>}
            <Chip t={THREAD[t.status]} />
          </Link>
        )
      })}
    </>
  )
}

export function Conversa({
  t, msgs, lado, back, titulo, replyAction, statusAction, readOnly,
}: { t: Row; msgs: Row[]; lado: Lado; back: string; titulo?: string; replyAction: (fd: FormData) => Promise<void>; statusAction?: (fd: FormData) => Promise<void>; readOnly?: boolean }) {
  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 420 }}>
      <div className="row pad" style={{ borderBottom: '1px solid var(--line)', alignItems: 'flex-start', gap: 10 }}>
        <Link className="btn ic sm ghost mback" href={back} aria-label="Voltar para a lista"><Icon n="lt" /></Link>
        <div style={{ flex: 1 }}>
          <div className="sm soft">{titulo ? `${titulo} · ` : ''}{t.categoria}</div>
          <h2 style={{ fontSize: 18, marginTop: 2 }}>{t.assunto}</h2>
        </div>
        <Chip t={THREAD[t.status]} />
        {statusAction && !readOnly && (
          <form action={statusAction}>
            <input type="hidden" name="thread_id" value={t.id} />
            <input type="hidden" name="status" value={t.status === 'resolvida' ? 'aberta' : 'resolvida'} />
            <Submit className="btn sm">{t.status === 'resolvida' ? 'Reabrir' : 'Marcar como resolvida'}</Submit>
          </form>
        )}
      </div>
      <div style={{ flex: 1, padding: 20, display: 'flex', flexDirection: 'column', gap: 16, background: '#FAFBFD' }}>
        {msgs.map((m) => {
          const mine = m.autor_tipo === lado
          return (
            <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start', gap: 4 }}>
              <div className="sm soft">{m.autor_nome}{m.autor_tipo === 'gestao' ? ' · Organização' : ''} · {dtHora(m.created_at)}</div>
              <div style={{ maxWidth: 'min(560px, 92%)', padding: '12px 14px', borderRadius: 14, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', ...(mine ? { background: 'var(--tint)', borderTopRightRadius: 4 } : { background: '#fff', border: '1px solid var(--line)', borderTopLeftRadius: 4 }) }}>
                {m.texto}
              </div>
            </div>
          )
        })}
      </div>
      {readOnly ? (
        <p className="pad sm mut" style={{ margin: 0, borderTop: '1px solid var(--line)' }}>Somente consulta.</p>
      ) : (
        <form action={replyAction} className="pad" style={{ borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input type="hidden" name="thread_id" value={t.id} />
          <label htmlFor="texto" className="lbl">{t.status === 'resolvida' ? 'Responder reabre a conversa' : 'Responder'}</label>
          <textarea id="texto" name="texto" className="in-t" rows={3} style={{ minHeight: 84 }} required placeholder="Escreva sua resposta" />
          <div className="row">
            <span className="sm soft">{lado === 'gestao' ? 'Os contatos do patrocinador recebem um aviso por e-mail.' : 'A organização recebe um aviso por e-mail.'}</span>
            <Submit className="btn pri sp" pending="Enviando…"><Icon n="send" s={16} />Enviar</Submit>
          </div>
        </form>
      )}
    </section>
  )
}

export function NovaMensagem({ action, back, participacoes }: { action: (fd: FormData) => Promise<void>; back: string; participacoes?: [string, string][] }) {
  return (
    <form action={action} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: 17 }}>{participacoes ? 'Nova mensagem para um patrocinador' : 'Nova mensagem para a organização'}</h2>
        <Link className="btn sm ghost" href={back}>Cancelar</Link>
      </div>
      {participacoes && (
        <div className="f"><label htmlFor="pp">Patrocinador</label>
          <select id="pp" name="participation_id" className="in-t" required>{participacoes.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </div>
      )}
      <div className="grid2">
        <div className="f"><label htmlFor="cat">Assunto relacionado a</label><select id="cat" name="categoria" className="in-t">{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="f"><label htmlFor="as">Título</label><input id="as" name="assunto" className="in-t" required placeholder="Resuma em poucas palavras" /></div>
      </div>
      <div className="f"><label htmlFor="tx">Mensagem</label><textarea id="tx" name="texto" className="in-t" rows={5} required /></div>
      <div className="row"><Submit pending="Enviando…"><Icon n="send" s={16} />Enviar mensagem</Submit></div>
    </form>
  )
}
