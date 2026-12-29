-- Suíte dos arquivados (F17.1): marcar_morte_pc_com_itens, desarquivar_pc,
-- apagar_pc e a política personagens_apagar.
-- Rodar como postgres no Supabase local. Reexecutável: fixtures com ids fixos
-- e limpeza no início e no fim.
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

-- Devolve a mensagem do erro, ou nulo se não houve erro.
create or replace function msg_erro_(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return null;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return sqlerrm;
end $$;

-- ---------- cenário ----------
select como_postgres();
delete from itens where id like 'F171ITM%';
delete from personagens where id::text like 'a171%';
insert into usuarios_autorizados (email, papel) values
  ('f171.mestre@exemplo.com', 'mestre'),
  ('f171.dona@exemplo.com', 'jogador'),
  ('f171.outra@exemplo.com', 'jogador'),
  ('f171.leve@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador, ativo) values
  ('a1710001-0000-4000-8000-000000000001', 'PC',  'Dona F171',       'f171.dona@exemplo.com',  false, true),
  ('a1710002-0000-4000-8000-000000000002', 'PC',  'Outra F171',      'f171.outra@exemplo.com', false, true),
  ('a1710003-0000-4000-8000-000000000003', 'PC',  'Sem itens F171',  'f171.leve@exemplo.com',  false, true),
  ('a1710004-0000-4000-8000-000000000004', 'NPC', 'NPC F171',        null,                     true,  true),
  ('a1710005-0000-4000-8000-000000000005', 'PC',  'Antigo F171',     'f171.outra@exemplo.com', false, false);

insert into itens (id, nome, personagem_id, categoria, ativo) values
  ('F171ITM001', 'Espada F171',        'a1710001-0000-4000-8000-000000000001', 'equipamento', true),
  ('F171ITM002', 'Corda inativa F171', 'a1710001-0000-4000-8000-000000000001', 'item',        false),
  ('F171ITM003', 'Anel da outra F171', 'a1710002-0000-4000-8000-000000000002', 'equipamento', true),
  ('F171ITM004', 'Item do antigo F171','a1710005-0000-4000-8000-000000000005', 'item',        false),
  ('F171ITM005', 'Item do NPC F171',   'a1710004-0000-4000-8000-000000000004', 'item',        true);

-- ---------- jogador não faz nada disso ----------
select as_('f171.dona@exemplo.com');
select check_(msg_erro_($q$select marcar_morte_pc_com_itens('a1710001-0000-4000-8000-000000000001', 'deixar')$q$)
  like 'Somente o mestre%', 'jogadora não marca a própria morte');
select check_(msg_erro_($q$select apagar_pc('a1710005-0000-4000-8000-000000000005')$q$)
  like 'Somente o mestre%', 'jogadora não apaga PC arquivado');
select as_('f171.outra@exemplo.com');
select check_(msg_erro_($q$select desarquivar_pc('a1710005-0000-4000-8000-000000000005')$q$)
  like 'Somente o mestre%', 'jogadora não desarquiva o próprio PC');
delete from personagens where id::text like 'a171%';
select como_postgres();
select check_((select count(*) from personagens where id::text like 'a171%') = 5,
  'jogadora não apaga nenhum PC pela API');
select check_(
  not has_function_privilege('anon', 'marcar_morte_pc_com_itens(uuid, text)', 'execute')
  and not has_function_privilege('anon', 'desarquivar_pc(uuid)', 'execute')
  and not has_function_privilege('anon', 'apagar_pc(uuid)', 'execute')
  and has_function_privilege('authenticated', 'marcar_morte_pc_com_itens(uuid, text)', 'execute')
  and has_function_privilege('authenticated', 'desarquivar_pc(uuid)', 'execute')
  and has_function_privilege('authenticated', 'apagar_pc(uuid)', 'execute'),
  'só quem entrou no app chama as três funções');

-- ---------- marcar a morte ----------
select as_('f171.mestre@exemplo.com');
select check_(msg_erro_($q$select marcar_morte_pc_com_itens('a1710001-0000-4000-8000-000000000001')$q$)
  like 'Este personagem tem itens%', 'com itens, a decisão é obrigatória');
select check_(msg_erro_($q$select marcar_morte_pc_com_itens('a1710001-0000-4000-8000-000000000001', 'queimar')$q$)
  = 'Decisão inválida', 'decisão fora da lista é recusada');
select check_(msg_erro_($q$select marcar_morte_pc_com_itens('a1710004-0000-4000-8000-000000000004')$q$)
  = 'PC ativo não encontrado', 'NPC não é marcado como morto');
select check_((select ativo from personagens where id = 'a1710001-0000-4000-8000-000000000001'),
  'as recusas deixam o PC vivo');

select check_(marcar_morte_pc_com_itens('a1710001-0000-4000-8000-000000000001', 'retirar') = 2,
  'morte com devolução conta os 2 itens');
select check_(
  not (select ativo from personagens where id = 'a1710001-0000-4000-8000-000000000001')
  and (select count(*) from itens where id in ('F171ITM001', 'F171ITM002')
         and personagem_id is null and ativo and not visivel_ao_jogador) = 2,
  'PC arquivado e itens no armazém, ativos');
select check_(marcar_morte_pc_com_itens('a1710002-0000-4000-8000-000000000002', 'deixar') = 1
  and (select personagem_id from itens where id = 'F171ITM003') = 'a1710002-0000-4000-8000-000000000002',
  'morte deixando os itens: o item continua na ficha');
select check_(marcar_morte_pc_com_itens('a1710003-0000-4000-8000-000000000003') = 0,
  'sem itens, não precisa de decisão');
select check_(
  not exists (select 1 from pendencias_mestre where personagem_id::text like 'a171%' and resolvido_em is null),
  'nenhuma pendência fica aberta');
select check_(msg_erro_($q$select marcar_morte_pc_com_itens('a1710003-0000-4000-8000-000000000003')$q$)
  = 'PC ativo não encontrado', 'marcar de novo um morto falha');

-- ---------- desarquivar ----------
select desarquivar_pc('a1710002-0000-4000-8000-000000000002');
select check_((select ativo from personagens where id = 'a1710002-0000-4000-8000-000000000002'),
  'desarquivar devolve a ficha às ativas');
select check_(msg_erro_($q$select desarquivar_pc('a1710005-0000-4000-8000-000000000005')$q$)
  = 'f171.outra@exemplo.com já tem um PC ativo (Outra F171). Marque-o como morto antes.',
  'desarquivar com outro PC ativo falha e diz qual é');
select check_(msg_erro_($q$select desarquivar_pc('a1710002-0000-4000-8000-000000000002')$q$)
  = 'PC arquivado não encontrado', 'desarquivar um PC vivo falha');
select as_('f171.outra@exemplo.com');
update personagens set nome = 'Outra de volta F171' where id = 'a1710002-0000-4000-8000-000000000002';
select check_((select nome from personagens where id = 'a1710002-0000-4000-8000-000000000002') = 'Outra de volta F171',
  'a jogadora volta a editar a ficha desarquivada');

-- Pendência antiga (app anterior): desarquivar a fecha, sem mexer nos itens.
select as_('f171.mestre@exemplo.com');
select marcar_morte_pc('a1710002-0000-4000-8000-000000000002');
select desarquivar_pc('a1710002-0000-4000-8000-000000000002');
select check_(
  not exists (select 1 from pendencias_mestre where personagem_id = 'a1710002-0000-4000-8000-000000000002' and resolvido_em is null)
  and (select personagem_id from itens where id = 'F171ITM003') = 'a1710002-0000-4000-8000-000000000002',
  'desarquivar fecha a pendência antiga e deixa os itens na ficha');

-- ---------- apagar ----------
select check_(msg_erro_($q$select apagar_pc('a1710002-0000-4000-8000-000000000002')$q$)
  = 'Só dá para apagar um PC arquivado', 'apagar PC ativo falha');
delete from personagens where id = 'a1710002-0000-4000-8000-000000000002';
select check_(exists (select 1 from personagens where id = 'a1710002-0000-4000-8000-000000000002'),
  'o mestre também não apaga PC ativo direto pela API');
select check_(msg_erro_($q$select apagar_pc('a1710004-0000-4000-8000-000000000004')$q$)
  = 'Só dá para apagar um PC arquivado', 'apagar_pc não vale para NPC');

select check_(apagar_pc('a1710005-0000-4000-8000-000000000005') = 1, 'apagar conta o item devolvido');
select check_(
  not exists (select 1 from personagens where id = 'a1710005-0000-4000-8000-000000000005')
  and (select personagem_id is null and ativo from itens where id = 'F171ITM004'),
  'apagar um arquivado remove a ficha e devolve o item ao armazém');
select check_(
  not exists (select 1 from ficha_sistema where personagem_id = 'a1710005-0000-4000-8000-000000000005')
  and not exists (select 1 from atributos_personagem where personagem_id = 'a1710005-0000-4000-8000-000000000005'),
  'o resto da ficha some junto');
select check_((select personagem_id from itens where id = 'F171ITM003') = 'a1710002-0000-4000-8000-000000000002',
  'os itens das outras fichas continuam onde estavam');

-- NPC continua sendo apagado como antes.
delete from itens where id = 'F171ITM005';
delete from personagens where id = 'a1710004-0000-4000-8000-000000000004';
select check_(not exists (select 1 from personagens where id = 'a1710004-0000-4000-8000-000000000004'),
  'o mestre continua apagando NPC');

-- ---------- limpeza ----------
select como_postgres();
delete from itens where id like 'F171ITM%';
delete from personagens where id::text like 'a171%';
delete from usuarios_autorizados where email like 'f171.%@exemplo.com';
drop function msg_erro_(text);
