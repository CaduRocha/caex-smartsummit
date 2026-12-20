import { portalCtx } from '@/lib/ctx'
import { PageHead, Chip } from '@/components/ui'
import { CONVITE } from '@/lib/labels'
import type { Row } from '@/lib/format'

export default async function Empresa() {
  const c = await portalCtx()
  const { company: co, quota: q, event: ev } = c
  const { data: acc } = await c.supabase.from('contact_access').select('*, contact:contacts(*)').eq('participation_id', c.part.id).eq('ativo', true)
  return (
    <>
      <PageHead crumbs={[['Minha empresa']]} title="Minha empresa" desc="Dados cadastrais, contatos responsáveis e o que está incluído na sua cota." />
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <section className="card pad" style={{ flex: '2 1 420px' }}>
          <h2 style={{ fontSize: 17, marginBottom: 14 }}>Dados cadastrais</h2>
          <dl className="dl"><div><dt>Razão social</dt><dd>{co.razao_social}</dd></div><div><dt>Nome fantasia</dt><dd>{co.nome_fantasia}</dd></div><div><dt>CNPJ</dt><dd>{co.cnpj}</dd></div><div><dt>Endereço</dt><dd>{co.endereco || '—'}</dd></div></dl>
          <p className="sm soft" style={{ margin: '16px 0 0' }}>Para alterar estes dados, fale com a organização em Mensagens.</p>
        </section>
        <section className="card pad" style={{ flex: '1 1 320px' }}>
          <h2 style={{ fontSize: 17, marginBottom: 14 }}>Sua cota {q.nome}</h2>
          <dl className="dl" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div><dt>Edição</dt><dd>{ev.nome} {ev.edicao}</dd></div><div><dt>Estande</dt><dd>{q.area || '—'}</dd></div>
            <div><dt>Ingressos (Sympla)</dt><dd>{q.ingressos}</dd></div><div><dt>Credenciais de STAFF</dt><dd>{q.staff_incluido}</dd></div>
            <div><dt>Energia incluída</dt><dd>{q.kva} KVA</dd></div><div><dt>Kit VIP</dt><dd>{q.kit_vip ? 'Incluído' : 'Não incluído'}</dd></div>
          </dl>
        </section>
      </div>
      <section className="card">
        <div className="pad"><h2 style={{ fontSize: 17 }}>Contatos responsáveis</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>Pessoas da sua empresa com acesso. Novos contatos são incluídos pela organização.</p></div>
        <div className="scroll"><table className="t"><thead><tr><th>Nome</th><th>Cargo</th><th>E-mail</th><th>Acesso</th></tr></thead>
          <tbody>{(acc ?? []).map((a: Row) => <tr key={a.contact.id}><td style={{ fontWeight: 500 }}>{a.contact.nome}{a.contact.id === c.contact?.id && <span className="sm soft"> (você)</span>}</td><td>{a.contact.cargo || '—'}</td><td className="sm">{a.contact.email}</td><td><Chip t={CONVITE[a.convite]} /></td></tr>)}</tbody></table></div>
      </section>
    </>
  )
}
