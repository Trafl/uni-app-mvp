-- Suíte das contas pelo Códice (F17.9): base de PM, bases de ficha nova, marca
-- do efeito de CON, importação e versões. Rodar como postgres no Supabase
-- local. Tudo corre numa transação desfeita no fim: não deixa nada no banco.
begin;
create or replace function pg_temp.as_(p_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('email', p_email)::text, false);
  execute 'set role authenticated';
end $$;
create or replace function pg_temp.check_(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS: %', p_msg;
  else raise exception 'FAIL: %', p_msg; end if;
end $$;
create or replace function pg_temp.t_erro(p_sql text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return true;
end $$;
do $$ begin execute format('grant usage on schema %I to authenticated', (select nspname from pg_namespace where oid = pg_my_temp_schema())); end $$;

insert into usuarios_autorizados (email, papel) values
  ('f179.mestre@exemplo.com', 'mestre'), ('f179.dona@exemplo.com', 'jogador'), ('f179.outra@exemplo.com', 'jogador');
insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador, atributos_liberados_ao_jogador) values
  ('a1790001-0000-4000-8000-000000000001', 'PC',  'PC F179',          'f179.dona@exemplo.com', false, false),
  ('a1790002-0000-4000-8000-000000000002', 'NPC', 'NPC liberado F179', null, true, true),
  ('a1790003-0000-4000-8000-000000000003', 'NPC', 'NPC fechado F179',  null, false, false);
insert into itens (id, nome, personagem_id, categoria) values
  ('F179ITEM01', 'Armadura F179', 'a1790001-0000-4000-8000-000000000001', 'equipamento');

select pg_temp.check_(
  (select hp_base = 1200 and estamina_base = 600 and pm_base = 600 and bases_codice
   from ficha_sistema where personagem_id = 'a1790001-0000-4000-8000-000000000001'),
  'ficha nova nasce com as bases do Códice');
select pg_temp.check_(pg_temp.t_erro($q$update ficha_sistema set pm_base = -1$q$), 'base de PM negativa é recusada');

-- Quatro casos de permissão da base de PM.
select pg_temp.as_('f179.dona@exemplo.com');
update ficha_sistema set pm_base = 700 where personagem_id = 'a1790001-0000-4000-8000-000000000001';
select pg_temp.check_((select pm_base = 700 from ficha_sistema where personagem_id = 'a1790001-0000-4000-8000-000000000001'),
  'a dona muda a base de PM do próprio PC');
update ficha_sistema set pm_base = 1 where personagem_id = 'a1790002-0000-4000-8000-000000000002';
select pg_temp.check_((select pm_base = 600 from ficha_sistema where personagem_id = 'a1790002-0000-4000-8000-000000000002'),
  'o jogador lê a base do NPC liberado e não muda');
select pg_temp.check_(not exists (select 1 from ficha_sistema where personagem_id = 'a1790003-0000-4000-8000-000000000003'),
  'o jogador não lê a base do NPC não liberado');

insert into efeitos_item (item_id, alvo, tipo, valor) values ('F179ITEM01', 'CON', 'fixo', 300);
select pg_temp.check_((select not conta_recursos from efeitos_item where item_id = 'F179ITEM01'), 'efeito de CON nasce sem a marca');
update efeitos_item set conta_recursos = true where item_id = 'F179ITEM01';
select pg_temp.check_((select conta_recursos from efeitos_item where item_id = 'F179ITEM01'), 'a dona liga a marca');
select pg_temp.check_(pg_temp.t_erro($q$insert into efeitos_item (item_id, alvo, tipo, valor, conta_recursos) values ('F179ITEM01', 'FOR', 'fixo', 1, true)$q$),
  'a marca só vale em CON');
select pg_temp.as_('f179.outra@exemplo.com');
select pg_temp.check_(not exists (select 1 from ficha_sistema where personagem_id = 'a1790001-0000-4000-8000-000000000001'),
  'outra jogadora não lê a base do PC');
update efeitos_item set conta_recursos = false where item_id = 'F179ITEM01';

-- Versões: a base e a marca vão e voltam; versão antiga, sem as chaves, deixa a
-- ficha marcada para a conversão.
select pg_temp.as_('f179.mestre@exemplo.com');
select pg_temp.check_((select conta_recursos from efeitos_item where item_id = 'F179ITEM01'), 'outra jogadora não mudou a marca');
select salvar_versao('a1790001-0000-4000-8000-000000000001', 'nova F179');
update ficha_sistema set pm_base = 1 where personagem_id = 'a1790001-0000-4000-8000-000000000001';
select restaurar_versao((select id from fichas_versoes where nome = 'nova F179'));
select pg_temp.check_((select pm_base = 700 and bases_codice from ficha_sistema where personagem_id = 'a1790001-0000-4000-8000-000000000001'),
  'restaurar devolve a base de PM');
reset role;
update fichas_versoes set conteudo = conteudo #- '{sistema,pm_base}' #- '{sistema,bases_codice}' where nome = 'nova F179';
select pg_temp.as_('f179.mestre@exemplo.com');
select restaurar_versao((select id from fichas_versoes where nome = 'nova F179'));
select pg_temp.check_((select pm_base = 600 and not bases_codice from ficha_sistema where personagem_id = 'a1790001-0000-4000-8000-000000000001'),
  'versão antiga não convertida deixa a ficha para a conversão');

-- Importação.
create temp table importadas as
select 'magica' as caso, importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"I1 F179","sistema":{"classe_tipo":"magico"}}') as id
union all
select 'fisica', importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"I2 F179"}')
union all
select 'cheia', importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"I3 F179",
  "sistema":{"classe_tipo":"magico","hp_base":11250,"estamina_base":310,"pm_base":1196},
  "itens":[{"nome":"Elmo","categoria":"equipamento","efeitos":[{"alvo":"CON","tipo":"fixo","valor":5,"conta_recursos":true},{"alvo":"FOR","tipo":"fixo","valor":5}]}]}');
select pg_temp.check_((select hp_base = 500 and estamina_base = 300 and pm_base = 600 and bases_codice
  from ficha_sistema s join importadas i on i.id = s.personagem_id where caso = 'magica'), 'importar Mágica sem bases usa 500, 300 e 600');
select pg_temp.check_((select hp_base = 1200 and estamina_base = 600
  from ficha_sistema s join importadas i on i.id = s.personagem_id where caso = 'fisica'), 'importar Física sem bases usa 1.200 e 600');
select pg_temp.check_((select hp_base = 11250 and estamina_base = 310 and pm_base = 1196
  from ficha_sistema s join importadas i on i.id = s.personagem_id where caso = 'cheia'), 'importar respeita as bases do JSON');
select pg_temp.check_((select array_agg(conta_recursos order by ordem) = array[true, false]
  from efeitos_item e join itens t on t.id = e.item_id join importadas i on i.id = t.personagem_id), 'importar leva a marca do efeito');

reset role;
select set_config('request.jwt.claims', '', false);
rollback;
