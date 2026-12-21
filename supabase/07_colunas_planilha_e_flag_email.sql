-- Colunas vindas da planilha de patrocínio + trava de e-mails por patrocinador.
-- Rodar ANTES de 08_importar_patrocinadores_ss27.sql. Pode rodar de novo.
alter table public.participations
  add column if not exists email_desativado boolean not null default false,
  add column if not exists obs_pagamento text not null default '',
  add column if not exists primeiro_pagamento date,
  add column if not exists parcelas int,
  add column if not exists contrato_social_url text not null default '',
  add column if not exists procuracao_url text not null default '',
  add column if not exists atend_nome text not null default '',
  add column if not exists atend_email text not null default '',
  add column if not exists atend_telefone text not null default '';

comment on column public.participations.email_desativado is
  'Quando true, o sistema não envia nenhum e-mail ligado a este patrocinador (convites, avisos ao patrocinador e avisos à Gestão).';
