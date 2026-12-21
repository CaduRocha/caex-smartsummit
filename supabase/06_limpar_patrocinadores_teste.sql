-- Remove patrocinadores de TESTE (empresa, participações, entregas, mensagens, contatos e logins).
-- Rode no SQL Editor do Supabase, em 2 passos.
--
-- PASSO 1: rode só este SELECT e confira a lista. Anote os CNPJs que são de teste.
select c.cnpj, c.nome_fantasia, count(distinct p.id) as participacoes, string_agg(distinct k.email, ', ') as contatos
from public.companies c
left join public.participations p on p.company_id = c.id
left join public.contacts k on k.company_id = c.id
group by c.id order by c.nome_fantasia;

-- PASSO 2: coloque abaixo SOMENTE os CNPJs de teste (exatamente como aparecem no PASSO 1) e rode o bloco inteiro.
-- Nada é apagado se a lista estiver vazia.
do $$
declare
  v_cnpjs text[] := array[
    -- 'COLE-AQUI-O-CNPJ-1',
    -- 'COLE-AQUI-O-CNPJ-2'
    'NENHUM'
  ];
  v_empresas uuid[];
  v_logins uuid[];
begin
  select coalesce(array_agg(id), '{}') into v_empresas from public.companies where cnpj = any (v_cnpjs);

  -- Logins dos contatos (nunca apaga quem também é usuário da Gestão)
  select coalesce(array_agg(k.user_id), '{}') into v_logins
  from public.contacts k
  where k.company_id = any (v_empresas) and k.user_id is not null
    and k.user_id not in (select user_id from public.admin_users);

  delete from public.companies where id = any (v_empresas);   -- apaga em cascata participações, entregas, mensagens e contatos
  delete from auth.users where id = any (v_logins);

  raise notice 'Empresas removidas: %, logins removidos: %', cardinality(v_empresas), cardinality(v_logins);
end $$;

-- Observação: os arquivos já enviados ficam no Storage (buckets "entregas"). Para limpar, apague as
-- pastas dessas participações em Storage > entregas, pelo painel do Supabase.
