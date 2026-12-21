import Link from 'next/link'
import { Suspense } from 'react'
import { gestaoCtx } from '@/lib/ctx'
import { can, canPreview } from '@/lib/perms'
import { PageHead, Chip, Bar, NoPerm, Empty } from '@/components/ui'
import { SearchBox, NavSelect, Confirm } from '@/components/client'
import { Icon } from '@/components/Icon'
import { ACESSO } from '@/lib/labels'
import { brl, type Row } from '@/lib/format'
import { concl } from '@/lib/entregas'
import { setAcesso } from '../actions'

export default async function Patrocinadores({ searchParams }: { searchParams: Promise<{ q?: string; cota?: string; acesso?: string }> }) {
  const { q = '', cota = '', acesso = '' } = await searchParams
  const c = await gestaoCtx()
  if (!can(c.admin, 'patrocinadores')) return <NoPerm />
  const ev = c.event
  if (!ev) return <div className="card"><Empty icon="cal" title="Nenhuma edição selecionada" /></div>
  const [{ data: parts }, { data: quotas }, { data: dels }, { data: acc }] = await Promise.all([
    c.supabase.from('participations').select('*, company:companies(*), quota:quotas(nome)').eq('event_id', ev.id).order('created_at'),
    c.supabase.from('quotas').select('id, nome').eq('event_id', ev.id).order('ordem'),
    c.supabase.from('deliveries').select('participation_id, status, participations!inner(event_id)').eq('participations.event_id', ev.id),
    c.supabase.from('contact_access').select('participation_id, convite, ativo, participations!inner(event_id)').eq('participations.event_id', ev.id),
  ])
  const editar = ev.status === 'ativa' && can(c.admin, 'patrocinadores', 'editar')
  const all = (parts ?? []) as Row[]
  const ql = q.toLowerCase()
  const ps = all.filter((p) => (!ql || `${p.company.nome_fantasia} ${p.company.razao_social} ${p.company.cnpj}`.toLowerCase().includes(ql)) && (!cota || p.quota_id === cota) && (!acesso || p.acesso === acesso))
  const base = (k: string) => {
    const s = new URLSearchParams({ q, cota, acesso })
    s.delete(k)
    ;[...s.keys()].forEach((x) => !s.get(x) && s.delete(x))
    return `/gestao/patrocinadores?${s.toString()}${s.toString() ? '&' : ''}${k}=`
  }
  return (
    <>
      <PageHead
        crumbs={[[`${ev.nome} ${ev.edicao}`, '/gestao'], ['Patrocinadores']]}
        title="Patrocinadores"
        desc={`Empresas de ${ev.nome} ${ev.edicao}, com cota, contatos e situação do acesso.`}
        actions={ev.status === 'ativa' && can(c.admin, 'patrocinadores', 'criar') ? <Link className="btn pri" href="/gestao/patrocinadores/novo"><Icon n="plus" s={16} w={2} />Cadastrar patrocinador</Link> : undefined}
      />
      <section className="card">
        <div className="row pad" style={{ gap: 10 }}>
          <div style={{ flex: '1 1 260px' }}><Suspense><SearchBox placeholder="Buscar por nome ou CNPJ" /></Suspense></div>
          <NavSelect label="Filtrar por cota" value={cota} base={base('cota')} options={[['', 'Todas as cotas'], ...((quotas ?? []).map((x) => [x.id, x.nome]) as [string, string][])]} style={{ width: 'auto', height: 40, fontSize: 14 }} />
          <NavSelect label="Filtrar por acesso" value={acesso} base={base('acesso')} options={[['', 'Todas as situações'], ...(Object.entries(ACESSO).map(([k, v]) => [k, v[0]]) as [string, string][])]} style={{ width: 'auto', height: 40, fontSize: 14 }} />
        </div>
        {ps.length ? (
          <div className="scroll">
            <table className="t">
              <thead><tr><th style={{ width: '30%' }}>Empresa</th><th>Cota</th><th>Valor negociado</th><th>Contatos</th><th>Acesso</th><th style={{ width: '14%' }}>Conclusão</th><th>Ações</th></tr></thead>
              <tbody>
                {ps.map((p) => {
                  const cs = (acc ?? []).filter((a) => a.participation_id === p.id && a.ativo)
                  const pend = cs.filter((a) => ['pendente', 'enviado', 'senha_provisoria'].includes(a.convite)).length
                  return (
                    <tr key={p.id} className="cl">
                      <td><Link href={`/gestao/patrocinadores/${p.id}`} style={{ color: 'var(--ink)' }}>{p.company.nome_fantasia}</Link><div className="sm soft">{p.company.cnpj}{p.email_desativado ? <span style={{ color: 'var(--wa)' }}> · e-mail desativado</span> : null}</div></td>
                      <td>{p.quota.nome}</td>
                      <td>{p.valor ? brl(p.valor) : '—'}</td>
                      <td>{cs.length}{pend ? <span className="sm" style={{ color: 'var(--wa)' }}> · {pend} sem ativar</span> : null}</td>
                      <td><Chip t={ACESSO[p.acesso]} /></td>
                      <td><Bar pct={concl((dels ?? []).filter((d) => d.participation_id === p.id))} /></td>
                      <td>
                        <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                          <Link className="btn sm" href={`/gestao/patrocinadores/${p.id}${editar ? '?tab=contatos' : ''}`}><Icon n="edit" s={14} />{editar ? 'Editar' : 'Abrir'}</Link>
                          {canPreview(c.admin) && <a className="btn sm" href={`/gestao/ver-como/${p.id}`}><Icon n="eye" s={14} />Ver como</a>}
                          {editar && p.acesso !== 'encerrado' && (
                            <form action={setAcesso}>
                              <input type="hidden" name="pid" value={p.id} /><input type="hidden" name="voltar" value="/gestao/patrocinadores" />
                              <input type="hidden" name="acesso" value={p.acesso === 'suspenso' ? 'ativo' : 'suspenso'} />
                              {p.acesso === 'suspenso' ? <button type="submit" className="btn sm">Reativar</button> : <Confirm label="Confirmar"><Icon n="lock" s={14} />Suspender</Confirm>}
                            </form>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : all.length ? (
          <Empty icon="search" title="Nenhum resultado" text="Nenhuma empresa corresponde à busca e aos filtros."><Link className="btn sm" href="/gestao/patrocinadores">Limpar filtros</Link></Empty>
        ) : (
          <Empty icon="bld" title="Nenhum patrocinador nesta edição" text="Cadastre a primeira empresa, defina a cota e libere o acesso aos contatos." />
        )}
        <div className="pad sm soft" style={{ borderTop: '1px solid var(--line2)' }}>{ps.length} de {all.length} patrocinadores</div>
      </section>
    </>
  )
}
