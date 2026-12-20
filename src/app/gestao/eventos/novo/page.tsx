import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, NoPerm } from '@/components/ui'
import { Submit } from '@/components/client'
import { createEvent } from '../../actions'

export default async function NovoEvento() {
  const c = await gestaoCtx()
  if (!can(c.admin, 'eventos', 'criar')) return <NoPerm />
  return (
    <>
      <PageHead crumbs={[['Eventos', '/gestao/eventos'], ['Nova edição']]} title="Nova edição" desc="Crie o evento e, se quiser, reaproveite as cotas e peças de uma edição anterior." />
      <form action={createEvent} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 860 }}>
        <div className="grid2">
          <div className="f"><label htmlFor="nome">Nome do evento</label><input id="nome" name="nome" className="in-t" defaultValue="Smart Summit" required /></div>
          <div className="f"><label htmlFor="edicao">Edição</label><input id="edicao" name="edicao" className="in-t" placeholder="2028" required /></div>
          <div className="f"><label htmlFor="slug">Endereço (slug)</label><input id="slug" name="slug" className="in-t" placeholder="smart-summit-2028" /><small>Em branco: gerado do nome e da edição.</small></div>
          <div className="f"><label htmlFor="inicio">Início</label><input id="inicio" name="inicio" type="date" className="in-t" required /></div>
          <div className="f"><label htmlFor="fim">Fim</label><input id="fim" name="fim" type="date" className="in-t" required /></div>
          <div className="f"><label htmlFor="local">Local</label><input id="local" name="local" className="in-t" defaultValue="ExpoRio Cidade Nova" /></div>
          <div className="f"><label htmlFor="cidade">Cidade</label><input id="cidade" name="cidade" className="in-t" defaultValue="Rio de Janeiro" /></div>
        </div>
        <h2 style={{ fontSize: 17 }}>Prazos de entrega</h2>
        <div className="grid2">
          <div className="f"><label htmlFor="prazo_logo">Logomarca</label><input id="prazo_logo" name="prazo_logo" type="date" className="in-t" /></div>
          <div className="f"><label htmlFor="prazo_brandbook">Brandbook</label><input id="prazo_brandbook" name="prazo_brandbook" type="date" className="in-t" /></div>
          <div className="f"><label htmlFor="prazo_artes">Artes do estande</label><input id="prazo_artes" name="prazo_artes" type="date" className="in-t" /></div>
        </div>
        <div className="f">
          <label htmlFor="copiar_de">Copiar cotas e peças de</label>
          <select id="copiar_de" name="copiar_de" className="in-t" defaultValue={c.events[0]?.id ?? ''}>
            <option value="">Começar do zero</option>
            {c.events.map((e) => <option key={e.id} value={e.id}>{e.nome} {e.edicao}</option>)}
          </select>
          <small>Patrocinadores, entregas e mensagens nunca são copiados.</small>
        </div>
        <div className="row"><Submit>Criar edição</Submit></div>
      </form>
    </>
  )
}
