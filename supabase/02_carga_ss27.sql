-- =====================================================================
-- CAEX · carga inicial: edição Smart Summit 2027, cotas e peças de arte
-- Fonte: Manual do Patrocinador Smart Summit 2027.
-- Rodar DEPOIS de 01_esquema.sql. Pode rodar de novo sem duplicar.
-- Valores de referência das cotas ficam em branco: preencha na Gestão.
-- =====================================================================

insert into public.events (nome, edicao, slug, inicio, fim, local, cidade, status, prazo_logo, prazo_brandbook, prazo_artes)
values ('Smart Summit', '2027', 'smart-summit-2027', '2027-03-04', '2027-03-05', 'ExpoRio Cidade Nova', 'Rio de Janeiro', 'ativa',
        '2027-01-23', '2027-01-23', '2027-02-16')
on conflict (slug) do nothing;

with ev as (select id from public.events where slug = 'smart-summit-2027')
insert into public.quotas (event_id, nome, ordem, ingressos, staff_incluido, kva, area, kit_vip, leads)
select ev.id, q.nome, q.ordem, q.ingressos, q.staff, q.kva, q.area, q.kit, q.leads
from ev, (values
  ('MASTER',    1, 20, 6, 4, '36 m² · 4m x 9m', true,  true),
  ('PRIME',     2, 10, 5, 3, '24 m² · 6m x 4m', true,  true),
  ('SMART PRO', 3,  6, 4, 2, '12 m² · 4m x 3m', true,  true),
  ('SMART',     4,  4, 3, 1, '6 m² · 2m x 3m',  false, false),
  ('BASIC PRO', 5,  3, 2, 1, '4 m² · 2m x 2m',  false, false),
  ('BASIC',     6,  2, 1, 1, '4 m² · 2m x 2m',  false, false)
) as q(nome, ordem, ingressos, staff, kva, area, kit, leads)
on conflict (event_id, nome) do nothing;

with ev as (select id from public.events where slug = 'smart-summit-2027')
insert into public.quota_pieces (quota_id, chave, nome, espaco_util, com_sangria, ordem)
select q.id, p.chave, p.nome, p.util, p.sangria, p.ordem
from ev join public.quotas q on q.event_id = ev.id
join (values
  ('MASTER',    'painel', 'Painel de fundo (lona)',              '8,88m x 2,75m', '9,08m x 2,95m', 1),
  ('PRIME',     'painel', 'Painel de fundo, 2 unidades (lona)',  '5,88m x 2,75m', '6,08m x 2,95m', 1),
  ('SMART PRO', 'painel', 'Painel de fundo (lona)',              '3,88m x 2,75m', '4,08m x 2,95m', 1),
  ('SMART',     'painel', 'Painel de fundo (lona)',              '1,88m x 2,75m', '2,08m x 2,95m', 1),
  ('BASIC PRO', 'painel', 'Painel de fundo (lona)',              '2,00m x 2,20m', '2,20m x 2,40m', 1),
  ('BASIC',     'totem',  'Totem (adesivo)',                     '0,60m x 1,70m', '0,70m x 1,80m', 1),
  ('MASTER',    'balcao', 'Frente do balcão (adesivo)',          '0,90m x 0,90m', '1,00m x 1,00m', 2),
  ('PRIME',     'balcao', 'Frente do balcão (adesivo)',          '0,90m x 0,90m', '1,00m x 1,00m', 2),
  ('SMART PRO', 'balcao', 'Frente do balcão (adesivo)',          '0,90m x 0,90m', '1,00m x 1,00m', 2),
  ('SMART',     'balcao', 'Frente do balcão (adesivo)',          '0,90m x 0,90m', '1,00m x 1,00m', 2),
  ('BASIC PRO', 'balcao', 'Frente do balcão (adesivo)',          '0,90m x 0,90m', '1,00m x 1,00m', 2),
  ('BASIC',     'balcao', 'Frente do balcão (adesivo)',          '0,90m x 0,90m', '1,00m x 1,00m', 2)
) as p(cota, chave, nome, util, sangria, ordem) on p.cota = q.nome
on conflict (quota_id, chave) do nothing;
