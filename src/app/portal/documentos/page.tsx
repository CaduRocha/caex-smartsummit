import { portalCtx } from '@/lib/ctx'
import { PageHead, Empty } from '@/components/ui'
import { Icon } from '@/components/Icon'
import { dt, mb, type Row } from '@/lib/format'

export default async function Documentos() {
  const c = await portalCtx()
  const { data } = await c.supabase.from('documents').select('*').eq('event_id', c.event.id).or(`quota_id.is.null,quota_id.eq.${c.part.quota_id}`).order('created_at', { ascending: false })
  const ds = (data ?? []) as Row[]
  return (
    <>
      <PageHead crumbs={[['Início', '/portal'], ['Documentos importantes']]} title="Documentos importantes" desc="Materiais da organização para o seu patrocínio: manuais, regulamentos e orientações." />
      <section className="card">
        {ds.length ? ds.map((d) => (
          <div key={d.id} className="row" style={{ flexWrap: 'nowrap', padding: '14px 18px', borderTop: '1px solid var(--line2)' }}>
            <span style={{ color: 'var(--acci)' }}><Icon n="file" s={22} /></span>
            <div style={{ flex: 1 }}><div style={{ fontWeight: 500 }}>{d.nome}</div><div className="sm soft">{mb(d.size_bytes)} · publicado em {dt(d.created_at)}</div></div>
            <a className="btn sm" href={`/documento?id=${d.id}`}><Icon n="down" s={16} />Baixar</a>
          </div>
        )) : <Empty icon="file" title="Nenhum documento por enquanto" text="Quando a organização publicar documentos, eles aparecem aqui." />}
      </section>
    </>
  )
}
