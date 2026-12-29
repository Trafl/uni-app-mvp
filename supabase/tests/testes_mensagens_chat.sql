-- Suíte das mensagens do chat guardadas por 12 horas (F21.2). Rodar como postgres
-- no Supabase local. Tudo numa transação desfeita no fim. Casos: mestre, jogador,
-- jogador só com personagem morto, jogador sem personagem, quem não é da mesa e
-- quem não entrou; NPC liberado ou não nunca fala; vencidas; o que o app não pode.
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

-- O erro precisa ser o esperado, e não outro qualquer.
create or replace function t_erro_com(p_sql text, p_trecho text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return position(p_trecho in sqlerrm) > 0;
end $$;

begin;
select como_postgres();
delete from mensagens_chat;
insert into usuarios_autorizados (email, papel) values
  ('f212.mestre@exemplo.com', 'mestre'),
  ('f212.viva@exemplo.com', 'jogador'),
  ('f212.morta@exemplo.com', 'jogador'),
  ('f212.nova@exemplo.com', 'jogador');
insert into personagens (id, tipo, nome, dono_email, ativo, criado_em) values
  ('f2120000-0000-0000-0000-000000000001', 'PC', 'F212 Antiga', 'f212.viva@exemplo.com', false, now()),
  ('f2120000-0000-0000-0000-000000000002', 'PC', 'F212 Viva', 'f212.viva@exemplo.com', true, now() - interval '1 day'),
  ('f2120000-0000-0000-0000-000000000003', 'PC', 'F212 Última', 'f212.morta@exemplo.com', false, now());
insert into personagens (tipo, nome, liberado_ao_jogador) values
  ('NPC', 'F212 NPC liberado', true), ('NPC', 'F212 NPC escondido', false);

-- ---------- quem fala sai do login ----------
select as_('f212.viva@exemplo.com');
select check_((select autor = 'f2120000-0000-0000-0000-000000000002' and nome = 'F212 Viva' and not morto and texto = 'Oi, mesa'
  from enviar_mensagem_chat('f2121111-0000-0000-0000-000000000001', E'  Oi, mesa \n')), 'jogador fala com o PC vivo, sem espaço sobrando');
select as_('f212.morta@exemplo.com');
select check_((select nome = 'F212 Última' and morto
  from enviar_mensagem_chat('f2121111-0000-0000-0000-000000000002', 'Morri')), 'sem PC vivo, fala com o último, como morto');
select as_('f212.mestre@exemplo.com');
select check_((select autor = 'mestre' and nome = 'Mestre' and not morto
  from enviar_mensagem_chat('f2121111-0000-0000-0000-000000000003', 'Rolem')), 'o mestre fala como Mestre, e não como NPC');
select as_('f212.nova@exemplo.com');
select check_(t_erro_com($q$select enviar_mensagem_chat(gen_random_uuid(), 'Oi')$q$, 'Crie seu personagem'), 'sem personagem não escreve');
select as_('f212.fora@exemplo.com');
select check_(t_erro_com($q$select enviar_mensagem_chat(gen_random_uuid(), 'Oi')$q$, 'Acesso negado'), 'quem não é da mesa não escreve');

-- ---------- limites ----------
select as_('f212.viva@exemplo.com');
select check_(t_erro_com($q$select enviar_mensagem_chat(gen_random_uuid(), E' \n ')$q$, 'mensagens_chat_texto'), 'mensagem vazia não entra');
select check_(t_erro_com($q$select enviar_mensagem_chat(gen_random_uuid(), repeat('a', 501))$q$, 'mensagens_chat_texto'), 'mais de 500 letras não entra');
select check_(t_erro_com($q$select enviar_mensagem_chat('f2121111-0000-0000-0000-000000000003', 'Troca')$q$, 'duplicate key'), 'não troca a mensagem de outro');

-- ---------- quem lê ----------
select check_((select count(*) = 3 from mensagens_chat), 'jogador lê as três');
select as_('f212.nova@exemplo.com');
select check_((select count(*) = 3 from mensagens_chat), 'jogador sem personagem também lê');
select as_('f212.mestre@exemplo.com');
select check_((select count(*) = 3 from mensagens_chat), 'mestre lê as três');
select check_((select bool_and(to_jsonb(m)::text not like '%@%') from mensagens_chat m), 'nenhum e-mail sai');
select as_('f212.fora@exemplo.com');
select check_((select count(*) = 0 from mensagens_chat), 'quem não é da mesa não lê');

-- ---------- o app só lê; nem o mestre grava ou apaga direto ----------
select as_('f212.mestre@exemplo.com');
select check_(t_erro_com($q$insert into mensagens_chat (id, autor, nome, texto) values (gen_random_uuid(), 'x', 'x', 'x')$q$, 'permission denied'), 'não grava direto');
select check_(t_erro_com($q$update mensagens_chat set texto = 'x'$q$, 'permission denied'), 'não edita');
select check_(t_erro_com($q$delete from mensagens_chat$q$, 'permission denied'), 'não apaga');
select check_(t_erro_com($q$select apagar_mensagens_chat_vencidas()$q$, 'permission denied'), 'não chama a limpeza');
select como_postgres();
select check_(not has_table_privilege('anon', 'mensagens_chat', 'select')
  and not has_function_privilege('anon', 'enviar_mensagem_chat(uuid, text)', 'execute'), 'quem não entrou não lê nem escreve');

-- ---------- 12 horas ----------
update mensagens_chat set em = now() - interval '12 hours' where id = 'f2121111-0000-0000-0000-000000000001';
update mensagens_chat set em = now() - interval '11 hours' where id = 'f2121111-0000-0000-0000-000000000002';
select as_('f212.viva@exemplo.com');
select check_((select array_agg(texto order by texto) = array['Morri', 'Rolem'] from mensagens_chat), 'a vencida não é lida, mesmo antes da limpeza');
select como_postgres();
select apagar_mensagens_chat_vencidas();
select check_((select count(*) = 2 from mensagens_chat), 'a limpeza apaga só a vencida');
select check_((select count(*) = 1 from cron.job where jobname = 'limpeza-chat' and active), 'a limpeza está agendada');
rollback;
