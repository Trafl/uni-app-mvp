-- Suíte dos efeitos de equipamento (F15.1): efeitos_item e itens.atributo_dano.
-- Rodar como postgres no Supabase local. Reexecutável: fixtures com ids fixos
-- e limpeza no início e no fim. Casos: mestre, dono do PC, outra jogadora, NPC
-- liberado (item visível e não visível) e NPC não liberado; só equipamento tem
-- efeito; valores fora da lista são recusados; apagar o item apaga os efeitos.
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
delete from itens where id in ('F15pcArma1', 'F15pcItem1', 'F15npcVis1', 'F15npcOcu1', 'F15npcFec1', 'F15armazem');
insert into usuarios_autorizados (email, papel) values
  ('f15.mestre@exemplo.com', 'mestre'),
  ('f15.dona@exemplo.com', 'jogador'),
  ('f15.outra@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador) values
  ('a1500001-0000-4000-8000-000000000001', 'PC',  'PC da Dona F15',    'f15.dona@exemplo.com', false),
  ('a1500002-0000-4000-8000-000000000002', 'NPC', 'NPC Liberado F15',  null,                   true),
  ('a1500003-0000-4000-8000-000000000003', 'NPC', 'NPC Fechado F15',   null,                   false)
on conflict (id) do nothing;
update personagens set liberado_ao_jogador = true  where id = 'a1500002-0000-4000-8000-000000000002';
update personagens set liberado_ao_jogador = false where id = 'a1500003-0000-4000-8000-000000000003';

insert into itens (id, nome, personagem_id, categoria, dado_arma, atributo_dano, visivel_ao_jogador) values
  ('F15pcArma1', 'Espada F15',        'a1500001-0000-4000-8000-000000000001', 'equipamento', 'D8', 'DES', false),
  ('F15pcItem1', 'Corda F15',         'a1500001-0000-4000-8000-000000000001', 'item',        null, null,  false),
  ('F15npcVis1', 'Anel visível F15',  'a1500002-0000-4000-8000-000000000002', 'equipamento', null, null,  true),
  ('F15npcOcu1', 'Anel oculto F15',   'a1500002-0000-4000-8000-000000000002', 'equipamento', null, null,  false),
  ('F15npcFec1', 'Anel fechado F15',  'a1500003-0000-4000-8000-000000000003', 'equipamento', null, null,  true),
  ('F15armazem', 'Elmo armazém F15',  null,                                   'equipamento', null, null,  false);

insert into efeitos_item (item_id, alvo, tipo, valor) values
  ('F15npcVis1', 'CON', 'fixo', 300),
  ('F15npcOcu1', 'hp', 'percentual', 10),
  ('F15npcFec1', 'reducao_fisica', 'fixo', 2),
  ('F15armazem', 'velocidade', 'fixo', 1);

-- ---------- colunas e regras ----------
select check_(
  (select atributo_dano from itens where id = 'F15pcArma1') = 'DES',
  'arma guarda o atributo do dano');
select check_(t_erro($q$update itens set atributo_dano = 'FOR' where id = 'F15pcItem1'$q$),
  'item comum não tem atributo do dano');
select check_(t_erro($q$update itens set atributo_dano = 'XYZ' where id = 'F15pcArma1'$q$),
  'atributo do dano fora da lista é recusado');
select check_(t_erro($q$insert into efeitos_item (item_id, alvo, tipo, valor) values ('F15pcItem1', 'FOR', 'fixo', 10)$q$),
  'item comum não recebe efeito');
select check_(t_erro($q$insert into efeitos_item (item_id, alvo, tipo, valor) values ('F15pcArma1', 'sorte', 'fixo', 10)$q$),
  'alvo fora da lista é recusado');
select check_(t_erro($q$insert into efeitos_item (item_id, alvo, tipo, valor) values ('F15pcArma1', 'FOR', 'dobro', 10)$q$),
  'tipo fora da lista é recusado');
select check_(t_erro($q$insert into efeitos_item (item_id, alvo, tipo, valor) values ('F15pcArma1', 'FOR', 'fixo', 0)$q$),
  'efeito de valor zero é recusado');
select check_(t_erro($q$update itens set categoria = 'item', dado_arma = null, atributo_dano = null, bonus = '' where id = 'F15npcVis1'$q$),
  'equipamento com efeitos não vira item comum');

-- ---------- dona do PC: lê e edita os efeitos do próprio equipamento ----------
select as_('f15.dona@exemplo.com');
insert into efeitos_item (item_id, alvo, tipo, valor, ordem) values
  ('F15pcArma1', 'FOR', 'fixo', 50, 0),
  ('F15pcArma1', 'dano', 'percentual', 25, 1),
  ('F15pcArma1', 'reducao_fisica', 'fixo', 1.5, 2);
select check_(
  (select count(*) from efeitos_item where item_id = 'F15pcArma1') = 3,
  'dona cria vários efeitos no próprio equipamento');
update efeitos_item set valor = 75 where item_id = 'F15pcArma1' and alvo = 'FOR';
select check_(
  (select valor from efeitos_item where item_id = 'F15pcArma1' and alvo = 'FOR') = 75,
  'dona edita efeito do próprio equipamento');
delete from efeitos_item where item_id = 'F15pcArma1' and alvo = 'reducao_fisica';
select check_(
  (select count(*) from efeitos_item where item_id = 'F15pcArma1') = 2,
  'dona apaga efeito do próprio equipamento');

-- NPC liberado: lê o efeito do equipamento visível, não o do oculto.
select check_(
  (select count(*) from efeitos_item where item_id = 'F15npcVis1') = 1,
  'jogadora lê efeito de equipamento visível de NPC liberado');
select check_(
  not exists (select 1 from efeitos_item where item_id = 'F15npcOcu1'),
  'jogadora não lê efeito de equipamento oculto de NPC liberado');
select check_(
  not exists (select 1 from efeitos_item where item_id = 'F15npcFec1'),
  'jogadora não lê efeito de NPC não liberado');
select check_(
  not exists (select 1 from efeitos_item where item_id = 'F15armazem'),
  'jogadora não lê efeito de equipamento no armazém');
-- E não edita nada de NPC (as linhas somem pela RLS; a inserção falha).
update efeitos_item set valor = 999 where item_id = 'F15npcVis1';
delete from efeitos_item where item_id = 'F15npcVis1';
select check_(t_erro($q$insert into efeitos_item (item_id, alvo, tipo, valor) values ('F15npcVis1', 'FOR', 'fixo', 10)$q$),
  'jogadora não cria efeito em equipamento de NPC');

-- ---------- outra jogadora: nada do PC alheio ----------
select as_('f15.outra@exemplo.com');
select check_(
  not exists (select 1 from efeitos_item where item_id = 'F15pcArma1'),
  'outra jogadora não lê efeito de PC alheio');
select check_(t_erro($q$insert into efeitos_item (item_id, alvo, tipo, valor) values ('F15pcArma1', 'FOR', 'fixo', 10)$q$),
  'outra jogadora não cria efeito em PC alheio');
update efeitos_item set valor = 999 where item_id = 'F15pcArma1';

select como_postgres();
select check_(
  (select valor from efeitos_item where item_id = 'F15npcVis1' and alvo = 'CON') = 300,
  'jogadora não altera nem apaga efeito de NPC');
select check_(
  not exists (select 1 from efeitos_item where item_id = 'F15pcArma1' and valor = 999),
  'outra jogadora não altera efeito de PC alheio');

-- ---------- mestre: tudo ----------
select as_('f15.mestre@exemplo.com');
select check_(
  (select count(*) from efeitos_item
   where item_id in ('F15pcArma1', 'F15npcVis1', 'F15npcOcu1', 'F15npcFec1', 'F15armazem')) = 6,
  'mestre lê os efeitos de PC, NPC e armazém');
insert into efeitos_item (item_id, alvo, tipo, valor) values ('F15npcFec1', 'AGI', 'percentual', -10);
update efeitos_item set valor = 3 where item_id = 'F15armazem';
select check_(
  (select count(*) from efeitos_item where item_id = 'F15npcFec1') = 2
  and (select valor from efeitos_item where item_id = 'F15armazem') = 3,
  'mestre cria efeito negativo e edita efeito no armazém');

-- ---------- apagar o item apaga os efeitos ----------
delete from itens where id = 'F15npcOcu1';
select como_postgres();
select check_(
  not exists (select 1 from efeitos_item where item_id = 'F15npcOcu1'),
  'apagar o equipamento apaga os efeitos');

-- ---------- limpeza ----------
delete from itens where id in ('F15pcArma1', 'F15pcItem1', 'F15npcVis1', 'F15npcOcu1', 'F15npcFec1', 'F15armazem');
delete from personagens where id in ('a1500001-0000-4000-8000-000000000001',
                                     'a1500002-0000-4000-8000-000000000002',
                                     'a1500003-0000-4000-8000-000000000003');
delete from usuarios_autorizados where email like 'f15.%@exemplo.com';
