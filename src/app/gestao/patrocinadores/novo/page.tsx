import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, NoPerm, Empty } from '@/components/ui'
import { Submit, AccessModeFields } from '@/components/client'
import { createSponsor } from '../../actions'

export default async function NovoPatrocinador({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const v = await searchParams
  const c = await gestaoCtx()
  if (!can(c.admin, 'patrocinadores', 'criar')) return <NoPerm />
  const ev = c.event
  if (!ev || ev.status !== 'ativa') return <div className="card"><Empty icon="cal" title="Selecione uma edição ativa" /></div>
  const { data: quotas } = await c.supabase.from('quotas').select('*').eq('event_id', ev.id).order('ordem')
  return (
    <>
      <PageHead crumbs={[[`${ev.nome} ${ev.edicao}`, '/gestao'], ['Patrocinadores', '/gestao/patrocinadores'], ['Cadastrar']]} title="Cadastrar patrocinador" desc={`Empresa, cota em ${ev.nome} ${ev.edicao} e o primeiro contato.`} />
      <form key={JSON.stringify(v)} action={createSponsor} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 900 }}>
        <h2 style={{ fontSize: 17 }}>1. Empresa</h2>
        <p className="sm mut" style={{ margin: '-12px 0 0' }}>Se o CNPJ já estiver cadastrado, a empresa é reaproveitada e só a participação nesta edição é criada.</p>
        <div className="grid2">
          <div className="f"><label htmlFor="cnpj">CNPJ</label><input id="cnpj" name="cnpj" defaultValue={v.cnpj} className="in-t" placeholder="00.000.000/0000-00" required /></div>
          <div className="f"><label htmlFor="razao_social">Razão social</label><input id="razao_social" name="razao_social" defaultValue={v.razao_social} className="in-t" /></div>
          <div className="f"><label htmlFor="nome_fantasia">Nome fantasia</label><input id="nome_fantasia" name="nome_fantasia" defaultValue={v.nome_fantasia} className="in-t" /></div>
          <div className="f"><label htmlFor="endereco">Endereço</label><input id="endereco" name="endereco" defaultValue={v.endereco} className="in-t" placeholder="Opcional" /></div>
        </div>
        <h2 style={{ fontSize: 17 }}>2. Participação</h2>
        <div className="f">
          <span className="lbl">Cota contratada</span>
          <div className="grid2">
            {(quotas ?? []).map((q) => (
              <label key={q.id} className="opt">
                <input type="radio" name="quota_id" value={q.id} defaultChecked={v.quota_id === q.id} required />
                <span><b style={{ fontWeight: 600 }}>{q.nome}</b><br /><span className="sm mut">{q.area || '—'} · {(q as any).staff_incluido} STAFF · {q.kva} KVA</span></span>
              </label>
            ))}
          </div>
        </div>
        <div className="f" style={{ maxWidth: 320 }}><label htmlFor="valor">Valor negociado (R$)</label><input id="valor" name="valor" defaultValue={v.valor} className="in-t" placeholder="Opcional" /><small>Pode ser informado depois.</small></div>
        <h3 style={{ fontSize: 14, margin: 0 }}>Dados do patrocínio (opcionais)</h3>
        <div className="f"><label htmlFor="obs_pagamento">Observações de pagamento</label><input id="obs_pagamento" name="obs_pagamento" defaultValue={v.obs_pagamento} className="in-t" /></div>
        <div className="grid2">
          <div className="f"><label htmlFor="primeiro_pagamento">Data do primeiro pagamento</label><input id="primeiro_pagamento" name="primeiro_pagamento" type="date" defaultValue={v.primeiro_pagamento} className="in-t" /></div>
          <div className="f"><label htmlFor="parcelas">Quantidade de parcelas</label><input id="parcelas" name="parcelas" type="number" min={1} defaultValue={v.parcelas} className="in-t" placeholder="À vista" /></div>
          <div className="f"><label htmlFor="contrato_social_url">Link do contrato social</label><input id="contrato_social_url" name="contrato_social_url" type="url" defaultValue={v.contrato_social_url} className="in-t" /></div>
          <div className="f"><label htmlFor="procuracao_url">Link da procuração</label><input id="procuracao_url" name="procuracao_url" type="url" defaultValue={v.procuracao_url} className="in-t" /></div>
        </div>
        <h2 style={{ fontSize: 17 }}>3. Contato responsável</h2>
        <div className="grid2">
          <div className="f"><label htmlFor="nome">Nome</label><input id="nome" name="nome" defaultValue={v.nome} className="in-t" required /></div>
          <div className="f"><label htmlFor="email">E-mail</label><input id="email" name="email" defaultValue={v.email} type="email" className="in-t" required /></div>
          <div className="f"><label htmlFor="cargo">Cargo</label><input id="cargo" name="cargo" defaultValue={v.cargo} className="in-t" /></div>
          <div className="f"><label htmlFor="telefone">Telefone (WhatsApp)</label><input id="telefone" name="telefone" type="tel" defaultValue={v.telefone} className="in-t" placeholder="(11) 99999-9999" required /></div>
        </div>
        <AccessModeFields defaultMode={v.modo || 'convite'} />
        <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}><Submit pending="Cadastrando…">Cadastrar patrocinador</Submit><span className="sm soft">Outros contatos podem ser adicionados depois.</span></div>
      </form>
    </>
  )
}
