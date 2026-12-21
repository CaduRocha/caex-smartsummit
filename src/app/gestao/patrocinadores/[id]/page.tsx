import Link from 'next/link'
import { notFound } from 'next/navigation'
import { gestaoCtx } from '@/lib/ctx'
import { can, canPreview } from '@/lib/perms'
import { PageHead, Chip, Tabs, NoPerm, Empty, Bar } from '@/components/ui'
import { Submit, Confirm, AccessModeFields } from '@/components/client'
import { Icon } from '@/components/Icon'
import { ACESSO, CONVITE, ENTREGA, THREAD, itemNome } from '@/lib/labels'
import { brl, dt, dtHora, type Row } from '@/lib/format'
import { Uploader } from '@/components/Uploader'
import { concl, prazoDe, ordemItem, evDe, formatosDe } from '@/lib/entregas'
import { updateCompany, updateParticipation, setAcesso, addContact, contactAction, updateContact, setPrazosPatrocinador, setEmailComunicacao, enviarWhatsappContato, enviarEmailTeste } from '../../actions'

export default async function Patrocinador({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; senha?: string; edit?: string; wa?: string }> }) {
  const { id } = await params
  const { tab = 'geral', senha, edit, wa } = await searchParams
  const c = await gestaoCtx()
  if (!can(c.admin, 'patrocinadores')) return <NoPerm />
  const { data: p } = await c.supabase.from('participations').select('*, company:companies(*), event:events(*), quota:quotas(*)').eq('id', id).maybeSingle()
  if (!p) notFound()
  const ev = p.event as Row
  const co = p.company as Row
  const ok = ev.status === 'ativa' && can(c.admin, 'patrocinadores', 'editar')
  const [{ data: access }, { data: dels }, { data: pecas }, { data: threads }, { data: others }, { data: quotas }, { data: logs }] = await Promise.all([
    c.supabase.from('contact_access').select('*, contact:contacts(*)').eq('participation_id', id),
    c.supabase.from('deliveries').select('*, versions:delivery_versions(*)').eq('participation_id', id),
    c.supabase.from('quota_pieces').select('*').eq('quota_id', p.quota_id),
    c.supabase.from('threads').select('*').eq('participation_id', id).order('updated_at', { ascending: false }),
    c.supabase.from('participations').select('*, event:events(nome, edicao), quota:quotas(nome)').eq('company_id', co.id).neq('id', id),
    c.supabase.from('quotas').select('id, nome').eq('event_id', ev.id).order('ordem'),
    c.supabase.from('audit_log').select('*').eq('alvo', co.nome_fantasia).order('at', { ascending: false }).limit(50),
  ])
  const ds = ((dels ?? []) as Row[]).sort((a, b) => ordemItem(a.item) - ordemItem(b.item))
  const base = `/gestao/patrocinadores/${id}`
  return (
    <>
      <PageHead
        crumbs={[[`${ev.nome} ${ev.edicao}`, '/gestao'], ['Patrocinadores', '/gestao/patrocinadores'], [co.nome_fantasia]]}
        title={co.nome_fantasia}
        desc={`${co.cnpj} · Cota ${p.quota.nome} · ${ev.nome} ${ev.edicao}`}
        actions={
          <>
            <Chip t={ACESSO[p.acesso]} />
            {canPreview(c.admin) && <a className="btn sm" href={`/gestao/ver-como/${id}`}><Icon n="eye" s={16} />Ver como patrocinador</a>}
            {ok && p.acesso !== 'encerrado' && (
              <form action={setAcesso}>
                <input type="hidden" name="pid" value={id} />
                <input type="hidden" name="acesso" value={p.acesso === 'suspenso' ? 'ativo' : 'suspenso'} />
                {p.acesso === 'suspenso' ? <Submit className="btn sm">Reativar acesso</Submit> : <Confirm label="Confirmar suspensão"><Icon n="lock" s={14} />Suspender acesso</Confirm>}
              </form>
            )}
          </>
        }
      />
      <Tabs
        current={tab}
        items={[
          ['geral', 'Visão geral', base],
          ['contatos', `Contatos e acessos (${(access ?? []).length})`, base + '?tab=contatos'],
          ['entregas', 'Entregas', base + '?tab=entregas'],
          ['mensagens', `Mensagens (${(threads ?? []).length})`, base + '?tab=mensagens'],
          ['historico', 'Histórico', base + '?tab=historico'],
        ]}
      />

      {!ok && (
        <div className="card pad sm" style={{ borderColor: 'var(--wa)', background: 'var(--wab)', color: 'var(--wa)' }}>
          {ev.status !== 'ativa'
            ? `A edição ${ev.nome} ${ev.edicao} está ${ev.status}. Edições e convites ficam bloqueados fora de uma edição ativa.`
            : 'Seu perfil não tem permissão para editar patrocinadores.'}
        </div>
      )}
      {tab === 'geral' && (
        <>
          <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
            <form action={updateCompany} className="card pad" style={{ flex: '2 1 420px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input type="hidden" name="pid" value={id} /><input type="hidden" name="company_id" value={co.id} />
              <h2 style={{ fontSize: 17 }}>Empresa</h2>
              <div className="grid2">
                <div className="f"><label>CNPJ</label><input className="in-t" value={co.cnpj} disabled /></div>
                <div className="f"><label htmlFor="rs">Razão social</label><input id="rs" name="razao_social" className="in-t" defaultValue={co.razao_social} disabled={!ok} /></div>
                <div className="f"><label htmlFor="nf">Nome fantasia</label><input id="nf" name="nome_fantasia" className="in-t" defaultValue={co.nome_fantasia} disabled={!ok} /></div>
                <div className="f"><label htmlFor="en">Endereço</label><input id="en" name="endereco" className="in-t" defaultValue={co.endereco} disabled={!ok} /></div>
              </div>
              {ok && <div className="row"><Submit className="btn sm">Salvar empresa</Submit></div>}
            </form>
            <form action={updateParticipation} className="card pad" style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input type="hidden" name="pid" value={id} />
              <h2 style={{ fontSize: 17 }}>Participação</h2>
              <div className="f"><label htmlFor="cota">Cota</label>
                <select id="cota" name="quota_id" className="in-t" defaultValue={p.quota_id} disabled={!ok}>{(quotas ?? []).map((q) => <option key={q.id} value={q.id}>{q.nome}</option>)}</select>
              </div>
              <div className="f"><label htmlFor="valor">Valor negociado (R$)</label><input id="valor" name="valor" className="in-t" defaultValue={p.valor ?? ''} placeholder="Não informado" disabled={!ok} /></div>
                            <h3 style={{ fontSize: 14, marginTop: 4 }}>Dados do patrocínio (opcionais)</h3>
              <div className="f"><label htmlFor="obs_pagamento">Observações de pagamento</label><input id="obs_pagamento" name="obs_pagamento" className="in-t" defaultValue={p.obs_pagamento ?? ''} disabled={!ok} /></div>
              <div className="grid2">
                <div className="f"><label htmlFor="primeiro_pagamento">Data do primeiro pagamento</label><input id="primeiro_pagamento" name="primeiro_pagamento" type="date" className="in-t" defaultValue={p.primeiro_pagamento ?? ''} disabled={!ok} /></div>
                <div className="f"><label htmlFor="parcelas">Quantidade de parcelas</label><input id="parcelas" name="parcelas" type="number" min={1} className="in-t" defaultValue={p.parcelas ?? ''} placeholder="À vista" disabled={!ok} /></div>
              </div>
              <div className="f"><label htmlFor="contrato_social_url">Link do contrato social</label><input id="contrato_social_url" name="contrato_social_url" type="url" className="in-t" defaultValue={p.contrato_social_url ?? ''} disabled={!ok} /></div>
              <div className="f"><label htmlFor="procuracao_url">Link da procuração</label><input id="procuracao_url" name="procuracao_url" type="url" className="in-t" defaultValue={p.procuracao_url ?? ''} disabled={!ok} /></div>
              <div><div className="row sm" style={{ justifyContent: 'space-between', marginBottom: 6 }}><span className="mut">Conclusão das entregas</span></div><Bar pct={concl(ds)} /></div>
              {ok && <div className="row"><Submit className="btn sm">Salvar participação</Submit></div>}
            </form>
          </div>
          {(p.obs_pagamento || p.primeiro_pagamento || p.parcelas || p.contrato_social_url || p.procuracao_url || p.atend_nome || p.atend_email || p.atend_telefone) && (
            <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h2 style={{ fontSize: 17 }}>Dados do patrocínio (planilha)</h2>
              <div className="sm"><span className="mut">Pagamento: </span>{p.obs_pagamento || '—'}</div>
              <div className="sm"><span className="mut">Primeiro pagamento: </span>{p.primeiro_pagamento ? dt(p.primeiro_pagamento) : '—'} · <span className="mut">Parcelas: </span>{p.parcelas ?? 'à vista'}</div>
              <div className="sm"><span className="mut">Contato de atendimento: </span>{[p.atend_nome, p.atend_email, p.atend_telefone].filter(Boolean).join(' · ') || '—'}</div>
              <div className="row sm" style={{ gap: 16 }}>
                {p.contrato_social_url ? <a href={p.contrato_social_url} target="_blank" rel="noreferrer">Contrato social</a> : <span className="mut">Sem contrato social</span>}
                {p.procuracao_url ? <a href={p.procuracao_url} target="_blank" rel="noreferrer">Procuração / comprovante de poderes</a> : <span className="mut">Sem procuração</span>}
              </div>
            </section>
          )}
          <section className="card">
            <div className="pad"><h2 style={{ fontSize: 17 }}>Outras participações desta empresa</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>A empresa é um cadastro único; cada edição tem cota, valor e entregas próprios.</p></div>
            {(others ?? []).length ? (
              <div className="scroll"><table className="t"><thead><tr><th>Edição</th><th>Cota</th><th>Valor</th><th>Acesso</th></tr></thead>
                <tbody>{(others ?? []).map((o: Row) => <tr key={o.id}><td><Link href={`/gestao/patrocinadores/${o.id}`}>{o.event.nome} {o.event.edicao}</Link></td><td>{o.quota.nome}</td><td>{o.valor ? brl(o.valor) : '—'}</td><td><Chip t={ACESSO[o.acesso]} /></td></tr>)}</tbody></table></div>
            ) : <p className="pad sm mut" style={{ margin: 0, borderTop: '1px solid var(--line2)' }}>Primeira participação da empresa.</p>}
          </section>
          {ok && (
            <section className="card pad row" style={{ justifyContent: 'space-between' }}>
              <div><h2 style={{ fontSize: 17 }}>Encerrar participação</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>O acesso é encerrado. O histórico continua disponível.</p></div>
              <form action={setAcesso}><input type="hidden" name="pid" value={id} /><input type="hidden" name="acesso" value="encerrado" /><Confirm label="Confirmar encerramento">Encerrar</Confirm></form>
            </section>
          )}
        </>
      )}

      {tab === 'contatos' && (
        <>
          <section className="card pad" style={p.email_desativado ? { borderColor: 'var(--wa)', background: 'var(--wab)' } : undefined}>
            <div className="row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 320px' }}>
                <h2 style={{ fontSize: 17 }}>Comunicação por e-mail: {p.email_desativado ? 'desativada' : 'ativa'}</h2>
                <p className="sm mut" style={{ margin: '2px 0 0' }}>
                  {p.email_desativado
                    ? 'Nenhum e-mail é enviado por causa deste patrocinador: nem convites, nem avisos a ele, nem avisos à Gestão. Ative quando os dados estiverem conferidos.'
                    : 'Convites e avisos (prazos, documentos, mensagens) são enviados normalmente.'}
                </p>
              </div>
              {ok && (
                <form action={setEmailComunicacao}>
                  <input type="hidden" name="pid" value={id} />
                  <input type="hidden" name="desativar" value={p.email_desativado ? '0' : '1'} />
                  {p.email_desativado ? <Submit className="btn sm">Ativar comunicação por e-mail</Submit> : <Confirm label="Confirmar desativação">Desativar comunicação por e-mail</Confirm>}
                </form>
              )}
            </div>
          </section>
          <section className="card">
            <div className="pad"><h2 style={{ fontSize: 17 }}>Contatos responsáveis</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>Todos os contatos ativos veem as entregas e as mensagens desta participação.</p></div>
            {(access ?? []).length ? (
              <div className="scroll">
                <table className="t">
                  <thead><tr><th style={{ width: '30%' }}>Contato</th><th>Cargo</th><th>Acesso</th><th>Ações</th></tr></thead>
                  <tbody>
                    {(access ?? []).map((a: Row) => {
                      const k = a.contact
                      return (
                        <tr key={k.id}>
                          <td><div style={{ fontWeight: 500 }}>{k.nome}</div><div className="sm soft">{k.email}</div><div className="sm soft">{k.telefone || <span style={{ color: 'var(--wa)' }}>Sem telefone</span>}</div></td>
                          <td>{k.cargo || '—'}</td>
                          <td>{a.ativo ? <Chip t={CONVITE[a.convite]} /> : <span className="chip er">Acesso revogado</span>}{a.enviado_em && a.convite !== 'ativado' && <div className="sm soft" style={{ marginTop: 4 }}>em {dtHora(a.enviado_em)}</div>}</td>
                          <td>
                            {ok && (
                              <div className="row" style={{ gap: 6 }}>
                                <Link className="btn sm" href={`${base}?tab=contatos&edit=${k.id}`}><Icon n="edit" s={14} />Editar</Link>
                                {k.telefone ? <Link className="btn sm" href={`${base}?tab=contatos&wa=${k.id}`}><Icon n="send" s={14} />WhatsApp</Link> : <Link className="btn sm" href={`${base}?tab=contatos&edit=${k.id}`} title="Cadastre o telefone para enviar WhatsApp">WhatsApp (sem telefone)</Link>}
                                {a.ativo && a.convite === 'ativado' && <ActForm pid={id} cid={k.id} op="redefinir" label="Enviar link de nova senha" icon="send" />}
                                <form action={enviarEmailTeste}><input type="hidden" name="pid" value={id} /><input type="hidden" name="contact_id" value={k.id} /><Submit className="btn sm" pending="Enviando…" title="Envia uma prévia só para o seu e-mail">Testar e-mail</Submit></form>
                                {a.ativo && a.convite !== 'ativado' && <ActForm pid={id} cid={k.id} op="reenviar" label={a.convite === 'pendente' ? 'Enviar convite' : 'Reenviar convite'} icon="send" />}
                                {a.ativo && ['enviado', 'senha_provisoria'].includes(a.convite) && <ActForm pid={id} cid={k.id} op="invalidar" label="Invalidar" confirm />}
                                {a.ativo && <Link className="btn sm" href={`${base}?tab=contatos&senha=${k.id}`}>Senha provisória</Link>}
                                <ActForm pid={id} cid={k.id} op="remover" label="Remover" confirm />
                                {a.ativo ? <ActForm pid={id} cid={k.id} op="revogar" label="Revogar acesso" confirm /> : <ActForm pid={id} cid={k.id} op="restaurar" label="Restaurar acesso" />}
                              </div>
                            )}
                            {senha === k.id && ok && (
                              <form action={contactAction} className="row" style={{ marginTop: 8, alignItems: 'flex-end' }}>
                                <input type="hidden" name="pid" value={id} /><input type="hidden" name="contact_id" value={k.id} /><input type="hidden" name="op" value="senha" />
                                <input name="senha" className="in-t" style={{ width: 220, height: 36 }} placeholder="Nova senha provisória" minLength={8} required autoComplete="off" aria-label="Nova senha provisória" />
                                <Submit className="btn sm pri">Definir</Submit>
                              </form>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : <Empty icon="users" title="Nenhum contato" text="Adicione pelo menos um responsável para liberar o acesso." />}
          </section>
          {ok && wa && (access ?? []).some((a: Row) => a.contact.id === wa) && (() => {
            const k = (access ?? []).find((a: Row) => a.contact.id === wa)!.contact as Row
            return (
              <form action={enviarWhatsappContato} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <input type="hidden" name="pid" value={id} /><input type="hidden" name="contact_id" value={k.id} />
                <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ fontSize: 17 }}>WhatsApp para {k.nome} · {k.telefone}</h2><Link className="btn sm ghost" href={`${base}?tab=contatos`}>Cancelar</Link></div>
                <div className="f"><label htmlFor="wt">Mensagem</label><textarea id="wt" name="texto" className="in-t" rows={5} maxLength={1500} required style={{ height: 'auto' }} /></div>
                <div className="row"><Submit pending="Enviando…">Enviar pelo WhatsApp</Submit><span className="sm soft">Enviado por API não oficial: evite envio em massa e textos repetidos.</span></div>
              </form>
            )
          })()}
          {ok && edit && (access ?? []).some((a: Row) => a.contact.id === edit) && (() => {
            const k = (access ?? []).find((a: Row) => a.contact.id === edit)!.contact as Row
            return (
              <form action={updateContact} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <input type="hidden" name="pid" value={id} /><input type="hidden" name="contact_id" value={k.id} />
                <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ fontSize: 17 }}>Editar contato</h2><Link className="btn sm ghost" href={`${base}?tab=contatos`}>Cancelar</Link></div>
                <div className="grid2">
                  <div className="f"><label htmlFor="un">Nome</label><input id="un" name="nome" className="in-t" defaultValue={k.nome} required /></div>
                  <div className="f"><label htmlFor="ue">E-mail</label><input id="ue" name="email" type="email" className="in-t" defaultValue={k.email} required /></div>
                  <div className="f"><label htmlFor="uc">Cargo</label><input id="uc" name="cargo" className="in-t" defaultValue={k.cargo} /></div>
                  <div className="f"><label htmlFor="ut">Telefone (WhatsApp)</label><input id="ut" name="telefone" type="tel" className="in-t" defaultValue={k.telefone} placeholder="(11) 99999-9999" required /></div>
                </div>
                <div className="row"><Submit>Salvar contato</Submit></div>
              </form>
            )
          })()}
          {ok && (
            <form action={addContact} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input type="hidden" name="pid" value={id} />
              <h2 style={{ fontSize: 17 }}>Adicionar contato</h2>
              <div className="grid2">
                <div className="f"><label htmlFor="cn">Nome</label><input id="cn" name="nome" className="in-t" required /></div>
                <div className="f"><label htmlFor="ce">E-mail</label><input id="ce" name="email" type="email" className="in-t" required /></div>
                <div className="f"><label htmlFor="cc">Cargo</label><input id="cc" name="cargo" className="in-t" /></div>
                <div className="f"><label htmlFor="ct">Telefone (WhatsApp)</label><input id="ct" name="telefone" type="tel" className="in-t" placeholder="(11) 99999-9999" required /></div>
              </div>
              <AccessModeFields />
              <div className="row"><Submit>Adicionar contato</Submit></div>
            </form>
          )}
          <p className="sm soft" style={{ margin: 0 }}>Senhas ficam só no Supabase Auth. O CAEX não armazena senhas.</p>
        </>
      )}

      {tab === 'entregas' && (
        <form action={setPrazosPatrocinador} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input type="hidden" name="pid" value={id} />
          <div><h2 style={{ fontSize: 17 }}>Prazos desta empresa</h2><p className="sm mut" style={{ margin: '2px 0 0' }}>Já vêm com o padrão da edição. Preencha uma data só se esta empresa precisar de um prazo diferente; deixe vazio para seguir o padrão.</p></div>
          <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {([['prazo_logo', 'Logomarca vetorizada'], ['prazo_brandbook', 'Manual da marca (Brandbook)'], ['prazo_artes', 'Artes do estande']] as const).map(([k, l]) => (
              <div className="f" key={k}>
                <label htmlFor={k}>{l}</label>
                <input id={k} name={k} type="date" className="in-t" defaultValue={(p as Row)[k] ?? ''} disabled={!ok} />
                <small>{(p as Row)[k] ? `Individual. Padrão da edição: ${dt(ev[k])}` : `Seguindo o padrão da edição: ${ev[k] ? dt(ev[k]) : 'a definir'}`}</small>
              </div>
            ))}
          </div>
          {ok && <div className="row"><Submit className="btn sm">Salvar prazos</Submit><label className="chk"><input type="checkbox" name="avisar" />Avisar os contatos por e-mail</label></div>}
        </form>
      )}
      {tab === 'entregas' && (
        <section className="card">
          <div className="scroll">
            <table className="t">
              <thead><tr><th style={{ width: '34%' }}>Item</th><th>Prazo</th><th>Situação</th><th>Última versão</th><th style={{ width: 1 }}>Ações</th></tr></thead>
              <tbody>
                {ds.map((d) => {
                  const lv = d.versions?.sort((a: Row, b: Row) => b.n - a.n)[0]
                  return (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 500 }}>{itemNome(d.item, pecas ?? [])}</td>
                      <td className="sm">{dt(prazoDe(d.item, evDe(ev, p)))}{(p as Row)[PRAZO_COL(d.item)] && <span className="chip in" style={{ marginLeft: 6 }}>Individual</span>}</td>
                      <td><Chip t={d.item === 'brandbook' && d.tem_brandbook === null && d.status === 'pendente' ? ['Não informado', 'mu'] : ENTREGA[d.status]} /></td>
                      <td className="sm">{lv ? `v${lv.n} · ${dtHora(lv.created_at)}` : '—'}</td>
                      <td>
                        <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                          {lv && <Link className={`btn sm ${d.status === 'analise' ? 'pri' : ''}`} href={`/gestao/entregas/${d.id}`}>{d.status === 'analise' ? 'Analisar' : 'Ver'}</Link>}
                          {ok && (d.status !== 'na' || d.item === 'brandbook') && can(c.admin, 'entregas', 'aprovar') && (() => { const [acc, hint] = formatosDe(d.item); return <Uploader gestao compact pid={id} item={d.item} accept={acc} hint={hint} label={lv ? 'Enviar nova versão' : 'Enviar arquivo'} /> })()}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'mensagens' && (
        <section className="card" style={{ padding: 8 }}>
          {(threads ?? []).length ? (
            (threads ?? []).map((t: Row) => (
              <Link key={t.id} className="mitem" href={`/gestao/comunicacao?t=${t.id}`}>
                <span className="row" style={{ width: '100%', flexWrap: 'nowrap' }}><b style={{ flex: 1, fontWeight: t.lida_gestao ? 500 : 700 }}>{t.assunto}</b>{!t.lida_gestao && <span className="dot" />}<span className="sm soft">{dtHora(t.updated_at)}</span></span>
                <span className="sm soft">{t.categoria}</span>
                <Chip t={THREAD[t.status]} />
              </Link>
            ))
          ) : <Empty icon="mail" title="Nenhuma conversa" text="Use Comunicação para enviar uma mensagem a esta empresa." />}
        </section>
      )}

      {tab === 'historico' && (
        <section className="card">
          {(logs ?? []).length ? (
            <div className="scroll"><table className="t"><thead><tr><th>Quando</th><th>Quem</th><th>Ação</th></tr></thead>
              <tbody>{(logs ?? []).map((l: Row) => <tr key={l.id}><td className="sm" style={{ whiteSpace: 'nowrap' }}>{dtHora(l.at)}</td><td>{l.user_nome}</td><td>{l.acao}</td></tr>)}</tbody></table></div>
          ) : <p className="pad mut" style={{ margin: 0 }}>Nenhum registro ainda.</p>}
        </section>
      )}
    </>
  )
}

const PRAZO_COL = (item: string) => (item === 'logo' ? 'prazo_logo' : item === 'brandbook' ? 'prazo_brandbook' : 'prazo_artes')

function ActForm({ pid, cid, op, label, icon, confirm }: { pid: string; cid: string; op: string; label: string; icon?: string; confirm?: boolean }) {
  return (
    <form action={contactAction}>
      <input type="hidden" name="pid" value={pid} />
      <input type="hidden" name="contact_id" value={cid} />
      <input type="hidden" name="op" value={op} />
      {confirm ? <Confirm label={`Confirmar: ${label.toLowerCase()}`}>{label}</Confirm> : <Submit className="btn sm" pending="Enviando…">{icon && <Icon n={icon} s={14} />}{label}</Submit>}
    </form>
  )
}
