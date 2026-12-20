-- Permissões dos papéis da API (anon, authenticated, service_role) no schema public.
--
-- No Supabase local, esses papéis recebem acesso a tudo o que é criado no
-- public por privilégios padrão, e quem filtra é a RLS (todas as tabelas têm RLS).
-- Projetos novos do Supabase não dão mais esse acesso automático, e o banco
-- real ficou sem leitura nem escrita para o app ("Não foi possível verificar o
-- acesso"). Esta migração deixa o banco real igual ao local. No local, ela não
-- muda nada.

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to anon, authenticated, service_role;

-- Restrições de propósito (F14.1, F15.4): quem não entrou não importa ficha.
revoke all on function importar_ficha(jsonb) from public, anon;
revoke all on function gerar_id_item() from public, anon;
