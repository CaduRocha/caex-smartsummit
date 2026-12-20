import { portalCtx } from '@/lib/ctx'
import { PageHead, Chip } from '@/components/ui'
import { SlotCard } from '@/components/portal'
import { Submit } from '@/components/client'
import { dt } from '@/lib/format'
import { setBrandbook } from '../actions'

export default async function Identidade({ searchParams }: { searchParams: Promise<{ novo?: string }> }) {
  const { novo } = await searchParams
  const c = await portalCtx()
  const logo = c.deliveries.find((d) => d.item === 'logo')
  const bb = c.deliveries.find((d) => d.item === 'brandbook')
  return (
    <>
      <PageHead crumbs={[['Início', '/portal'], ['Identidade da marca']]} title="Identidade da marca" desc="A logomarca é obrigatória e é usada em todas as peças do evento. O brandbook é opcional." />
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <div style={{ flex: '1 1 420px' }}>
          {logo && (
            <SlotCard d={logo} pid={c.part.id} title="Logomarca vetorizada" readOnly={c.readOnly} reup={novo === 'logo'}
              spec={`Obrigatória · AI, EPS, SVG ou PDF vetorial. PNG e JPG não são aceitos. Prazo: ${dt(c.event.prazo_logo)}.`}
              accept={['ai', 'eps', 'svg', 'pdf']} hint="AI, EPS, SVG ou PDF vetorial" />
          )}
        </div>
        <div style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {bb && (
            <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: 17 }}>Sua empresa tem manual da marca (brandbook)?</h2>
              <p className="sm mut" style={{ margin: 0 }}>Ajuda a organização a aplicar a sua marca do jeito certo. Se não tiver, tudo bem. Prazo: {dt(c.event.prazo_brandbook)}.</p>
              {c.readOnly || bb.status === 'aprovado' ? (
                <p style={{ margin: 0 }}>{bb.tem_brandbook === true ? 'Sim, a empresa tem brandbook.' : bb.tem_brandbook === false ? 'A empresa não tem brandbook.' : 'Ainda não informado.'}</p>
              ) : (
                <div className="grid2">
                  {[['sim', 'Sim, vou enviar'], ['nao', 'Não temos']].map(([k, l]) => (
                    <form key={k} action={setBrandbook}>
                      <input type="hidden" name="tem" value={k} />
                      <Submit className={`btn ${(bb.tem_brandbook === true && k === 'sim') || (bb.tem_brandbook === false && k === 'nao') ? 'pri' : ''}`} style={{ width: '100%', height: 48 }}>{l}</Submit>
                    </form>
                  ))}
                </div>
              )}
            </section>
          )}
          {bb?.tem_brandbook === true && (
            <SlotCard d={bb} pid={c.part.id} title="Manual da marca (Brandbook)" readOnly={c.readOnly} reup={novo === 'brandbook'} spec="PDF · opcional" accept={['pdf']} hint="PDF" />
          )}
          {bb?.tem_brandbook === false && (
            <section className="card pad"><Chip t={['Não se aplica', 'mu']} /><p className="sm mut" style={{ margin: '8px 0 0' }}>Vamos usar a logomarca enviada e as orientações gerais do evento.</p></section>
          )}
        </div>
      </div>
    </>
  )
}
