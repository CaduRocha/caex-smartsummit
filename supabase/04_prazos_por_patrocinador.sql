-- Prazos individuais por patrocinador.
-- Vazio (null) = vale o prazo padrão da edição (events.prazo_*).
alter table public.participations
  add column if not exists prazo_logo date,
  add column if not exists prazo_brandbook date,
  add column if not exists prazo_artes date;
