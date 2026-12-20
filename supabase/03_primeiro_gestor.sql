-- =====================================================================
-- CAEX · tornar um usuário do Supabase Auth o primeiro gestor
-- Use só se NÃO for rodar "npm run criar-gestor".
--
-- 1. No Supabase: Authentication › Users › Add user › Create new user.
--    Informe e-mail e senha e marque "Auto Confirm User".
-- 2. Troque o e-mail e o nome abaixo e rode este arquivo.
-- =====================================================================

insert into public.admin_users (user_id, nome, email, perfil, todos_eventos)
select id, 'Cadu Rocha', email, 'admin_geral', true
from auth.users
where lower(email) = lower('SEU_EMAIL@investsmart.com.br')
on conflict (user_id) do update set perfil = 'admin_geral', todos_eventos = true, ativo = true;
