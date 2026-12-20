import Link from 'next/link'
import { notFound } from 'next/navigation'
import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, Chip, NoPerm } from '@/components/ui'
import { Submit } from '@/components/client'
import { Icon } from '@/components/Icon'
import { ENTREGA, itemNome } from '@/lib/labels'
import { dtHora, mb, type Row } from '@/lib/format'
import { reviewDelivery } from '../../actions'

const CHK: Record<string, string[]> = {
  logo: ['Arquivo vetorial (AI, EPS, SVG ou PDF vetorial)', 'Versões para fundo claro e escuro', 'Cores e proporções corretas'],
  brandbook: ['Documento completo e legível', 'Inclui cores, tipografia e usos da logomarca'],
  art: ['Tamanho 1:1, na medida com sangria', 'Resolução mínima de 150 DPI', 'Sangria de 5 cm aplicada', 'Logomarca legível, com respiro das bordas'],
}

export default async function Revisao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const c = await gestaoCtx()
  if (!can(c.admin, 'entregas')) return <NoPerm />
  const { data: d } = await c.supabase.from('deliveries').select('*, versions:delivery_versions(*), p:participations(*, company:companies(nome_fantasia), quota:quotas(nome), event:events(*))').eq('id', id).maybeSingle()
  if (!d) notFound()
  const p = d.p as Row
  const { data: pecas } = await c.supabase.from('quota_pieces').select('*').eq('quota_id', p.quota_id)
  const peca = (pecas ?? []).find((x: Row) => 'art:' + x.chave === d.item)
  const vs = [...(d.versions ?? [])].sort((a: Row, b: Row) => b.n - a.n) as Row[]
  const lv = vs[0]
  const podeAprovar = d.status === 'analise' && can(c.admin, 'entregas', 'aprovar') && p.event.status === 'ativa'
  const tipo = d.item.startsWith('art:') ? 'art' : d.item
  return (
    <>
      <PageHead
        crumbs={[['Entregas', '/gestao/entregas'], [p.company.nome_fantasia, `/gestao/patrocinadores/${p.id}?tab=entregas`], [itemNome(d.item, pecas ?? [])]]}
        title={itemNome(d.item, pecas ?? [])}
        desc={`${p.company.nome_fantasia} · Cota ${p.quota.nome}`}
        actions={<Chip t={ENTREGA[d.status]} />}
      />
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <section className="card pad" style={{ flex: '2 1 460px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {peca && <dl className="dl" style={{ gridTemplateColumns: '1fr 1fr' }}><div><dt>Espaço útil</dt><dd>{peca.espaco_util}</dd></div><div><dt>Com sangria de 5 cm</dt><dd>{peca.com_sangria}</dd></div></dl>}
          {lv ? (
            <div className="row" style={{ flexWrap: 'nowrap', padding: '12px 14px', border: '1px solid var(--line)', borderRadius: 12 }}>
              <span style={{ color: 'var(--acci)' }}><Icon n="file" s={22} /></span>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 500, overflowWrap: 'anywhere' }}>v{lv.n} · {lv.file_name}</div><div className="sm soft">{mb(lv.size_bytes)} · {dtHora(lv.created_at)} · {lv.enviado_por_nome}</div></div>
              <a className="btn sm" href={`/arquivo?path=${encodeURIComponent(lv.file_path)}&nome=${encodeURIComponent(lv.file_name)}`}><Icon n="down" s={16} />Baixar</a>
            </div>
          ) : <p className="mut">Nenhum arquivo enviado ainda.</p>}
          {podeAprovar && (
            <form action={reviewDelivery} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input type="hidden" name="delivery_id" value={id} />
              <div className="f"><span className="lbl">Conferência</span><div style={{ display: 'grid', gap: 8 }}>{CHK[tipo].map((x) => <label key={x} className="chk"><input type="checkbox" />{x}</label>)}</div></div>
              <div className="f"><label htmlFor="fb">Justificativa da correção</label><textarea id="fb" name="feedback" className="in-t" rows={4} placeholder="Explique o que precisa mudar. O patrocinador vê esta mensagem." /><small>Obrigatória só para pedir correção.</small></div>
              <div className="row">
                <Submit className="btn" name="decisao" value="correcao" pending="Enviando…">Pedir correção</Submit>
                <Submit className="btn pri" name="decisao" value="aprovar" pending="Aprovando…"><Icon n="ok" s={16} w={2} />Aprovar</Submit>
              </div>
            </form>
          )}
        </section>
        <section className="card pad" style={{ flex: '1 1 300px' }}>
          <h2 style={{ fontSize: 17, marginBottom: 8 }}>Histórico de versões</h2>
          {vs.map((v) => (
            <div key={v.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line2)', fontSize: 14 }}>
              <div style={{ fontWeight: 500, overflowWrap: 'anywhere' }}><a href={`/arquivo?path=${encodeURIComponent(v.file_path)}&nome=${encodeURIComponent(v.file_name)}`}>v{v.n} · {v.file_name}</a></div>
              <div className="sm soft">{mb(v.size_bytes)} · {dtHora(v.created_at)} · {v.enviado_por_nome}</div>
              {v.feedback && <div className="sm" style={{ color: 'var(--er)', marginTop: 2 }}>Correção pedida por {v.revisado_por_nome}: {v.feedback}</div>}
              {!v.feedback && v.revisado_em && <div className="sm" style={{ color: 'var(--ok)', marginTop: 2 }}>Aprovada por {v.revisado_por_nome}</div>}
            </div>
          ))}
          <Link className="sm" href="/gestao/entregas">← Voltar para a fila</Link>
        </section>
      </div>
    </>
  )
}
