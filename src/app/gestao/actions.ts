'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { gestaoCtx } from '@/lib/ctx'
import { can, permsDe, MODULOS, ACOES } from '@/lib/perms'
import { audit } from '@/lib/audit'
import { ensureAuthUser } from '@/lib/access'
import { sbAdmin } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/email'
import { enviarWhatsapp, telefoneValido } from '@/lib/whatsapp'
import { avisarPatrocinador, emailBloqueado } from '@/lib/notify'
import { str, parseValor, maskCnpj, okUrl, erroUrl, dt } from '@/lib/format'
import { itemNome } from '@/lib/labels'

async function ctx(modulo: string, acao: string, back: string) {
  const c = await gestaoCtx()
  if (!can(c.admin, modulo, acao)) redirect(erroUrl(back, 'Seu perfil não tem permissão para esta ação'))
  return c
}
const me = (c: Awaited<ReturnType<typeof gestaoCtx>>) => ({ id: c.user.id, nome: c.admin.nome as string })
const fail = (back: string, e: unknown): never => redirect(erroUrl(back, e instanceof Error ? e.message : String((e as any)?.message ?? e)))

// ---------------------------------------------------------------- Eventos

export async function createEvent(fd: FormData) {
  const back = '/gestao/eventos/novo'
  const c = await ctx('eventos', 'criar', back)
  const nome = str(fd, 'nome'), edicao = str(fd, 'edicao')
  const slug = (str(fd, 'slug') || `${nome}-${edicao}`).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (!nome || !edicao || !str(fd, 'inicio') || !str(fd, 'fim')) redirect(erroUrl(back, 'Preencha nome, edição e datas'))
  const { data: ev, error } = await c.supabase
    .from('events')
    .insert({
      nome, edicao, slug, inicio: str(fd, 'inicio'), fim: str(fd, 'fim'), local: str(fd, 'local'), cidade: str(fd, 'cidade'),
      status: 'ativa', prazo_logo: str(fd, 'prazo_logo') || null, prazo_brandbook: str(fd, 'prazo_brandbook') || null, prazo_artes: str(fd, 'prazo_artes') || null,
    })
    .select()
    .single()
  if (error) fail(back, /duplicate/.test(error.message) ? 'Já existe uma edição com este endereço (slug)' : error)
  const copiar = str(fd, 'copiar_de')
  if (copiar) {
    const { data: qs } = await c.supabase.from('quotas').select('*, pieces:quota_pieces(*)').eq('event_id', copiar)
    for (const q of qs ?? []) {
      const { data: nq } = await c.supabase
        .from('quotas')
        .insert({ event_id: ev.id, nome: q.nome, ordem: q.ordem, valor_referencia: q.valor_referencia, ingressos: q.ingressos, staff_incluido: q.staff_incluido, kva: q.kva, area: q.area, kit_vip: q.kit_vip, leads: q.leads })
        .select()
        .single()
      if (nq && q.pieces?.length)
        await c.supabase.from('quota_pieces').insert(q.pieces.map((p: any) => ({ quota_id: nq.id, chave: p.chave, nome: p.nome, espaco_util: p.espaco_util, com_sangria: p.com_sangria, ordem: p.ordem })))
    }
  }
  await audit(me(c), 'Criou a edição' + (copiar ? ' copiando as cotas de outra edição' : ''), `${nome} ${edicao}`, ev.id)
  redirect(okUrl(`/gestao/eventos/${ev.id}`, 'Edição criada'))
}

export async function updateEvent(fd: FormData) {
  const id = str(fd, 'id')
  const back = `/gestao/eventos/${id}`
  const c = await ctx('eventos', 'editar', back)
  const { error } = await c.supabase
    .from('events')
    .update({ nome: str(fd, 'nome'), edicao: str(fd, 'edicao'), slug: str(fd, 'slug'), inicio: str(fd, 'inicio'), fim: str(fd, 'fim'), local: str(fd, 'local'), cidade: str(fd, 'cidade') })
    .eq('id', id)
  if (error) fail(back, error)
  await audit(me(c), 'Editou os dados da edição', str(fd, 'nome') + ' ' + str(fd, 'edicao'), id)
  redirect(okUrl(back, 'Dados salvos'))
}

export async function setEventStatus(fd: FormData) {
  const id = str(fd, 'id'), status = str(fd, 'status')
  const back = `/gestao/eventos/${id}?tab=status`
  const c = await ctx('eventos', 'editar', back)
  const { error } = await c.supabase.from('events').update({ status }).eq('id', id)
  if (error) fail(back, error)
  await audit(me(c), 'Alterou o status da edição para ' + status, id, id)
  redirect(okUrl(back, 'Status atualizado'))
}

/** Prazos de logomarca, brandbook e artes, com aviso opcional aos patrocinadores */
export async function setPrazos(fd: FormData) {
  const id = str(fd, 'id')
  const back = str(fd, 'back') || `/gestao/eventos/${id}?tab=prazos`
  const c = await ctx('eventos', 'editar', back)
  const { data: old } = await c.supabase.from('events').select('*').eq('id', id).single()
  const novo = { prazo_logo: str(fd, 'prazo_logo') || null, prazo_brandbook: str(fd, 'prazo_brandbook') || null, prazo_artes: str(fd, 'prazo_artes') || null }
  const { error } = await c.supabase.from('events').update(novo).eq('id', id)
  if (error) fail(back, error)
  const mudou = (Object.keys(novo) as (keyof typeof novo)[]).filter((k) => (old?.[k] ?? null) !== novo[k])
  let avisados = 0
  if (mudou.length && fd.get('avisar') === 'on') {
    const { data: ps } = await c.supabase.from('participations').select('id').eq('event_id', id).in('acesso', ['ativo', 'aguardando'])
    const linhas = [
      `A organização do ${old.nome} ${old.edicao} atualizou os prazos de entrega:`,
      `Logomarca: ${dt(novo.prazo_logo)} · Brandbook: ${dt(novo.prazo_brandbook)} · Artes do estande: ${dt(novo.prazo_artes)}.`,
    ]
    for (const p of ps ?? []) await avisarPatrocinador(p.id, `Prazos atualizados · ${old.nome} ${old.edicao}`, linhas, '/portal')
    avisados = ps?.length ?? 0
  }
  await audit(me(c), 'Alterou os prazos de entrega', `${old?.nome} ${old?.edicao}`, id)
  redirect(okUrl(back, mudou.length ? `Prazos salvos${avisados ? `. ${avisados} patrocinador(es) avisado(s) por e-mail` : ''}` : 'Nada mudou'))
}

export async function setPrazosPatrocinador(fd: FormData) {
  const pid = str(fd, 'pid')
  const back = `/gestao/patrocinadores/${pid}?tab=entregas`
  const c = await ctx('patrocinadores', 'editar', back)
  const novo = { prazo_logo: str(fd, 'prazo_logo') || null, prazo_brandbook: str(fd, 'prazo_brandbook') || null, prazo_artes: str(fd, 'prazo_artes') || null }
  const { data: old } = await c.supabase.from('participations').select('*, company:companies(nome_fantasia), event:events(*)').eq('id', pid).single()
  const { error } = await c.supabase.from('participations').update(novo).eq('id', pid)
  if (error) fail(back, /prazo_/.test(error.message) ? 'O banco ainda não tem as colunas de prazo individual. Rode supabase/04_prazos_por_patrocinador.sql no Supabase.' : error)
  const mudou = (Object.keys(novo) as (keyof typeof novo)[]).some((k) => (old?.[k] ?? null) !== novo[k])
  if (mudou && fd.get('avisar') === 'on') {
    const e = old.event
    const v = (k: keyof typeof novo) => dt(novo[k] ?? e[k])
    await avisarPatrocinador(pid, `Prazos atualizados · ${e.nome} ${e.edicao}`, [
      `A organização atualizou os prazos de entrega da ${old.company.nome_fantasia}:`,
      `Logomarca: ${v('prazo_logo')} · Brandbook: ${v('prazo_brandbook')} · Artes do estande: ${v('prazo_artes')}.`,
    ], '/portal')
  }
  await audit(me(c), 'Alterou os prazos do patrocinador', old.company.nome_fantasia, old.event_id)
  redirect(okUrl(back, mudou ? 'Prazos salvos' : 'Nada mudou'))
}

export async function saveQuota(fd: FormData) {
  const eventId = str(fd, 'event_id'), id = str(fd, 'id')
  const back = `/gestao/eventos/${eventId}?tab=cotas`
  const c = await ctx('eventos', 'editar', back)
  const row = {
    nome: str(fd, 'nome').toUpperCase(),
    valor_referencia: parseValor(fd.get('valor_referencia')),
    ingressos: Number(fd.get('ingressos') || 0),
    staff_incluido: Number(fd.get('staff_incluido') || 0),
    kva: Number(fd.get('kva') || 0),
    area: str(fd, 'area'),
    kit_vip: fd.get('kit_vip') === 'on',
    leads: fd.get('leads') === 'on',
  }
  if (!row.nome) redirect(erroUrl(back, 'Informe o nome da cota'))
  const { error } = id
    ? await c.supabase.from('quotas').update(row).eq('id', id)
    : await c.supabase.from('quotas').insert({ ...row, event_id: eventId, ordem: 99 })
  if (error) fail(back, /duplicate/.test(error.message) ? 'Já existe uma cota com este nome' : error)
  await audit(me(c), (id ? 'Editou' : 'Criou') + ' a cota ' + row.nome, eventId, eventId)
  redirect(okUrl(back, 'Cota salva'))
}

export async function savePiece(fd: FormData) {
  const eventId = str(fd, 'event_id')
  const back = `/gestao/eventos/${eventId}?tab=cotas`
  const c = await ctx('eventos', 'editar', back)
  const quota_id = str(fd, 'quota_id')
  const nome = str(fd, 'nome')
  const chave = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)
  if (!nome) redirect(erroUrl(back, 'Informe o nome da peça'))
  const { error } = await c.supabase.from('quota_pieces').insert({ quota_id, chave, nome, espaco_util: str(fd, 'espaco_util'), com_sangria: str(fd, 'com_sangria'), ordem: 9 })
  if (error) fail(back, /duplicate/.test(error.message) ? 'Já existe uma peça com este nome nesta cota' : error)
  // Cria a entrega da nova peça nas participações da cota
  const adm = sbAdmin()
  const { data: ps } = await adm.from('participations').select('id').eq('quota_id', quota_id)
  for (const p of ps ?? []) await adm.from('participations').update({ quota_id }).eq('id', p.id)
  await audit(me(c), 'Adicionou a peça ' + nome, quota_id, eventId)
  redirect(okUrl(back, 'Peça adicionada'))
}

// ---------------------------------------------------------------- Patrocinadores

async function linkContactAccess(
  c: Awaited<ReturnType<typeof gestaoCtx>>,
  contactId: string,
  pid: string,
  email: string,
  nome: string,
  modo: string,
  senha: string,
) {
  if (modo === 'depois') {
    await c.supabase.from('contact_access').upsert({ contact_id: contactId, participation_id: pid, convite: 'pendente', ativo: true })
    return 'Contato cadastrado, sem acesso por enquanto'
  }
  // Comunicação por e-mail desativada: só a senha provisória (que não envia e-mail) é permitida
  if (modo !== 'senha' && (await emailBloqueado(pid))) {
    await c.supabase.from('contact_access').upsert({ contact_id: contactId, participation_id: pid, convite: 'pendente', ativo: true })
    return 'Contato cadastrado. Nenhum e-mail foi enviado: a comunicação por e-mail deste patrocinador está desativada'
  }
  const r = await ensureAuthUser(email, nome, modo === 'senha' ? 'senha' : 'convite', senha)
  await sbAdmin().from('contacts').update({ user_id: r.userId }).eq('id', contactId)
  await c.supabase
    .from('contact_access')
    .upsert({ contact_id: contactId, participation_id: pid, convite: r.estado, enviado_em: new Date().toISOString(), ativo: true })
  return r.estado === 'senha_provisoria' ? 'Acesso criado com senha provisória' : 'Convite enviado por e-mail'
}

const EXTRAS = ['obs_pagamento', 'primeiro_pagamento', 'parcelas', 'contrato_social_url', 'procuracao_url']
/** Colunas opcionais da planilha: só entram no insert/update quando preenchidas */
function extrasDe(fd: FormData) {
  const o: Record<string, string | number> = {}
  for (const k of EXTRAS) {
    const v = str(fd, k)
    if (!v) continue
    o[k] = k === 'parcelas' ? Math.max(1, parseInt(v, 10) || 1) : v
  }
  return o
}

export async function createSponsor(fd: FormData) {
  // Em caso de erro, volta ao formulário com o que foi digitado (menos a senha)
  const CAMPOS = ['cnpj', 'razao_social', 'nome_fantasia', 'endereco', 'quota_id', 'valor', 'nome', 'email', 'cargo', 'telefone', 'modo', ...EXTRAS]
  const q = new URLSearchParams()
  CAMPOS.forEach((k) => { const v = str(fd, k); if (v) q.set(k, v) })
  const back = '/gestao/patrocinadores/novo?' + q.toString()
  const c = await ctx('patrocinadores', 'criar', back)
  if (!c.event) redirect(erroUrl(back, 'Cadastre uma edição primeiro'))
  const cnpj = maskCnpj(str(fd, 'cnpj'))
  const email = str(fd, 'email').toLowerCase()
  if (cnpj.replace(/\D/g, '').length !== 14) redirect(erroUrl(back, 'Informe os 14 dígitos do CNPJ'))
  if (!str(fd, 'quota_id')) redirect(erroUrl(back, 'Escolha a cota'))
  if (!str(fd, 'nome') || !/^\S+@\S+\.\S+$/.test(email)) redirect(erroUrl(back, 'Informe nome e e-mail válidos do contato'))
  if (!telefoneValido(str(fd, 'telefone'))) redirect(erroUrl(back, 'Informe o telefone do contato com DDD (necessário para o WhatsApp)'))

  // Empresa: reaproveita pelo CNPJ
  let { data: company } = await c.supabase.from('companies').select('*').eq('cnpj', cnpj).maybeSingle()
  if (!company) {
    if (!str(fd, 'razao_social') || !str(fd, 'nome_fantasia')) redirect(erroUrl(back, 'Informe razão social e nome fantasia'))
    const r = await c.supabase.from('companies').insert({ cnpj, razao_social: str(fd, 'razao_social'), nome_fantasia: str(fd, 'nome_fantasia'), endereco: str(fd, 'endereco') }).select().single()
    if (r.error) fail(back, r.error)
    company = r.data
  }
  const { data: part, error: pe } = await c.supabase
    .from('participations')
    .insert({ event_id: c.event.id, company_id: company.id, quota_id: str(fd, 'quota_id'), valor: parseValor(fd.get('valor')), ...extrasDe(fd) })
    .select()
    .single()
  if (pe) {
    if (/duplicate/.test(pe.message)) {
      const { data: ja } = await c.supabase.from('participations').select('id').eq('event_id', c.event.id).eq('company_id', company.id).maybeSingle()
      if (ja) redirect(erroUrl(`/gestao/patrocinadores/${ja.id}?tab=contatos`, 'Esta empresa já participa desta edição. Você foi levado ao cadastro dela: use "Editar" no contato para corrigir os dados ou reenviar o convite.'))
    }
    fail(back, pe)
  }

  // Contato
  let { data: contact } = await c.supabase.from('contacts').select('*').eq('email', email).maybeSingle()
  if (contact && contact.company_id !== company.id) {
    redirect(erroUrl(`/gestao/patrocinadores/${part.id}?tab=contatos`, 'Patrocinador cadastrado, mas o e-mail do contato já pertence a outra empresa. Adicione outro contato.'))
  }
  if (!contact) {
    const r = await c.supabase.from('contacts').insert({ company_id: company.id, nome: str(fd, 'nome'), email, cargo: str(fd, 'cargo'), telefone: str(fd, 'telefone') }).select().single()
    if (r.error) fail(back, r.error)
    contact = r.data
  }
  let msg = 'Patrocinador cadastrado'
  try {
    msg += '. ' + (await linkContactAccess(c, contact.id, part.id, email, contact.nome, str(fd, 'modo'), String(fd.get('senha') ?? '')))
  } catch (e) {
    await audit(me(c), 'Cadastrou patrocinador', company.nome_fantasia, c.event.id)
    redirect(erroUrl(`/gestao/patrocinadores/${part.id}?tab=contatos`, 'Patrocinador cadastrado, mas o acesso falhou: ' + (e as Error).message))
  }
  await audit(me(c), 'Cadastrou patrocinador', company.nome_fantasia, c.event.id)
  redirect(okUrl(`/gestao/patrocinadores/${part.id}?tab=contatos`, msg))
}

export async function updateCompany(fd: FormData) {
  const pid = str(fd, 'pid')
  const back = `/gestao/patrocinadores/${pid}`
  const c = await ctx('patrocinadores', 'editar', back)
  const { error } = await c.supabase
    .from('companies')
    .update({ razao_social: str(fd, 'razao_social'), nome_fantasia: str(fd, 'nome_fantasia'), endereco: str(fd, 'endereco') })
    .eq('id', str(fd, 'company_id'))
  if (error) fail(back, error)
  await audit(me(c), 'Editou os dados da empresa', str(fd, 'nome_fantasia'), c.event?.id ?? null)
  redirect(okUrl(back, 'Dados da empresa salvos'))
}

export async function updateParticipation(fd: FormData) {
  const pid = str(fd, 'pid')
  const back = `/gestao/patrocinadores/${pid}`
  const c = await ctx('patrocinadores', 'editar', back)
  const { error } = await c.supabase.from('participations').update({
    quota_id: str(fd, 'quota_id'), valor: parseValor(fd.get('valor')),
    obs_pagamento: str(fd, 'obs_pagamento'), primeiro_pagamento: str(fd, 'primeiro_pagamento') || null, parcelas: parseInt(str(fd, 'parcelas'), 10) || null,
    contrato_social_url: str(fd, 'contrato_social_url'), procuracao_url: str(fd, 'procuracao_url'),
  }).eq('id', pid)
  if (error) fail(back, error)
  await audit(me(c), 'Editou a participação (cota e valor)', pid, c.event?.id ?? null)
  redirect(okUrl(back, 'Participação salva'))
}

export async function setAcesso(fd: FormData) {
  const pid = str(fd, 'pid'), acesso = str(fd, 'acesso')
  const v = str(fd, 'voltar')
  const back = v.startsWith('/gestao/patrocinadores') ? v : `/gestao/patrocinadores/${pid}`
  const c = await ctx('patrocinadores', 'editar', back)
  const { data: p, error } = await c.supabase.from('participations').update({ acesso }).eq('id', pid).select('*, company:companies(nome_fantasia)').single()
  if (error) fail(back, error)
  const txt = { ativo: 'Reativou o acesso', suspenso: 'Suspendeu o acesso', encerrado: 'Encerrou a participação' }[acesso] ?? 'Alterou o acesso'
  await audit(me(c), txt, p.company.nome_fantasia, p.event_id)
  redirect(okUrl(back, txt))
}

/** Envia uma mensagem de WhatsApp (API não oficial) a um contato do patrocinador. Exige telefone cadastrado. */
export async function enviarWhatsappContato(fd: FormData) {
  const pid = str(fd, 'pid'), cid = str(fd, 'contact_id'), texto = str(fd, 'texto')
  const back = `/gestao/patrocinadores/${pid}?tab=contatos&wa=${cid}`
  const c = await ctx('patrocinadores', 'editar', back)
  if (!texto) redirect(erroUrl(back, 'Escreva a mensagem'))
  if (texto.length > 1500) redirect(erroUrl(back, 'Mensagem longa demais (máximo 1500 caracteres)'))
  const { data: k } = await c.supabase.from('contacts').select('nome, telefone').eq('id', cid).single()
  const { data: p } = await c.supabase.from('participations').select('event_id').eq('id', pid).single()
  if (!k || !telefoneValido(k.telefone)) redirect(erroUrl(`/gestao/patrocinadores/${pid}?tab=contatos&edit=${cid}`, 'Cadastre o telefone do contato (com DDD) para enviar WhatsApp'))
  try {
    await enviarWhatsapp(k!.telefone, texto)
  } catch (e) {
    fail(back, e)
  }
  await audit(me(c), 'Enviou WhatsApp', `${k!.nome}: ${texto.slice(0, 120)}`, p?.event_id ?? null)
  redirect(okUrl(`/gestao/patrocinadores/${pid}?tab=contatos`, 'Mensagem enviada por WhatsApp para ' + k!.nome))
}

/** Prévia do e-mail de convite enviada só para o e-mail de quem está logado na Gestão. Não usa link real nem dá acesso a ninguém. */
export async function enviarEmailTeste(fd: FormData) {
  const pid = str(fd, 'pid'), cid = str(fd, 'contact_id')
  const back = `/gestao/patrocinadores/${pid}?tab=contatos`
  const c = await ctx('patrocinadores', 'editar', back)
  const { data: k } = await c.supabase.from('contacts').select('nome, email').eq('id', cid).single()
  if (!k) redirect(erroUrl(back, 'Contato não encontrado'))
  const meu = (c.admin as any).email as string
  await sendEmail([meu], `[TESTE] Defina sua senha de acesso ao CAEX`, [
    `Olá, ${k!.nome}.`,
    'Use o botão abaixo para criar ou redefinir a sua senha de acesso ao CAEX.',
    `Prévia enviada só para você (${meu}). O destinatário real seria ${k!.email}. O botão abaixo leva à tela de login e não dá acesso a nada.`,
  ], { label: 'Definir minha senha', path: '/login' })
  redirect(okUrl(back, 'E-mail de teste enviado para ' + meu))
}

/** Liga/desliga toda comunicação por e-mail de um patrocinador (convites, avisos a ele e avisos à Gestão sobre ele) */
export async function setEmailComunicacao(fd: FormData) {
  const pid = str(fd, 'pid'), desativar = str(fd, 'desativar') === '1'
  const back = `/gestao/patrocinadores/${pid}?tab=contatos`
  const c = await ctx('patrocinadores', 'editar', back)
  const { data: p, error } = await c.supabase.from('participations').update({ email_desativado: desativar }).eq('id', pid).select('event_id, company:companies(nome_fantasia)').single()
  if (error) fail(back, /email_desativado/.test(error.message) ? 'Rode antes o script supabase/07_colunas_planilha_e_flag_email.sql no Supabase' : error)
  await audit(me(c), desativar ? 'Desativou a comunicação por e-mail' : 'Ativou a comunicação por e-mail', (p as any).company.nome_fantasia, p!.event_id)
  redirect(okUrl(back, desativar ? 'Comunicação por e-mail desativada' : 'Comunicação por e-mail ativada'))
}

export async function addContact(fd: FormData) {
  const pid = str(fd, 'pid')
  const back = `/gestao/patrocinadores/${pid}?tab=contatos`
  const c = await ctx('patrocinadores', 'editar', back)
  const email = str(fd, 'email').toLowerCase()
  if (!str(fd, 'nome') || !/^\S+@\S+\.\S+$/.test(email)) redirect(erroUrl(back, 'Informe nome e e-mail válidos'))
  if (!telefoneValido(str(fd, 'telefone'))) redirect(erroUrl(back, 'Informe o telefone do contato com DDD (necessário para o WhatsApp)'))
  const { data: p } = await c.supabase.from('participations').select('*').eq('id', pid).single()
  let { data: contact } = await c.supabase.from('contacts').select('*').eq('email', email).maybeSingle()
  if (contact && contact.company_id !== p.company_id) redirect(erroUrl(back, 'Este e-mail já pertence a um contato de outra empresa'))
  if (!contact) {
    const r = await c.supabase.from('contacts').insert({ company_id: p.company_id, nome: str(fd, 'nome'), email, cargo: str(fd, 'cargo'), telefone: str(fd, 'telefone') }).select().single()
    if (r.error) fail(back, r.error)
    contact = r.data
  }
  let msg = ''
  try {
    msg = await linkContactAccess(c, contact.id, pid, email, contact.nome, str(fd, 'modo'), String(fd.get('senha') ?? ''))
  } catch (e) {
    fail(back, e)
  }
  await audit(me(c), 'Adicionou contato', `${contact.nome} (${email})`, p.event_id)
  redirect(okUrl(back, msg))
}

export async function updateContact(fd: FormData) {
  const pid = str(fd, 'pid'), cid = str(fd, 'contact_id')
  const back = `/gestao/patrocinadores/${pid}?tab=contatos&edit=${cid}`
  const c = await ctx('patrocinadores', 'editar', back)
  const nome = str(fd, 'nome'), email = str(fd, 'email').toLowerCase(), cargo = str(fd, 'cargo')
  if (!nome || !/^\S+@\S+\.\S+$/.test(email)) redirect(erroUrl(back, 'Informe nome e e-mail válidos'))
  if (!telefoneValido(str(fd, 'telefone'))) redirect(erroUrl(back, 'Informe o telefone do contato com DDD (necessário para o WhatsApp)'))
  const { data: k } = await c.supabase.from('contacts').select('*').eq('id', cid).single()
  if (!k) redirect(erroUrl(`/gestao/patrocinadores/${pid}?tab=contatos`, 'Contato não encontrado'))
  if (email !== k.email.toLowerCase()) {
    const { data: dup } = await sbAdmin().from('contacts').select('id').ilike('email', email).neq('id', cid).limit(1)
    if (dup?.length) redirect(erroUrl(back, 'Este e-mail já pertence a outro contato'))
    if (k.user_id) {
      const { error } = await sbAdmin().auth.admin.updateUserById(k.user_id, { email, email_confirm: true })
      if (error) fail(back, error)
    }
  }
  const { error } = await c.supabase.from('contacts').update({ nome, email, cargo, telefone: str(fd, 'telefone') }).eq('id', cid)
  if (error) fail(back, error)
  const { data: p } = await c.supabase.from('participations').select('event_id').eq('id', pid).single()
  await audit(me(c), 'Editou contato', `${nome} (${email})`, p?.event_id ?? null)
  redirect(okUrl(`/gestao/patrocinadores/${pid}?tab=contatos`, 'Contato atualizado' + (email !== k.email.toLowerCase() ? '. Use "Reenviar convite" para mandar o link ao novo e-mail' : '')))
}

/** Ações sobre o acesso de um contato: reenviar, senha, invalidar, revogar, restaurar */
export async function contactAction(fd: FormData) {
  const pid = str(fd, 'pid'), cid = str(fd, 'contact_id'), op = str(fd, 'op')
  const back = `/gestao/patrocinadores/${pid}?tab=contatos`
  const c = await ctx('patrocinadores', 'editar', back)
  const { data: k } = await c.supabase.from('contacts').select('*').eq('id', cid).single()
  const { data: p } = await c.supabase.from('participations').select('event_id').eq('id', pid).single()
  let msg = ''
  try {
    if (op === 'reenviar' || op === 'senha') {
      msg = await linkContactAccess(c, cid, pid, k.email, k.nome, op === 'senha' ? 'senha' : 'convite', String(fd.get('senha') ?? ''))
    } else if (op === 'redefinir') {
      // Contato que já ativou a conta: envia só um link para definir nova senha, sem mexer no estado do convite
      if (await emailBloqueado(pid)) redirect(erroUrl(back, 'A comunicação por e-mail deste patrocinador está desativada. Ative-a na aba Contatos para enviar o link.'))
      await ensureAuthUser(k.email, k.nome, 'convite')
      msg = 'Link para definir nova senha enviado'
    } else if (op === 'remover') {
      await c.supabase.from('contact_access').delete().eq('contact_id', cid).eq('participation_id', pid)
      msg = 'Contato removido da participação'
    } else if (op === 'invalidar') {
      await c.supabase.from('contact_access').update({ convite: 'invalidado' }).eq('contact_id', cid).eq('participation_id', pid)
      msg = 'Convite invalidado'
    } else if (op === 'revogar') {
      await c.supabase.from('contact_access').update({ ativo: false }).eq('contact_id', cid).eq('participation_id', pid)
      msg = 'Acesso revogado'
    } else if (op === 'restaurar') {
      await c.supabase.from('contact_access').update({ ativo: true, convite: k.user_id ? 'ativado' : 'pendente' }).eq('contact_id', cid).eq('participation_id', pid)
      msg = 'Acesso restaurado'
    }
  } catch (e) {
    fail(back, e)
  }
  await audit(me(c), msg, `${k.nome} (${k.email})`, p?.event_id ?? null)
  redirect(okUrl(back, msg))
}

// ---------------------------------------------------------------- Entregas

export async function reviewDelivery(fd: FormData) {
  const id = str(fd, 'delivery_id')
  const aprovar = str(fd, 'decisao') === 'aprovar'
  const back = `/gestao/entregas/${id}`
  const c = await ctx('entregas', 'aprovar', back)
  const { data: pid, error } = await c.supabase.rpc('review_delivery', { p_delivery: id, p_aprovar: aprovar, p_feedback: str(fd, 'feedback') })
  if (error) fail(back, error)
  const { data: d } = await c.supabase.from('deliveries').select('item, participation:participations(quota_id)').eq('id', id).single()
  const { data: pecas } = await c.supabase.from('quota_pieces').select('*').eq('quota_id', (d as any)?.participation?.quota_id ?? '')
  const nome = itemNome(d?.item ?? '', pecas ?? [])
  await avisarPatrocinador(
    pid as string,
    aprovar ? `Aprovado: ${nome}` : `Correção pedida: ${nome}`,
    aprovar ? [`A organização aprovou: ${nome}.`] : [`A organização pediu uma correção em: ${nome}.`, `Motivo: ${str(fd, 'feedback')}`],
    d?.item === 'logo' || d?.item === 'brandbook' ? '/portal/identidade' : '/portal/materiais',
  )
  revalidatePath('/gestao', 'layout')
  redirect(okUrl(str(fd, 'next') || '/gestao/entregas', aprovar ? 'Entrega aprovada. O patrocinador foi avisado.' : 'Correção pedida. O patrocinador foi avisado.'))
}

// ---------------------------------------------------------------- Comunicação

export async function sendMessageGestao(fd: FormData) {
  const thread = str(fd, 'thread_id') || null
  const pid = str(fd, 'participation_id') || null
  const back = thread ? `/gestao/comunicacao?t=${thread}` : '/gestao/comunicacao?novo=1'
  const c = await ctx('comunicacao', 'criar', back)
  const { data: tid, error } = await c.supabase.rpc('send_message', {
    p_thread: thread, p_participation: pid, p_lado: 'gestao', p_assunto: str(fd, 'assunto'), p_categoria: str(fd, 'categoria'), p_texto: str(fd, 'texto'),
  })
  if (error) fail(back, error)
  const { data: t } = await c.supabase.from('threads').select('participation_id, assunto').eq('id', tid).single()
  await avisarPatrocinador(t!.participation_id, `Nova mensagem da organização: ${t!.assunto}`, [`A organização enviou uma mensagem sobre "${t!.assunto}".`, 'Abra o CAEX para ler e responder.'], '/portal/mensagens?t=' + tid)
  redirect(okUrl(`/gestao/comunicacao?t=${tid}`, 'Mensagem enviada. O patrocinador foi avisado por e-mail.'))
}

export async function setThreadStatus(fd: FormData) {
  const t = str(fd, 'thread_id')
  const back = `/gestao/comunicacao?t=${t}`
  const c = await ctx('comunicacao', 'criar', back)
  const { error } = await c.supabase.rpc('set_thread_status', { p_thread: t, p_status: str(fd, 'status') })
  if (error) fail(back, error)
  redirect(okUrl(back, str(fd, 'status') === 'resolvida' ? 'Conversa resolvida' : 'Conversa reaberta'))
}

// ---------------------------------------------------------------- Usuários da Gestão

function permsFromForm(fd: FormData, perfil: string) {
  if (fd.get('custom') !== 'on') return permsDe(perfil)
  const o: Record<string, string[]> = {}
  MODULOS.forEach(([m]) => (o[m] = ACOES.map(([a]) => a).filter((a) => fd.get(`p_${m}_${a}`) === 'on')))
  return o
}

export async function createAdmin(fd: FormData) {
  const back = '/gestao/usuarios?novo=1'
  const c = await ctx('usuarios', 'admin', back)
  const email = str(fd, 'email').toLowerCase(), nome = str(fd, 'nome'), perfil = str(fd, 'perfil')
  if (!nome || !/^\S+@\S+\.\S+$/.test(email)) redirect(erroUrl(back, 'Informe nome e e-mail válidos'))
  const eventos = fd.getAll('eventos').map(String)
  if (perfil !== 'admin_geral' && !eventos.length) redirect(erroUrl(back, 'Escolha pelo menos uma edição'))
  let userId = ''
  let estado = ''
  try {
    const r = await ensureAuthUser(email, nome, str(fd, 'modo') === 'senha' ? 'senha' : 'convite', String(fd.get('senha') ?? ''))
    userId = r.userId
    estado = r.estado
  } catch (e) {
    fail(back, e)
  }
  const a = sbAdmin()
  const { error } = await a.from('admin_users').upsert({ user_id: userId, nome, email, perfil, permissions: permsDe(perfil), todos_eventos: perfil === 'admin_geral', ativo: true })
  if (error) fail(back, error)
  await a.from('admin_user_events').delete().eq('user_id', userId)
  if (perfil !== 'admin_geral' && eventos.length) await a.from('admin_user_events').insert(eventos.map((event_id) => ({ user_id: userId, event_id })))
  await audit(me(c), 'Criou usuário da Gestão (' + perfil + ')', `${nome} (${email})`, null)
  redirect(okUrl('/gestao/usuarios', estado === 'senha_provisoria' ? 'Usuário criado com senha provisória' : 'Convite enviado para ' + email))
}

export async function updateAdmin(fd: FormData) {
  const uid = str(fd, 'user_id')
  const back = `/gestao/usuarios?edit=${uid}`
  const c = await ctx('usuarios', 'admin', back)
  const perfil = str(fd, 'perfil')
  const eventos = fd.getAll('eventos').map(String)
  if (uid === c.user.id && (perfil !== c.admin.perfil || fd.get('ativo') !== 'on')) redirect(erroUrl(back, 'Você não pode mudar o próprio perfil nem se desativar'))
  const a = sbAdmin()
  const { error } = await a
    .from('admin_users')
    .update({ nome: str(fd, 'nome'), perfil, permissions: permsFromForm(fd, perfil), todos_eventos: perfil === 'admin_geral', ativo: fd.get('ativo') === 'on' })
    .eq('user_id', uid)
  if (error) fail(back, error)
  await a.from('admin_user_events').delete().eq('user_id', uid)
  if (perfil !== 'admin_geral' && eventos.length) await a.from('admin_user_events').insert(eventos.map((event_id) => ({ user_id: uid, event_id })))
  await audit(me(c), 'Alterou usuário da Gestão', str(fd, 'nome'), null)
  redirect(okUrl('/gestao/usuarios', 'Usuário atualizado'))
}

export async function resetAdminAccess(fd: FormData) {
  const uid = str(fd, 'user_id')
  const back = `/gestao/usuarios?edit=${uid}`
  const c = await ctx('usuarios', 'admin', back)
  const { data: u } = await sbAdmin().from('admin_users').select('*').eq('user_id', uid).single()
  try {
    await ensureAuthUser(u.email, u.nome, str(fd, 'modo') === 'senha' ? 'senha' : 'convite', String(fd.get('senha') ?? ''))
  } catch (e) {
    fail(back, e)
  }
  await audit(me(c), str(fd, 'modo') === 'senha' ? 'Definiu senha provisória' : 'Reenviou convite', u.email, null)
  redirect(okUrl(back, str(fd, 'modo') === 'senha' ? 'Senha provisória definida' : 'Link de acesso enviado'))
}

export async function deleteAdmin(fd: FormData) {
  const uid = str(fd, 'user_id')
  const back = `/gestao/usuarios?edit=${uid}`
  const c = await ctx('usuarios', 'admin', back)
  if (uid === c.user.id) redirect(erroUrl(back, 'Você não pode excluir o próprio usuário'))
  const a = sbAdmin()
  const { data: u } = await a.from('admin_users').select('nome, email').eq('user_id', uid).single()
  if (!u) redirect(erroUrl('/gestao/usuarios', 'Usuário não encontrado'))
  // Se a pessoa também é contato de patrocinador, mantém a conta de login e remove só o acesso à Gestão
  const { data: contato } = await a.from('contacts').select('id').eq('user_id', uid).limit(1)
  if (contato?.length) {
    const { error } = await a.from('admin_users').delete().eq('user_id', uid)
    if (error) fail(back, error)
  } else {
    const { error } = await a.auth.admin.deleteUser(uid)
    if (error) fail(back, error)
    await a.from('admin_users').delete().eq('user_id', uid)
  }
  await audit(me(c), 'Excluiu usuário da Gestão', `${u.nome} (${u.email})`, null)
  redirect(okUrl('/gestao/usuarios', 'Usuário excluído'))
}

// ---------------------------------------------------------------- Envio pela Gestão e documentos importantes

/** Chamada pelo envio de arquivo da Gestão, depois que o arquivo chegou ao Storage (o item já fica aprovado) */
export async function registerVersionGestao(pid: string, item: string, path: string, name: string, size: number) {
  const c = await gestaoCtx()
  if (!can(c.admin, 'entregas', 'aprovar')) return { error: 'Seu perfil não tem permissão para enviar arquivos pelo patrocinador.' }
  const { error } = await c.supabase.rpc('admin_register_version', { p_participation: pid, p_item: item, p_path: path, p_name: name, p_size: size })
  if (error) return { error: /admin_register_version/.test(error.message) ? 'Rode supabase/05_documentos_e_envio_gestao.sql no Supabase.' : error.message }
  revalidatePath('/gestao', 'layout')
  return { ok: true }
}

/** Chamada pelo formulário de documentos, depois que o arquivo chegou ao Storage */
export async function registerDocumento(eventId: string, nome: string, quotaId: string | null, path: string, fileName: string, size: number, avisar: boolean) {
  const c = await gestaoCtx()
  if (!can(c.admin, 'eventos', 'editar')) return { error: 'Seu perfil não tem permissão para publicar documentos.' }
  if (!path.startsWith(eventId + '/')) return { error: 'Caminho de arquivo inválido.' }
  const { error } = await c.supabase.from('documents').insert({ event_id: eventId, quota_id: quotaId, nome, file_path: path, file_name: fileName, size_bytes: size, created_by: c.user.id, created_by_nome: c.admin.nome })
  if (error) return { error: /documents/.test(error.message) ? 'Rode supabase/05_documentos_e_envio_gestao.sql no Supabase.' : error.message }
  await audit(me(c), 'Publicou documento importante', nome, eventId)
  if (avisar) {
    let q = sbAdmin().from('participations').select('id').eq('event_id', eventId).in('acesso', ['ativo', 'aguardando'])
    if (quotaId) q = q.eq('quota_id', quotaId)
    const { data: ps } = await q
    for (const p of ps ?? []) await avisarPatrocinador(p.id, 'Novo documento importante: ' + nome, [`A organização publicou um novo documento: ${nome}.`, 'Você encontra em Documentos importantes, no portal.'], '/portal/documentos')
  }
  revalidatePath('/gestao/documentos')
  revalidatePath('/portal', 'layout')
  return { ok: true }
}

export async function deleteDocumento(fd: FormData) {
  const back = '/gestao/documentos'
  const c = await ctx('eventos', 'editar', back)
  const id = str(fd, 'id')
  const { data: d } = await c.supabase.from('documents').select('*').eq('id', id).maybeSingle()
  if (!d) redirect(erroUrl(back, 'Documento não encontrado'))
  const { error } = await c.supabase.from('documents').delete().eq('id', id)
  if (error) fail(back, error)
  await sbAdmin().storage.from('documentos').remove([d.file_path])
  await audit(me(c), 'Excluiu documento importante', d.nome, d.event_id)
  revalidatePath('/portal', 'layout')
  redirect(okUrl(back, 'Documento excluído'))
}
