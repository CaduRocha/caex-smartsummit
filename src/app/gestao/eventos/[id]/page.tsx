import { notFound } from 'next/navigation'
import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, Chip, Tabs, NoPerm, Empty } from '@/components/ui'
import { Submit, Confirm } from '@/components/client'
import { EVENT_STATUS } from '@/lib/labels'
import { brl, dt, type Row } from '@/lib/format'
import { updateEvent, setEventStatus, setPrazos, saveQuota, savePiece } from '../../actions'

export default async function Evento({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { id } = await params
  const { tab = 'dados', q: editQ } = await searchParams
  const c = await gestaoCtx()
  if (!can(c.admin, 'eventos')) return <NoPerm />
  const e = c.events.find((x) => x.id === id)
  if (!e) notFound()
  const ro = !can(c.admin, 'eventos', 'editar')
  const { data: quotas } = await c.supabase.from('quotas').select('*, pieces:quota_pieces(*)').eq('event_id', id).order('ordem')
  const base = `/gestao/eventos/${id}`
  const inp = (name: string, label: string, val: unknown, type = 'text') => (
    <div className="f"><label htmlFor={name}>{label}</label><input id={name} name={name} type={type} className="in-t" defaultValue={String(val ?? '')} disabled={ro} /></div>
  )
  return (
    <>
      <PageHead crumbs={[['Eventos', '/gestao/eventos'], [`${e.nome} ${e.edicao}`]]} title={`${e.nome} ${e.edicao}`} desc={`${dt(e.inicio)} a ${dt(e.fim)} · ${e.local}, ${e.cidade}`} actions={<Chip t={EVENT_STATUS[e.status]} />} />
      <Tabs current={tab} items={[['dados', 'Dados da edição', base], ['prazos', 'Prazos de entrega', base + '?tab=prazos'], ['cotas', 'Cotas e peças', base + '?tab=cotas'], ['status', 'Status', base + '?tab=status']]} />
      {tab === 'dados' && (
        <form action={updateEvent} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <input type="hidden" name="id" value={id} />
          <div className="grid2">
            {inp('nome', 'Nome do evento', e.nome)}{inp('edicao', 'Edição', e.edicao)}{inp('slug', 'Endereço (slug)', e.slug)}{inp('local', 'Local', e.local)}
            {inp('inicio', 'Início', e.inicio, 'date')}{inp('fim', 'Fim', e.fim, 'date')}{inp('cidade', 'Cidade', e.cidade)}
          </div>
          {!ro && <div className="row"><Submit>Salvar alterações</Submit></div>}
        </form>
      )}
      {tab === 'prazos' && (
        <form action={setPrazos} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 860 }}>
          <input type="hidden" name="id" value={id} />
          <div><h2 style={{ fontSize: 17 }}>Prazos de entrega</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>Os patrocinadores veem estes prazos no portal. Sugestão: logo e brandbook antes das artes, porque as artes dependem da logo aprovada.</p></div>
          <div className="grid2">{inp('prazo_logo', 'Logomarca vetorizada', e.prazo_logo, 'date')}{inp('prazo_brandbook', 'Manual da marca (Brandbook)', e.prazo_brandbook, 'date')}{inp('prazo_artes', 'Artes do estande', e.prazo_artes, 'date')}</div>
          {!ro && (
            <>
              <label className="chk"><input type="checkbox" name="avisar" defaultChecked />Avisar por e-mail os patrocinadores já cadastrados quando um prazo mudar</label>
              <div className="row"><Submit>Salvar prazos</Submit></div>
            </>
          )}
        </form>
      )}
      {tab === 'cotas' && (
        <>
          {(quotas ?? []).map((q: Row) => (
            <section key={q.id} className="card">
              <div className="row pad" style={{ justifyContent: 'space-between' }}>
                <div><h2 style={{ fontSize: 17 }}>{q.nome}</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>{q.area || 'Área a definir'} · {q.ingressos} ingressos · {q.staff_incluido} STAFF · {q.kva} KVA · referência {brl(q.valor_referencia)}</p></div>
                {!ro && <a className="btn sm" href={editQ === q.id ? `${base}?tab=cotas` : `${base}?tab=cotas&q=${q.id}`}>{editQ === q.id ? 'Fechar' : 'Editar'}</a>}
              </div>
              {editQ === q.id && <QuotaForm eventId={id} q={q} />}
              <div className="scroll">
                <table className="t"><thead><tr><th style={{ width: '40%' }}>Peça de arte</th><th>Espaço útil</th><th>Com sangria</th></tr></thead>
                  <tbody>{(q.pieces ?? []).sort((a: Row, b: Row) => a.ordem - b.ordem).map((p: Row) => <tr key={p.id}><td style={{ fontWeight: 500 }}>{p.nome}</td><td>{p.espaco_util}</td><td>{p.com_sangria}</td></tr>)}</tbody>
                </table>
              </div>
              {editQ === q.id && (
                <form action={savePiece} className="pad row" style={{ borderTop: '1px solid var(--line2)', alignItems: 'flex-end' }}>
                  <input type="hidden" name="event_id" value={id} /><input type="hidden" name="quota_id" value={q.id} />
                  <div className="f" style={{ flex: '2 1 220px' }}><label>Nova peça</label><input name="nome" className="in-t" placeholder="Ex.: Testeira" /></div>
                  <div className="f" style={{ flex: '1 1 140px' }}><label>Espaço útil</label><input name="espaco_util" className="in-t" placeholder="1,00m x 0,50m" /></div>
                  <div className="f" style={{ flex: '1 1 140px' }}><label>Com sangria</label><input name="com_sangria" className="in-t" placeholder="1,10m x 0,60m" /></div>
                  <Submit className="btn">Adicionar peça</Submit>
                </form>
              )}
            </section>
          ))}
          {!(quotas ?? []).length && <div className="card"><Empty icon="list" title="Nenhuma cota" text="Crie as cotas antes de cadastrar patrocinadores." /></div>}
          {!ro && (
            <section className="card">
              <div className="pad"><h2 style={{ fontSize: 17 }}>Nova cota</h2></div>
              <QuotaForm eventId={id} />
            </section>
          )}
        </>
      )}
      {tab === 'status' && (
        <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 760 }}>
          <h2 style={{ fontSize: 17 }}>Status da edição</h2>
          {[
            ['ativa', 'Ativa', 'Patrocinadores acessam o portal e enviam materiais.'],
            ['encerrada', 'Encerrada', 'Portal em modo consulta. Nada pode ser enviado ou alterado.'],
            ['arquivada', 'Arquivada', 'Sai do seletor de eventos. Dados preservados para consulta e auditoria.'],
          ].map(([k, t, d]) => (
            <form key={k} action={setEventStatus} className="opt" style={{ alignItems: 'center', ...(e.status === k ? { borderColor: 'var(--acci)', background: 'var(--tint)' } : {}) }}>
              <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={k} />
              <span style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>{t}</b><br /><span className="sm mut">{d}</span></span>
              {e.status === k ? <span className="chip br">Atual</span> : !ro && <Confirm label={`Mudar para ${t.toLowerCase()}`}>Usar este</Confirm>}
            </form>
          ))}
          <p className="sm soft" style={{ margin: 0 }}>Não há exclusão de edições: o histórico é mantido.</p>
        </section>
      )}
    </>
  )
}

function QuotaForm({ eventId, q }: { eventId: string; q?: Row }) {
  return (
    <form action={saveQuota} className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14, borderTop: '1px solid var(--line2)' }}>
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="id" value={q?.id ?? ''} />
      <div className="grid2">
        <div className="f"><label>Nome</label><input name="nome" className="in-t" defaultValue={q?.nome ?? ''} required /></div>
        <div className="f"><label>Valor de referência (R$)</label><input name="valor_referencia" className="in-t" defaultValue={q?.valor_referencia ?? ''} placeholder="Opcional" /></div>
        <div className="f"><label>Área do estande</label><input name="area" className="in-t" defaultValue={q?.area ?? ''} /></div>
        <div className="f"><label>Ingressos</label><input name="ingressos" type="number" min={0} className="in-t" defaultValue={q?.ingressos ?? 0} /></div>
        <div className="f"><label>STAFF incluído</label><input name="staff_incluido" type="number" min={0} className="in-t" defaultValue={q?.staff_incluido ?? 0} /></div>
        <div className="f"><label>KVA incluído</label><input name="kva" type="number" min={0} className="in-t" defaultValue={q?.kva ?? 0} /></div>
      </div>
      <div className="row"><label className="chk"><input type="checkbox" name="kit_vip" defaultChecked={!!q?.kit_vip} />Kit VIP</label><label className="chk"><input type="checkbox" name="leads" defaultChecked={!!q?.leads} />Dashboard de Leads incluído</label></div>
      <div className="row"><Submit className="btn pri sm">{q ? 'Salvar cota' : 'Criar cota'}</Submit></div>
    </form>
  )
}
