import Link from 'next/link'
import { portalCtx } from '@/lib/ctx'
import { PageHead, Empty } from '@/components/ui'
import { SlotCard } from '@/components/portal'
import { Icon } from '@/components/Icon'
import { dt } from '@/lib/format'

const MAX = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB || 50)

export default async function Materiais({ searchParams }: { searchParams: Promise<{ novo?: string }> }) {
  const { novo } = await searchParams
  const c = await portalCtx()
  const arts = c.pecas.map((p) => ({ p, d: c.deliveries.find((d) => d.item === 'art:' + p.chave) })).filter((x) => x.d)
  return (
    <>
      <PageHead crumbs={[['Início', '/portal'], ['Materiais do estande']]} title="Materiais do estande" desc={`Artes da programação visual do seu estande ${c.quota.nome}${c.quota.area ? ` (${c.quota.area})` : ''}.`} />
      <div className="row note" style={{ background: 'var(--tint)', color: '#2B0050', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <Icon n="alert" s={18} />
        <span>Envie até <b>{dt(c.event.prazo_artes)}</b>, em tamanho 1:1, com no mínimo 150 DPI e já com a sangria de 5 cm. Arquivos de até {MAX} MB são enviados em partes: se a conexão cair, o envio continua de onde parou.</span>
      </div>
      {arts.length ? (
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', alignItems: 'start' }}>
          {arts.map(({ p, d }) => (
            <SlotCard key={p.id} d={d!} pid={c.part.id} title={p.nome} readOnly={c.readOnly} reup={novo === d!.item}
              spec={`Espaço útil ${p.espaco_util} · com sangria ${p.com_sangria}`}
              accept={['pdf', 'ai', 'eps', 'tif', 'tiff', 'jpg', 'jpeg', 'png', 'zip']} hint="PDF, AI, EPS, TIFF, JPG, PNG ou ZIP" />
          ))}
        </div>
      ) : <div className="card"><Empty icon="img" title="Nenhuma peça cadastrada para a sua cota" text="A organização ainda vai definir as peças." /></div>}
      <p className="sm soft" style={{ margin: 0 }}>Itens incluídos no estande, regras do pavilhão e contatos da montadora: <Link href="/portal/ajuda">Manual do Patrocinador</Link>.</p>
    </>
  )
}
