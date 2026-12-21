-- 1) Envio de arquivos pela Gestão em nome do patrocinador
-- 2) Documentos importantes (por cota ou para todos)

-- ---------------------------------------------------------------------
-- 1) Gestão envia o arquivo de uma entrega (já fica aprovado)
-- ---------------------------------------------------------------------
create policy entregas_insert_gestao on storage.objects for insert to authenticated
with check (
  bucket_id = 'entregas'
  and public.admin_can('entregas', 'aprovar')
  and public.can_see_participation(public.try_uuid((storage.foldername(name))[1]))
);

create or replace function public.admin_register_version(p_participation uuid, p_item text, p_path text, p_name text, p_size bigint)
returns void language plpgsql security definer set search_path = public as $$
declare d deliveries; v_n int; v_alvo text; v_ev uuid;
begin
  select event_id into v_ev from participations where id = p_participation;
  if v_ev is null or not (public.admin_event(v_ev) and public.admin_can('entregas', 'aprovar')) then raise exception 'Sem permissão'; end if;
  if p_path not like p_participation::text || '/%' then raise exception 'Caminho de arquivo inválido'; end if;
  select * into d from deliveries where participation_id = p_participation and item = p_item;
  if d.id is null then raise exception 'Item de entrega inexistente'; end if;
  select coalesce(max(n), 0) + 1 into v_n from delivery_versions where delivery_id = d.id;
  insert into delivery_versions (delivery_id, n, file_path, file_name, size_bytes, enviado_por, enviado_por_nome, revisado_por_nome, revisado_em)
  values (d.id, v_n, p_path, p_name, coalesce(p_size, 0), auth.uid(), public.my_name() || ' (Gestão)', public.my_name(), now());
  update deliveries set status = 'aprovado', tem_brandbook = case when d.item = 'brandbook' then true else tem_brandbook end, updated_at = now() where id = d.id;
  select c.nome_fantasia into v_alvo from participations p join companies c on c.id = p.company_id where p.id = p_participation;
  perform public.audit('Enviou pela Gestão ' || p_item || ' (v' || v_n || ')', v_alvo, v_ev);
end $$;

-- ---------------------------------------------------------------------
-- 2) Documentos importantes
-- ---------------------------------------------------------------------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  quota_id uuid references public.quotas(id) on delete cascade,   -- null = todos os patrocinadores
  nome text not null,
  file_path text not null,
  file_name text not null,
  size_bytes bigint not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_by_nome text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists documents_event_idx on public.documents (event_id);
alter table public.documents enable row level security;

create policy documents_sel on public.documents for select using (
  public.admin_event(event_id)
  or exists (
    select 1 from public.participations p
    where p.event_id = documents.event_id
      and p.id in (select public.my_participations())
      and (documents.quota_id is null or documents.quota_id = p.quota_id)
  )
);
create policy documents_ins on public.documents for insert
  with check (public.admin_event(event_id) and public.admin_can('eventos', 'editar'));
create policy documents_del on public.documents for delete
  using (public.admin_event(event_id) and public.admin_can('eventos', 'editar'));

-- Arquivos: pasta privada "documentos". Caminho: <event_id>/<arquivo>
insert into storage.buckets (id, name, public, file_size_limit)
values ('documentos', 'documentos', false, 52428800)
on conflict (id) do update set file_size_limit = excluded.file_size_limit;

create policy documentos_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'documentos'
  and public.admin_can('eventos', 'editar')
  and public.admin_event(public.try_uuid((storage.foldername(name))[1]))
);
