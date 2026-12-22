-- =====================================================================
-- CAEX · Smart Summit — esquema do banco (rodar 1x no SQL Editor)
-- Tabelas, regras de acesso (RLS), funções e pasta de arquivos.
-- Rodar ANTES de 02_carga_ss27.sql.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

-- Edições do evento (multi-edição desde o início)
create table public.events (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  edicao text not null,
  slug text not null unique,
  inicio date not null,
  fim date not null,
  local text not null default '',
  cidade text not null default '',
  status text not null default 'ativa' check (status in ('ativa','encerrada','arquivada')),
  prazo_logo date,
  prazo_brandbook date,
  prazo_artes date,
  created_at timestamptz not null default now()
);

-- Cotas de cada edição
create table public.quotas (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  nome text not null,
  ordem int not null default 0,
  valor_referencia numeric(12,2),
  ingressos int not null default 0,
  staff_incluido int not null default 0,
  kva int not null default 0,
  area text not null default '',
  kit_vip boolean not null default false,
  leads boolean not null default false,
  unique (event_id, nome)
);

-- Peças de arte do estande, por cota
create table public.quota_pieces (
  id uuid primary key default gen_random_uuid(),
  quota_id uuid not null references public.quotas(id) on delete cascade,
  chave text not null,
  nome text not null,
  espaco_util text not null default '',
  com_sangria text not null default '',
  ordem int not null default 0,
  unique (quota_id, chave)
);

-- Empresa: cadastro central, pode participar de várias edições
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  cnpj text not null unique,
  razao_social text not null,
  nome_fantasia text not null,
  endereco text not null default '',
  created_at timestamptz not null default now()
);

-- Participação: vínculo da empresa com uma edição
create table public.participations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  quota_id uuid not null references public.quotas(id),
  valor numeric(12,2),
  acesso text not null default 'aguardando' check (acesso in ('aguardando','ativo','suspenso','encerrado')),
  created_at timestamptz not null default now(),
  unique (event_id, company_id)
);

-- Usuários da Gestão
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  perfil text not null check (perfil in ('admin_geral','admin_evento','operacional','financeiro')),
  permissions jsonb not null default '{}'::jsonb,
  todos_eventos boolean not null default false,
  ativo boolean not null default true,
  ultimo_acesso timestamptz,
  created_at timestamptz not null default now()
);

create table public.admin_user_events (
  user_id uuid not null references public.admin_users(user_id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  primary key (user_id, event_id)
);

-- Contatos (pessoas) das empresas patrocinadoras
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  nome text not null,
  email text not null,
  cargo text not null default '',
  telefone text not null default '',
  user_id uuid unique references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index contacts_email_unico on public.contacts (lower(email));

-- Acesso de cada contato a cada participação
create table public.contact_access (
  contact_id uuid not null references public.contacts(id) on delete cascade,
  participation_id uuid not null references public.participations(id) on delete cascade,
  convite text not null default 'pendente' check (convite in ('pendente','enviado','senha_provisoria','ativado','invalidado')),
  enviado_em timestamptz,
  ativo boolean not null default true,
  primary key (contact_id, participation_id)
);

-- Entregas: uma linha por item obrigatório (logo, brandbook, cada peça de arte)
create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  participation_id uuid not null references public.participations(id) on delete cascade,
  item text not null,               -- 'logo' | 'brandbook' | 'art:<chave>'
  status text not null default 'pendente' check (status in ('pendente','analise','aprovado','correcao','na')),
  tem_brandbook boolean,
  updated_at timestamptz not null default now(),
  unique (participation_id, item)
);

create table public.delivery_versions (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.deliveries(id) on delete cascade,
  n int not null,
  file_path text not null,
  file_name text not null,
  size_bytes bigint not null default 0,
  enviado_por uuid,
  enviado_por_nome text not null default '',
  created_at timestamptz not null default now(),
  feedback text,
  revisado_por_nome text,
  revisado_em timestamptz,
  unique (delivery_id, n)
);

-- Mensagens entre patrocinador e Gestão (por participação)
create table public.threads (
  id uuid primary key default gen_random_uuid(),
  participation_id uuid not null references public.participations(id) on delete cascade,
  assunto text not null,
  categoria text not null default 'Geral',
  status text not null default 'aberta' check (status in ('aberta','respondida','resolvida')),
  lida_gestao boolean not null default false,
  lida_patrocinador boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  autor_tipo text not null check (autor_tipo in ('gestao','patrocinador')),
  autor_id uuid,
  autor_nome text not null,
  texto text not null,
  created_at timestamptz not null default now()
);

-- Auditoria (só leitura para a Gestão; gravada por funções e pelo servidor)
create table public.audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  user_id uuid,
  user_nome text,
  acao text not null,
  alvo text,
  event_id uuid
);

create index on public.participations (event_id);
create index on public.deliveries (participation_id);
create index on public.delivery_versions (delivery_id);
create index on public.threads (participation_id);
create index on public.messages (thread_id);
create index on public.audit_log (event_id, at desc);

-- ---------------------------------------------------------------------
-- Funções de apoio às regras de acesso
-- ---------------------------------------------------------------------

create or replace function public.try_uuid(t text) returns uuid
language plpgsql immutable as $$
begin return t::uuid; exception when others then return null; end $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where user_id = auth.uid() and ativo)
$$;

create or replace function public.admin_event(eid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from admin_users a
    where a.user_id = auth.uid() and a.ativo
      and (a.todos_eventos or a.perfil = 'admin_geral'
           or exists (select 1 from admin_user_events e where e.user_id = a.user_id and e.event_id = eid))
  )
$$;

create or replace function public.admin_can(modulo text, acao text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from admin_users a
    where a.user_id = auth.uid() and a.ativo
      and (a.perfil = 'admin_geral' or coalesce(a.permissions -> modulo, '[]'::jsonb) ? acao)
  )
$$;

-- Participações que o usuário logado acessa como patrocinador
create or replace function public.my_participations() returns setof uuid
language sql stable security definer set search_path = public as $$
  select ca.participation_id
  from contacts c join contact_access ca on ca.contact_id = c.id
  where c.user_id = auth.uid() and ca.ativo and ca.convite <> 'invalidado'
$$;

-- Patrocinador pode enviar/alterar: participação dele, acesso ativo e edição ativa
create or replace function public.sponsor_can_write(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from participations p join events e on e.id = p.event_id
    where p.id = pid and p.acesso = 'ativo' and e.status = 'ativa'
      and p.id in (select my_participations())
  )
$$;

-- Quem pode ver uma participação: Gestão da edição ou o próprio patrocinador
create or replace function public.can_see_participation(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from participations p where p.id = pid and public.admin_event(p.event_id))
      or pid in (select public.my_participations())
$$;

create or replace function public.can_see_event(eid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.admin_event(eid)
      or exists (select 1 from participations p where p.event_id = eid and p.id in (select public.my_participations()))
$$;

create or replace function public.my_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select nome from admin_users where user_id = auth.uid()),
    (select nome from contacts where user_id = auth.uid()),
    'Sistema')
$$;

create or replace function public.audit(p_acao text, p_alvo text, p_event uuid) returns void
language sql security definer set search_path = public as $$
  insert into audit_log (user_id, user_nome, acao, alvo, event_id) values (auth.uid(), public.my_name(), p_acao, p_alvo, p_event)
$$;

-- ---------------------------------------------------------------------
-- Entregas: cria as linhas conforme a cota da participação
-- ---------------------------------------------------------------------

create or replace function public.sync_deliveries(pid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into deliveries (participation_id, item) values (pid, 'logo'), (pid, 'brandbook')
  on conflict do nothing;
  insert into deliveries (participation_id, item)
  select pid, 'art:' || qp.chave
  from participations p join quota_pieces qp on qp.quota_id = p.quota_id
  where p.id = pid
  on conflict do nothing;
  -- peças que não existem mais na cota e ainda não têm arquivo
  delete from deliveries d
  where d.participation_id = pid and d.item like 'art:%'
    and substr(d.item, 5) not in (select qp.chave from participations p join quota_pieces qp on qp.quota_id = p.quota_id where p.id = pid)
    and not exists (select 1 from delivery_versions v where v.delivery_id = d.id);
end $$;

create or replace function public.trg_participation_deliveries() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.sync_deliveries(new.id); return new; end $$;

create trigger participation_deliveries
after insert or update of quota_id on public.participations
for each row execute function public.trg_participation_deliveries();

-- ---------------------------------------------------------------------
-- Ações do patrocinador (funções: o patrocinador não grava direto nas tabelas)
-- ---------------------------------------------------------------------

-- Ativa o acesso no primeiro login do contato (idempotente)
create or replace function public.sponsor_activate() returns void
language plpgsql security definer set search_path = public as $$
begin
  update contact_access ca set convite = 'ativado'
  from contacts c
  where c.id = ca.contact_id and c.user_id = auth.uid() and ca.convite in ('pendente','enviado','senha_provisoria');
  update participations p set acesso = 'ativo'
  where p.acesso = 'aguardando' and p.id in (select public.my_participations());
end $$;

-- Registra a versão de um arquivo já enviado ao Storage
create or replace function public.sponsor_register_version(p_participation uuid, p_item text, p_path text, p_name text, p_size bigint)
returns void language plpgsql security definer set search_path = public as $$
declare d deliveries; v_n int; v_alvo text;
begin
  if not public.sponsor_can_write(p_participation) then raise exception 'Sem permissão para enviar nesta participação'; end if;
  if p_path not like p_participation::text || '/%' then raise exception 'Caminho de arquivo inválido'; end if;
  select * into d from deliveries where participation_id = p_participation and item = p_item;
  if d.id is null then raise exception 'Item de entrega inexistente'; end if;
  if d.item = 'brandbook' and d.tem_brandbook is distinct from true then raise exception 'Informe primeiro que a empresa tem brandbook'; end if;
  select coalesce(max(n), 0) + 1 into v_n from delivery_versions where delivery_id = d.id;
  insert into delivery_versions (delivery_id, n, file_path, file_name, size_bytes, enviado_por, enviado_por_nome)
  values (d.id, v_n, p_path, p_name, coalesce(p_size, 0), auth.uid(), public.my_name());
  update deliveries set status = 'analise', updated_at = now() where id = d.id;
  select c.nome_fantasia into v_alvo from participations p join companies c on c.id = p.company_id where p.id = p_participation;
  perform public.audit('Enviou ' || p_item || ' (v' || v_n || ')', v_alvo, (select event_id from participations where id = p_participation));
end $$;

-- Informa se a empresa tem brandbook
create or replace function public.sponsor_set_brandbook(p_participation uuid, p_tem boolean)
returns void language plpgsql security definer set search_path = public as $$
declare d deliveries;
begin
  if not public.sponsor_can_write(p_participation) then raise exception 'Sem permissão'; end if;
  select * into d from deliveries where participation_id = p_participation and item = 'brandbook';
  if d.status = 'aprovado' then raise exception 'Brandbook já aprovado'; end if;
  update deliveries set tem_brandbook = p_tem,
    status = case when not p_tem then 'na'
                  when exists (select 1 from delivery_versions v where v.delivery_id = d.id) then 'analise'
                  else 'pendente' end,
    updated_at = now()
  where id = d.id;
end $$;

-- Atualiza os próprios dados de contato
create or replace function public.sponsor_update_profile(p_nome text, p_telefone text, p_cargo text)
returns void language sql security definer set search_path = public as $$
  update contacts set nome = coalesce(nullif(trim(p_nome), ''), nome), telefone = coalesce(p_telefone, ''), cargo = coalesce(p_cargo, '')
  where user_id = auth.uid()
$$;

-- ---------------------------------------------------------------------
-- Ações da Gestão
-- ---------------------------------------------------------------------

-- Aprovar ou pedir correção de uma entrega em análise
create or replace function public.review_delivery(p_delivery uuid, p_aprovar boolean, p_feedback text)
returns uuid language plpgsql security definer set search_path = public as $$
declare d deliveries; v_event uuid; v_alvo text;
begin
  select * into d from deliveries where id = p_delivery;
  if d.id is null then raise exception 'Entrega não encontrada'; end if;
  select p.event_id, c.nome_fantasia into v_event, v_alvo from participations p join companies c on c.id = p.company_id where p.id = d.participation_id;
  if not (public.admin_event(v_event) and public.admin_can('entregas', 'aprovar')) then raise exception 'Sem permissão'; end if;
  if d.status <> 'analise' then raise exception 'Esta entrega não está em análise'; end if;
  if not p_aprovar and coalesce(trim(p_feedback), '') = '' then raise exception 'Escreva o que precisa ser corrigido'; end if;
  update delivery_versions set feedback = case when p_aprovar then null else trim(p_feedback) end,
         revisado_por_nome = public.my_name(), revisado_em = now()
  where delivery_id = d.id and n = (select max(n) from delivery_versions where delivery_id = d.id);
  update deliveries set status = case when p_aprovar then 'aprovado' else 'correcao' end, updated_at = now() where id = d.id;
  perform public.audit(case when p_aprovar then 'Aprovou ' else 'Pediu correção: ' end || d.item, v_alvo, v_event);
  return d.participation_id;
end $$;

-- ---------------------------------------------------------------------
-- Mensagens
-- ---------------------------------------------------------------------

-- Envia mensagem (nova conversa quando p_thread é nulo). p_lado: 'gestao' | 'patrocinador'
create or replace function public.send_message(p_thread uuid, p_participation uuid, p_lado text, p_assunto text, p_categoria text, p_texto text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_pid uuid; v_event uuid; v_thread uuid; v_alvo text;
begin
  if coalesce(trim(p_texto), '') = '' then raise exception 'Escreva a mensagem'; end if;
  if p_thread is not null then select participation_id into v_pid from threads where id = p_thread; else v_pid := p_participation; end if;
  if v_pid is null then raise exception 'Conversa não encontrada'; end if;
  select p.event_id, c.nome_fantasia into v_event, v_alvo from participations p join companies c on c.id = p.company_id where p.id = v_pid;
  if p_lado = 'gestao' then
    if not (public.admin_event(v_event) and public.admin_can('comunicacao', 'criar')) then raise exception 'Sem permissão'; end if;
  elsif p_lado = 'patrocinador' then
    if not public.sponsor_can_write(v_pid) then raise exception 'Sem permissão'; end if;
  else raise exception 'Lado inválido'; end if;

  if p_thread is null then
    if coalesce(trim(p_assunto), '') = '' then raise exception 'Informe o título'; end if;
    insert into threads (participation_id, assunto, categoria) values (v_pid, trim(p_assunto), coalesce(nullif(p_categoria, ''), 'Geral'))
    returning id into v_thread;
  else v_thread := p_thread; end if;

  insert into messages (thread_id, autor_tipo, autor_id, autor_nome, texto) values (v_thread, p_lado, auth.uid(), public.my_name(), trim(p_texto));
  update threads set
    status = case when p_lado = 'gestao' then 'respondida' else 'aberta' end,
    lida_gestao = (p_lado = 'gestao'), lida_patrocinador = (p_lado = 'patrocinador'), updated_at = now()
  where id = v_thread;
  if p_lado = 'gestao' then perform public.audit('Enviou mensagem', v_alvo, v_event); end if;
  return v_thread;
end $$;

create or replace function public.mark_thread_read(p_thread uuid, p_lado text)
returns void language plpgsql security definer set search_path = public as $$
declare v_pid uuid; v_event uuid;
begin
  select t.participation_id, p.event_id into v_pid, v_event from threads t join participations p on p.id = t.participation_id where t.id = p_thread;
  if p_lado = 'gestao' and public.admin_event(v_event) then update threads set lida_gestao = true where id = p_thread;
  elsif p_lado = 'patrocinador' and v_pid in (select public.my_participations()) then update threads set lida_patrocinador = true where id = p_thread;
  end if;
end $$;

create or replace function public.set_thread_status(p_thread uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare v_event uuid;
begin
  select p.event_id into v_event from threads t join participations p on p.id = t.participation_id where t.id = p_thread;
  if not (public.admin_event(v_event) and public.admin_can('comunicacao', 'criar')) then raise exception 'Sem permissão'; end if;
  if p_status not in ('aberta','resolvida') then raise exception 'Status inválido'; end if;
  update threads set status = p_status, updated_at = now() where id = p_thread;
end $$;

create or replace function public.touch_admin_access() returns void
language sql security definer set search_path = public as $$
  update admin_users set ultimo_acesso = now() where user_id = auth.uid()
$$;

-- ---------------------------------------------------------------------
-- Regras de acesso (RLS)
-- ---------------------------------------------------------------------

alter table public.events enable row level security;
alter table public.quotas enable row level security;
alter table public.quota_pieces enable row level security;
alter table public.companies enable row level security;
alter table public.participations enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_user_events enable row level security;
alter table public.contacts enable row level security;
alter table public.contact_access enable row level security;
alter table public.deliveries enable row level security;
alter table public.delivery_versions enable row level security;
alter table public.threads enable row level security;
alter table public.messages enable row level security;
alter table public.audit_log enable row level security;

-- Edições
create policy events_sel on public.events for select using (public.can_see_event(id));
create policy events_ins on public.events for insert with check (public.admin_can('eventos','criar'));
create policy events_upd on public.events for update using (public.admin_event(id) and public.admin_can('eventos','editar'));

-- Cotas e peças
create policy quotas_sel on public.quotas for select using (public.can_see_event(event_id));
create policy quotas_ins on public.quotas for insert with check (public.admin_event(event_id) and public.admin_can('eventos','editar'));
create policy quotas_upd on public.quotas for update using (public.admin_event(event_id) and public.admin_can('eventos','editar'));
create policy pieces_sel on public.quota_pieces for select using (exists (select 1 from quotas q where q.id = quota_id and public.can_see_event(q.event_id)));
create policy pieces_ins on public.quota_pieces for insert with check (exists (select 1 from quotas q where q.id = quota_id and public.admin_event(q.event_id) and public.admin_can('eventos','editar')));
create policy pieces_upd on public.quota_pieces for update using (exists (select 1 from quotas q where q.id = quota_id and public.admin_event(q.event_id) and public.admin_can('eventos','editar')));

-- Empresas
create policy companies_sel on public.companies for select using (
  public.is_admin() or id in (select p.company_id from participations p where p.id in (select public.my_participations())));
create policy companies_ins on public.companies for insert with check (public.admin_can('patrocinadores','criar'));
create policy companies_upd on public.companies for update using (public.admin_can('patrocinadores','editar'));

-- Participações
create policy parts_sel on public.participations for select using (public.admin_event(event_id) or id in (select public.my_participations()));
create policy parts_ins on public.participations for insert with check (public.admin_event(event_id) and public.admin_can('patrocinadores','criar'));
create policy parts_upd on public.participations for update using (public.admin_event(event_id) and public.admin_can('patrocinadores','editar'));

-- Usuários da Gestão (gravação só pelo servidor, com a chave secreta)
create policy admins_sel on public.admin_users for select using (public.is_admin());
create policy admin_events_sel on public.admin_user_events for select using (public.is_admin());

-- Contatos e acessos
create policy contacts_sel on public.contacts for select using (
  public.is_admin() or company_id in (select p.company_id from participations p where p.id in (select public.my_participations())));
create policy contacts_ins on public.contacts for insert with check (public.admin_can('patrocinadores','editar'));
create policy contacts_upd on public.contacts for update using (public.admin_can('patrocinadores','editar'));
create policy access_sel on public.contact_access for select using (public.can_see_participation(participation_id));
create policy access_ins on public.contact_access for insert with check (exists (select 1 from participations p where p.id = participation_id and public.admin_event(p.event_id)) and public.admin_can('patrocinadores','editar'));
create policy access_upd on public.contact_access for update using (exists (select 1 from participations p where p.id = participation_id and public.admin_event(p.event_id)) and public.admin_can('patrocinadores','editar'));

-- Entregas (gravação só pelas funções acima)
create policy deliveries_sel on public.deliveries for select using (public.can_see_participation(participation_id));
create policy versions_sel on public.delivery_versions for select using (
  exists (select 1 from deliveries d where d.id = delivery_id and public.can_see_participation(d.participation_id)));

-- Mensagens (gravação só pelas funções acima)
create policy threads_sel on public.threads for select using (public.can_see_participation(participation_id));
create policy messages_sel on public.messages for select using (
  exists (select 1 from threads t where t.id = thread_id and public.can_see_participation(t.participation_id)));

-- Auditoria
create policy audit_sel on public.audit_log for select using (public.is_admin());

-- ---------------------------------------------------------------------
-- Arquivos (Supabase Storage): pasta privada "entregas"
-- Caminho: <participation_id>/<item>/<arquivo>
-- Limite de 100 MiB por arquivo. O limite global também precisa ser configurado em Storage › Settings.
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('entregas', 'entregas', false, 104857600)
on conflict (id) do update set file_size_limit = excluded.file_size_limit;

create policy entregas_insert on storage.objects for insert to authenticated
with check (bucket_id = 'entregas' and public.sponsor_can_write(public.try_uuid((storage.foldername(name))[1])));

create policy entregas_select on storage.objects for select to authenticated
using (bucket_id = 'entregas' and public.can_see_participation(public.try_uuid((storage.foldername(name))[1])));

-- ---------------------------------------------------------------------
-- Funções internas: não podem ser chamadas direto pela API
-- ---------------------------------------------------------------------
revoke execute on function public.audit(text, text, uuid) from public, anon, authenticated;
revoke execute on function public.sync_deliveries(uuid) from public, anon, authenticated;
revoke execute on function public.trg_participation_deliveries() from public, anon, authenticated;
