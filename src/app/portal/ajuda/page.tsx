import Link from 'next/link'
import { portalCtx } from '@/lib/ctx'
import { PageHead } from '@/components/ui'
import { Icon } from '@/components/Icon'

const MANUAL = '/manual/Manual_do_Patrocinador_Smart_Summit_2027.html'
const SECOES: [string, string][] = [['prazos', 'Prazos'], ['programacao', 'Programação'], ['estande', 'Meu estande'], ['kit', 'Kit VIP'], ['ingressos', 'Ingressos'], ['acessos', 'Acessos'], ['fornecedores', 'Fornecedores'], ['regras', 'Regras'], ['legalizacao', 'Legalização'], ['app', 'App e leads']]

export default async function Ajuda({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = '' } = await searchParams
  const c = await portalCtx()
  return (
    <>
      <PageHead crumbs={[['Início', '/portal'], ['Central de ajuda']]} title="Central de ajuda" desc="Manual do Patrocinador, prazos, regras e contatos da organização." />
      <div className="grid2">
        <section className="card pad row" style={{ flexWrap: 'nowrap', gap: 14, alignItems: 'flex-start' }}>
          <span style={{ width: 44, height: 44, flex: 'none', borderRadius: 12, background: 'var(--tint)', color: 'var(--acci)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon n="file" s={22} /></span>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 16 }}>Manual do Patrocinador {c.event.edicao}</h2>
            <p className="sm mut" style={{ margin: '2px 0 12px' }}>Arquivo HTML · abre em qualquer navegador, também sem internet.</p>
            <div className="row" style={{ gap: 8 }}>
              <a className="btn sm pri" href={MANUAL} download><Icon n="down" s={16} />Baixar manual</a>
              <a className="btn sm" href={MANUAL} target="_blank" rel="noopener">Abrir em nova aba</a>
            </div>
          </div>
        </section>
        <section className="card pad row" style={{ flexWrap: 'nowrap', gap: 14, alignItems: 'flex-start' }}>
          <span style={{ width: 44, height: 44, flex: 'none', borderRadius: 12, background: 'var(--tint)', color: 'var(--acci)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon n="mail" s={22} /></span>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 16 }}>Fale com a organização</h2>
            <p className="sm mut" style={{ margin: '2px 0 12px' }}>Mande sua dúvida pelo portal. A resposta fica registrada em Mensagens.</p>
            {!c.readOnly && <Link className="btn sm pri" href="/portal/mensagens?novo=1"><Icon n="send" s={16} />Enviar mensagem</Link>}
          </div>
        </section>
      </div>
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <section className="card pad" style={{ flex: '1 1 220px' }}>
          <h2 style={{ fontSize: 17, marginBottom: 10 }}>Ir para</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {SECOES.map(([k, l]) => <Link key={k} className="nv" href={`/portal/ajuda?s=${k}`} aria-current={s === k ? 'page' : undefined} style={{ color: 'var(--mu)', padding: '8px 10px' }}>{l}</Link>)}
          </div>
        </section>
        <section style={{ flex: '999 1 560px' }}>
          <iframe key={s} src={`${MANUAL}${s ? '#' + s : ''}`} title="Manual do Patrocinador" style={{ width: '100%', height: '78vh', minHeight: 520, border: '1px solid var(--line)', borderRadius: 14, background: '#fff', display: 'block' }} />
        </section>
      </div>
    </>
  )
}
