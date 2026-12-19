-- Suíte da aparência por usuário (UI.9): preferencias_usuario.era e
-- preferencias_usuario.modo_sobrio. Rodar como postgres no Supabase local.
-- Reexecutável: fixtures com e-mails fixos e limpeza no início e no fim.
-- Casos: padrão medieval e sem modo sóbrio; cada um lê e grava só a própria
-- preferência (mestre incluído); era fora da lista é recusada.
create or replace function as_(p_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('email', p_email)::text, false);
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, false);
  execute 'set role authenticated';
end $$;

create or replace function como_postgres() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', false);
end $$;

create or replace function check_(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS: %', p_msg;
  else raise exception 'FAIL: %', p_msg; end if;
end $$;

create or replace function t_erro(p_sql text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return true;
end $$;

-- ---------- cenário ----------
select como_postgres();
insert into usuarios_autorizados (email, papel) values
  ('ui9.mestre@exemplo.com', 'mestre'),
  ('ui9.jogadora@exemplo.com', 'jogador'),
  ('ui9.outra@exemplo.com', 'jogador')
on conflict (email) do nothing;
delete from preferencias_usuario
where email in ('ui9.mestre@exemplo.com', 'ui9.jogadora@exemplo.com', 'ui9.outra@exemplo.com');

-- ---------- padrão ----------
select as_('ui9.jogadora@exemplo.com');
insert into preferencias_usuario (email) values ('ui9.jogadora@exemplo.com');
select check_(
  (select era = 'medieval' and modo_sobrio = false from preferencias_usuario
   where email = 'ui9.jogadora@exemplo.com'),
  'padrão: era medieval e modo sóbrio desligado');

-- ---------- própria preferência ----------
update preferencias_usuario set era = 'cosmico', modo_sobrio = true
where email = 'ui9.jogadora@exemplo.com';
select check_(
  (select era = 'cosmico' and modo_sobrio from preferencias_usuario
   where email = 'ui9.jogadora@exemplo.com'),
  'jogadora grava a própria era e o modo sóbrio');
select check_(
  (select count(*) from preferencias_usuario) = 1,
  'jogadora lê só a própria preferência');

-- ---------- lista fechada ----------
select check_(t_erro($q$update preferencias_usuario set era = 'avancado'
  where email = 'ui9.jogadora@exemplo.com'$q$), 'era fora da lista é recusada (avancado)');
select check_(t_erro($q$update preferencias_usuario set era = 'Medieval'
  where email = 'ui9.jogadora@exemplo.com'$q$), 'era fora da lista é recusada (maiúscula)');
select check_(t_erro($q$update preferencias_usuario set era = null
  where email = 'ui9.jogadora@exemplo.com'$q$), 'era nula é recusada');

-- ---------- preferência alheia ----------
select as_('ui9.outra@exemplo.com');
select check_(
  not exists (select 1 from preferencias_usuario where email = 'ui9.jogadora@exemplo.com'),
  'outra jogadora não lê a preferência alheia');
update preferencias_usuario set era = 'medieval' where email = 'ui9.jogadora@exemplo.com';
select check_(t_erro($q$insert into preferencias_usuario (email, era)
  values ('ui9.jogadora@exemplo.com', 'medieval')$q$),
  'outra jogadora não cria preferência em nome alheio');

select as_('ui9.mestre@exemplo.com');
select check_(
  not exists (select 1 from preferencias_usuario where email = 'ui9.jogadora@exemplo.com'),
  'mestre não lê a preferência da jogadora');
update preferencias_usuario set modo_sobrio = false where email = 'ui9.jogadora@exemplo.com';
insert into preferencias_usuario (email, era) values ('ui9.mestre@exemplo.com', 'cosmico');
select check_(
  (select era from preferencias_usuario where email = 'ui9.mestre@exemplo.com') = 'cosmico',
  'mestre grava a própria era');

select como_postgres();
select check_(
  (select era = 'cosmico' and modo_sobrio from preferencias_usuario
   where email = 'ui9.jogadora@exemplo.com'),
  'outra jogadora e mestre não alteram a preferência da jogadora');

-- ---------- limpeza ----------
delete from preferencias_usuario
where email in ('ui9.mestre@exemplo.com', 'ui9.jogadora@exemplo.com', 'ui9.outra@exemplo.com');
