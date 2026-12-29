-- Suíte de apagar itens (F17.5): devolver_item e a política itens_apagar.
-- Rodar como postgres no Supabase local. Reexecutável: fixtures com ids fixos
-- e limpeza no início e no fim. Casos: a dona devolve só o próprio item e com a
-- ficha ativa, pega de volta pelo ID e não apaga de vez pela API; outra
-- jogadora, dono de ficha arquivada, mestre e quem não entrou; o mestre apaga.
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
delete from itens where id like 'F175ITM%';
insert into usuarios_autorizados (email, papel) values
  ('f175.mestre@exemplo.com', 'mestre'),
  ('f175.dona@exemplo.com', 'jogador'),
  ('f175.outra@exemplo.com', 'jogador'),
  ('f175.morto@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador, ativo) values
  ('a1750001-0000-4000-8000-000000000001', 'PC',  'PC da Dona F175',      'f175.dona@exemplo.com',  false, true),
  ('a1750002-0000-4000-8000-000000000002', 'PC',  'PC da Outra F175',     'f175.outra@exemplo.com', false, true),
  ('a1750003-0000-4000-8000-000000000003', 'PC',  'PC Arquivado F175',    'f175.morto@exemplo.com', false, false),
  ('a1750004-0000-4000-8000-000000000004', 'NPC', 'NPC Liberado F175',    null,                     true,  true)
on conflict (id) do nothing;

insert into itens (id, nome, personagem_id, categoria, ativo, visivel_ao_jogador) values
  ('F175ITM001', 'Espada F175',        'a1750001-0000-4000-8000-000000000001', 'equipamento', true,  false),
  ('F175ITM002', 'Corda inativa F175', 'a1750001-0000-4000-8000-000000000001', 'item',        false, false),
  ('F175ITM003', 'Item da outra F175', 'a1750002-0000-4000-8000-000000000002', 'item',        true,  false),
  ('F175ITM004', 'Item do morto F175', 'a1750003-0000-4000-8000-000000000003', 'item',        true,  false),
  ('F175ITM005', 'Item do NPC F175',   'a1750004-0000-4000-8000-000000000004', 'item',        true,  true),
  ('F175ITM006', 'Item guardado F175', null,                                   'item',        true,  false);
insert into efeitos_item (item_id, alvo, tipo, valor) values ('F175ITM001', 'CON', 'fixo', 300);

-- ---------- jogadora não apaga de vez pela API ----------
select as_('f175.dona@exemplo.com');
delete from itens where id like 'F175ITM%';
select como_postgres();
select check_(
  (select count(*) from itens where id like 'F175ITM%') = 6,
  'jogadora não apaga de vez nenhum item, nem o da própria ficha');

-- ---------- devolver: só o próprio item ----------
select as_('f175.dona@exemplo.com');
select check_(t_erro($q$select devolver_item('F175ITM003')$q$), 'dona não devolve item de PC alheio');
select check_(t_erro($q$select devolver_item('F175ITM004')$q$), 'dona não devolve item de ficha arquivada alheia');
select check_(t_erro($q$select devolver_item('F175ITM005')$q$), 'dona não devolve item visível de NPC');
select check_(t_erro($q$select devolver_item('F175ITM006')$q$), 'dona não devolve item que já está no armazém');
select check_(t_erro($q$select devolver_item('F175ITM999')$q$), 'item que não existe é recusado');
select devolver_item('F175ITM001');
select devolver_item('F175ITM002');
select check_(
  not exists (select 1 from itens where id in ('F175ITM001', 'F175ITM002')),
  'item devolvido some da vista da dona');
select check_(t_erro($q$select devolver_item('F175ITM001')$q$), 'devolver o mesmo item de novo falha');

select como_postgres();
select check_(
  (select count(*) from itens where id in ('F175ITM001', 'F175ITM002')
     and personagem_id is null and ativo and not visivel_ao_jogador) = 2,
  'item devolvido fica no armazém, ativo, mesmo se estava inativo na ficha');
select check_(
  (select count(*) from efeitos_item where item_id = 'F175ITM001') = 1,
  'os efeitos do equipamento continuam com ele no armazém');
select check_(
  (select personagem_id from itens where id = 'F175ITM003') = 'a1750002-0000-4000-8000-000000000002'
  and (select personagem_id from itens where id = 'F175ITM004') = 'a1750003-0000-4000-8000-000000000003'
  and (select personagem_id from itens where id = 'F175ITM005') = 'a1750004-0000-4000-8000-000000000004',
  'os itens dos outros continuam onde estavam');

-- ---------- pegar de volta pelo ID ----------
select as_('f175.dona@exemplo.com');
select reivindicar_item('F175ITM001', 'a1750001-0000-4000-8000-000000000001');
select check_(
  (select personagem_id from itens where id = 'F175ITM001') = 'a1750001-0000-4000-8000-000000000001',
  'dona pega o item de volta pelo ID');

-- ---------- ficha arquivada ----------
select as_('f175.morto@exemplo.com');
select check_(t_erro($q$select devolver_item('F175ITM004')$q$), 'dono de ficha arquivada não devolve item');
delete from itens where id = 'F175ITM004';
select como_postgres();
select check_(
  exists (select 1 from itens where id = 'F175ITM004'),
  'dono de ficha arquivada não apaga item de vez');

-- ---------- quem não entrou ----------
select check_(
  not has_function_privilege('anon', 'devolver_item(text)', 'execute')
  and has_function_privilege('authenticated', 'devolver_item(text)', 'execute'),
  'só quem entrou no app chama devolver_item');

-- ---------- mestre: retira da ficha e apaga de vez ----------
select as_('f175.mestre@exemplo.com');
select check_(t_erro($q$select devolver_item('F175ITM003')$q$), 'mestre não usa devolver_item em ficha alheia (usa retirar_item)');
select check_(
  exists (select 1 from itens where id = 'F175ITM002' and personagem_id is null),
  'mestre vê no armazém o item devolvido');
select retirar_item('F175ITM001');
delete from itens where id in ('F175ITM001', 'F175ITM002');
select como_postgres();
select check_(
  not exists (select 1 from itens where id in ('F175ITM001', 'F175ITM002')),
  'mestre apaga item de vez no armazém');
select check_(
  not exists (select 1 from efeitos_item where item_id = 'F175ITM001'),
  'apagar de vez leva os efeitos junto');
select as_('f175.dona@exemplo.com');
select check_(
  t_erro($q$select reivindicar_item('F175ITM002', 'a1750001-0000-4000-8000-000000000001')$q$),
  'item apagado de vez não volta pelo ID');

-- ---------- limpeza ----------
select como_postgres();
delete from itens where id like 'F175ITM%';
delete from personagens where id in ('a1750001-0000-4000-8000-000000000001',
                                     'a1750002-0000-4000-8000-000000000002',
                                     'a1750003-0000-4000-8000-000000000003',
                                     'a1750004-0000-4000-8000-000000000004');
delete from usuarios_autorizados where email like 'f175.%@exemplo.com';
