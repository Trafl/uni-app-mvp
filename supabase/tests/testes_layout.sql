-- Suíte de permissão do layout da Ficha (UI.6): preferencias_layout.
-- Rodar como postgres no Supabase local. Reexecutável: fixtures com ids fixos
-- e limpeza no início. Casos da spec de interface, seção 6: mestre não lê o
-- layout do jogador; jogador lê e grava o próprio; jogador não grava layout de
-- ficha que não vê; NPC não liberado não aceita layout.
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
  ('ui6.mestre@exemplo.com', 'mestre'),
  ('ui6.dona@exemplo.com', 'jogador'),
  ('ui6.outra@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador) values
  ('a6000001-0000-4000-8000-000000000001', 'PC',  'PC da Dona UI6', 'ui6.dona@exemplo.com', false),
  ('a6000002-0000-4000-8000-000000000002', 'NPC', 'NPC Livre UI6',  null,                   true),
  ('a6000003-0000-4000-8000-000000000003', 'NPC', 'NPC Oculto UI6', null,                   false)
on conflict (id) do nothing;
update personagens set liberado_ao_jogador = true  where id = 'a6000002-0000-4000-8000-000000000002';
update personagens set liberado_ao_jogador = false where id = 'a6000003-0000-4000-8000-000000000003';

delete from preferencias_layout where usuario_email like 'ui6.%';

-- ---------- jogador: lê e grava o próprio ----------
select as_('ui6.dona@exemplo.com');
insert into preferencias_layout (usuario_email, personagem_id, aba, layout) values
  ('ui6.dona@exemplo.com', 'a6000001-0000-4000-8000-000000000001', 'resumo',
   '[{"id":"energia","ordem":0,"tamanho":"L","recolhido":false}]');
select check_(
  (select layout->0->>'id' from preferencias_layout
   where personagem_id = 'a6000001-0000-4000-8000-000000000001' and aba = 'resumo') = 'energia',
  'jogadora grava e lê o layout do próprio PC');

update preferencias_layout set layout = '[{"id":"recursos","ordem":0,"tamanho":"M","recolhido":true}]'
where personagem_id = 'a6000001-0000-4000-8000-000000000001' and aba = 'resumo';
select check_(
  (select layout->0->>'id' from preferencias_layout
   where personagem_id = 'a6000001-0000-4000-8000-000000000001' and aba = 'resumo') = 'recursos',
  'jogadora altera o próprio layout');

select check_(t_erro($q$insert into preferencias_layout (usuario_email, personagem_id, aba)
  values ('ui6.outra@exemplo.com', 'a6000001-0000-4000-8000-000000000001', 'itens')$q$),
  'jogadora não grava layout em nome de outra pessoa');

-- ---------- NPC liberado aceita; NPC não liberado não ----------
insert into preferencias_layout (usuario_email, personagem_id, aba) values
  ('ui6.dona@exemplo.com', 'a6000002-0000-4000-8000-000000000002', 'resumo');
select check_(
  exists (select 1 from preferencias_layout where personagem_id = 'a6000002-0000-4000-8000-000000000002'),
  'NPC liberado aceita layout da jogadora');

select check_(t_erro($q$insert into preferencias_layout (usuario_email, personagem_id, aba)
  values ('ui6.dona@exemplo.com', 'a6000003-0000-4000-8000-000000000003', 'resumo')$q$),
  'jogadora não grava layout de NPC não liberado (ficha que não vê)');

-- NPC que deixa de ser liberado: a linha antiga não aceita gravação nova.
select como_postgres();
update personagens set liberado_ao_jogador = false where id = 'a6000002-0000-4000-8000-000000000002';
select as_('ui6.dona@exemplo.com');
select check_(t_erro($q$update preferencias_layout set layout = '[]'
  where usuario_email = 'ui6.dona@exemplo.com' and personagem_id = 'a6000002-0000-4000-8000-000000000002'$q$),
  'NPC ocultado depois não aceita mais layout da jogadora');
select como_postgres();
update personagens set liberado_ao_jogador = true where id = 'a6000002-0000-4000-8000-000000000002';

-- ---------- formato ----------
select as_('ui6.dona@exemplo.com');
select check_(t_erro($q$insert into preferencias_layout (usuario_email, personagem_id, aba)
  values ('ui6.dona@exemplo.com', 'a6000001-0000-4000-8000-000000000001', 'chat')$q$),
  'aba fora da lista é recusada');
select check_(t_erro($q$insert into preferencias_layout (usuario_email, personagem_id, aba, layout)
  values ('ui6.dona@exemplo.com', 'a6000001-0000-4000-8000-000000000001', 'itens', '{"id":"x"}')$q$),
  'layout que não é lista é recusado');
select check_(t_erro($q$insert into preferencias_layout (usuario_email, personagem_id, aba, layout)
  values ('ui6.dona@exemplo.com', 'a6000001-0000-4000-8000-000000000001', 'itens',
          (select jsonb_agg(jsonb_build_object('id', 'p' || i)) from generate_series(1, 31) i))$q$),
  'layout com mais de 30 painéis é recusado');

-- ---------- mestre: layout próprio, sem ver o do jogador ----------
select as_('ui6.mestre@exemplo.com');
select check_(
  not exists (select 1 from preferencias_layout where usuario_email = 'ui6.dona@exemplo.com'),
  'mestre não lê o layout da jogadora');
insert into preferencias_layout (usuario_email, personagem_id, aba, layout) values
  ('ui6.mestre@exemplo.com', 'a6000001-0000-4000-8000-000000000001', 'resumo', '[]'),
  ('ui6.mestre@exemplo.com', 'a6000003-0000-4000-8000-000000000003', 'resumo', '[]');
select check_(
  (select count(*) from preferencias_layout where usuario_email = 'ui6.mestre@exemplo.com') = 2,
  'mestre grava layout próprio no PC e no NPC oculto');
update preferencias_layout set layout = '[]' where usuario_email = 'ui6.dona@exemplo.com';
delete from preferencias_layout where usuario_email = 'ui6.dona@exemplo.com';
select como_postgres();
select check_(
  (select count(*) from preferencias_layout where usuario_email = 'ui6.dona@exemplo.com') = 2
  and (select layout->0->>'id' from preferencias_layout
       where usuario_email = 'ui6.dona@exemplo.com' and aba = 'resumo'
         and personagem_id = 'a6000001-0000-4000-8000-000000000001') = 'recursos',
  'mestre não altera nem apaga o layout da jogadora');

-- ---------- outra jogadora não vê; dona vê só o dela ----------
select as_('ui6.outra@exemplo.com');
select check_(
  not exists (select 1 from preferencias_layout where usuario_email like 'ui6.%'),
  'outra jogadora não lê layouts alheios');
select as_('ui6.dona@exemplo.com');
select check_(
  not exists (select 1 from preferencias_layout where usuario_email = 'ui6.mestre@exemplo.com'),
  'jogadora não lê o layout do mestre');

-- ---------- restaurar padrão apaga a linha ----------
delete from preferencias_layout
where usuario_email = 'ui6.dona@exemplo.com' and personagem_id = 'a6000001-0000-4000-8000-000000000001' and aba = 'resumo';
select check_(
  not exists (select 1 from preferencias_layout
              where personagem_id = 'a6000001-0000-4000-8000-000000000001' and aba = 'resumo'),
  'jogadora apaga o próprio layout (restaurar padrão)');

select como_postgres();
delete from preferencias_layout where usuario_email like 'ui6.%';
