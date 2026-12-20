import Link from 'next/link'
import { Chip } from './ui'
import { Icon } from './Icon'
import { Uploader } from './Uploader'
import { ENTREGA } from '@/lib/labels'
import { dtHora, mb, type Row } from '@/lib/format'

export function Versions({ vs }: { vs: Row[] }) {
  if (!vs.length) return null
  return (
    <div>
      <div className="sm soft" style={{ marginBottom: 6 }}>Histórico de versões</div>
      {[...vs].sort((a, b) => b.n - a.n).map((v) => (
        <div key={v.id} className="row" style={{ flexWrap: 'nowrap', padding: '8px 0', borderTop: '1px solid var(--line2)', fontSize: 14, alignItems: 'flex-start' }}>
          <span style={{ color: 'var(--soft)', flex: 'none' }}><Icon n="file" /></span>
          <div style={{ flex: 1 }}>
            <a style={{ overflowWrap: 'anywhere' }} href={`/arquivo?path=${encodeURIComponent(v.file_path)}&nome=${encodeURIComponent(v.file_name)}`}>v{v.n} · {v.file_name}</a>
            <div className="sm soft">{mb(v.size_bytes)} · {dtHora(v.created_at)} · {v.enviado_por_nome}</div>
            {v.feedback && <div className="sm" style={{ color: 'var(--er)', marginTop: 2 }}>Correção pedida: {v.feedback}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Cartão de uma entrega com envio de arquivo */
export function SlotCard({ d, pid, title, spec, accept, hint, readOnly, reup }: { d: Row; pid: string; title: string; spec?: string; accept: string[]; hint: string; readOnly: boolean; reup: boolean }) {
  const vs = (d.versions ?? []) as Row[]
  const lv = vs[vs.length - 1]
  const showUp = !readOnly && (d.status === 'pendente' || d.status === 'correcao' || reup)
  return (
    <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <div><h2 style={{ fontSize: 17 }}>{title}</h2>{spec && <p className="sm mut" style={{ margin: '4px 0 0' }}>{spec}</p>}</div>
        <Chip t={ENTREGA[d.status]} />
      </div>
      {d.status === 'correcao' && lv?.feedback && (
        <div className="note er" style={{ background: 'var(--erb)' }}>
          <b style={{ fontWeight: 600 }}>Correção pedida pela organização</b><br />{lv.feedback}
          {!readOnly && <><br /><Link href="/portal/mensagens?novo=1" style={{ color: '#7F1D1D', textDecoration: 'underline', display: 'inline-block', marginTop: 6 }}>Tirar dúvida com a organização</Link></>}
        </div>
      )}
      {d.status === 'analise' && lv && <p className="sm mut" style={{ margin: 0 }}>Versão {lv.n} enviada em {dtHora(lv.created_at)}. A organização vai analisar.</p>}
      {d.status === 'aprovado' && lv && <p className="sm" style={{ margin: 0, color: 'var(--ok)', fontWeight: 500 }}>Versão {lv.n} aprovada pela organização.</p>}
      {showUp ? (
        <Uploader pid={pid} item={d.item} accept={accept} hint={hint} label={vs.length ? 'Enviar nova versão' : 'Escolher arquivo'} />
      ) : (
        !readOnly && vs.length > 0 && <Link className="btn sm" style={{ alignSelf: 'flex-start' }} href={`?novo=${encodeURIComponent(d.item)}`}><Icon n="upload" s={16} />Enviar nova versão</Link>
      )}
      <Versions vs={vs} />
    </section>
  )
}
