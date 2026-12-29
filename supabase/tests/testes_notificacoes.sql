-- Suíte das notificações e do aviso de sessão (F18.1). Rodar como postgres no
-- Supabase local. Reexecutável: fixtures com e-mails e títulos fixos, limpeza no
-- início e no fim. Casos: guia com e sem data; só o mestre avisa, uma vez só; o
-- jogador recebe da sessão apenas título, data e hora, e não lê o guia; cada um
-- mexe só na própria preferência; quem desligou o assunto não recebe; o nome de
-- quem fala no chat; o que é só do servidor.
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

-- Tudo dentro de uma transação desfeita no fim: outros guias avisados do banco
-- local não entram na conta, e nada do que é do dono muda.
begin;
select como_postgres();
update guias_sessao set aviso_em = null, aviso_mudanca_em = null, aviso_data = null, aviso_hora = null;

insert into usuarios_autorizados (email, papel) values
  ('f181.mestre@exemplo.com', 'mestre'),
  ('f181.viva@exemplo.com', 'jogador'),
  ('f181.morta@exemplo.com', 'jogador'),
  ('f181.nova@exemplo.com', 'jogador');
insert into inscricoes_push (usuario_email, endpoint, chave_p256dh, chave_auth)
select e, 'https://f181.exemplo.com/' || e, 'p', 'a' from unnest(array[
  'f181.mestre@exemplo.com', 'f181.viva@exemplo.com', 'f181.morta@exemplo.com', 'f181.nova@exemplo.com']) e;
insert into personagens (tipo, nome, dono_email, ativo, criado_em) values
  ('PC', 'F181 Velha', 'f181.viva@exemplo.com', false, now()),
  ('PC', 'F181 Viva', 'f181.viva@exemplo.com', true, now() - interval '9 days'),
  ('PC', 'F181 Primeira', 'f181.morta@exemplo.com', false, now() - interval '9 days'),
  ('PC', 'F181 Última', 'f181.morta@exemplo.com', false, now() - interval '1 day');

create temp table hoje as select (now() at time zone 'America/Sao_Paulo')::date as d;
grant select on hoje to authenticated;

-- ---------- guia com data e hora opcionais ----------
select as_('f181.mestre@exemplo.com');
insert into guias_sessao (id, titulo, conteudo_md) values
  ('f1810000-0000-0000-0000-000000000001', 'F181 Ideias', 'segredo');
select check_(true, 'guia sem data salva');
select check_(t_erro_com($q$insert into guias_sessao (titulo, hora) values ('F181 só hora', '20:00')$q$,
  'guias_sessao_hora_com_data'), 'hora sem data é recusada');
insert into guias_sessao (id, titulo, data, hora, conteudo_md)
select 'f1810000-0000-0000-0000-000000000002', 'F181 Torre', d + 5, '20:00', 'segredo' from hoje;
insert into guias_sessao (id, titulo, data, hora)
select 'f1810000-0000-0000-0000-000000000003', 'F181 Ontem', d - 1, '20:00' from hoje;

-- ---------- registrar o aviso ----------
select check_(t_erro_com($q$select registrar_aviso_sessao('f1810000-0000-0000-0000-000000000001', false, 'F181 Ideias', null, null)$q$,
  'preencha a data e a hora'), 'sem data não avisa');
select check_(t_erro_com($q$select registrar_aviso_sessao('f1810000-0000-0000-0000-000000000003', false, 'F181 Ontem', (select d - 1 from hoje), '20:00')$q$,
  'já passou'), 'sessão que passou não avisa');
select check_(t_erro_com($q$select registrar_aviso_sessao('f1810000-0000-0000-0000-000000000002', false, 'F181 Outro título', (select d + 5 from hoje), '20:00')$q$,
  'mudou em outro aparelho'), 'texto diferente do confirmado não sai');
select check_(t_erro_com($q$select registrar_aviso_sessao('f1810000-0000-0000-0000-000000000002', true, 'F181 Torre', (select d + 5 from hoje), '20:00')$q$,
  'está desligado'), 'sem aviso não há mudança a avisar');

select as_('f181.viva@exemplo.com');
select check_(not exists (select 1 from proxima_sessao()), 'sessão não avisada não aparece para o jogador');
select check_(t_erro_com($q$select registrar_aviso_sessao('f1810000-0000-0000-0000-000000000002', false, 'F181 Torre', (select d + 5 from hoje), '20:00')$q$,
  'Somente o mestre'), 'jogador não dispara o aviso');

select as_('f181.mestre@exemplo.com');
select check_((select (r.titulo, r.data, r.hora) = ('F181 Torre', d + 5, '20:00'::time)
  from hoje, registrar_aviso_sessao('f1810000-0000-0000-0000-000000000002', false, 'F181 Torre', (select d + 5 from hoje), '20:00') r),
  'mestre avisa, e a função devolve título, data e hora');
select check_((select aviso_em is not null and aviso_data = data and aviso_hora = hora and aviso_mudanca_em is null
  from guias_sessao where id = 'f1810000-0000-0000-0000-000000000002'), 'o guia guarda quando avisou');
select check_(t_erro_com($q$select registrar_aviso_sessao('f1810000-0000-0000-0000-000000000002', false, 'F181 Torre', (select d + 5 from hoje), '20:00')$q$,
  'já foram avisados'), 'não avisa duas vezes');
select check_(t_erro_com($q$select registrar_aviso_sessao('f1810000-0000-0000-0000-000000000002', true, 'F181 Torre', (select d + 5 from hoje), '20:00')$q$,
  'já foram avisados'), 'sem mudança não há o que avisar');
select check_(t_erro_com($q$update guias_sessao set hora = null where id = 'f1810000-0000-0000-0000-000000000002'$q$,
  'guias_sessao_aviso_completo'), 'sessão avisada não fica sem hora com o aviso ligado');

-- ---------- cartão do jogador ----------
select as_('f181.viva@exemplo.com');
select check_((select array_agg(k order by k) = array['data', 'hora', 'titulo']
  from proxima_sessao() s, jsonb_object_keys(to_jsonb(s)) k), 'a função devolve só título, data e hora');
select check_((select titulo from proxima_sessao()) = 'F181 Torre', 'jogador vê a sessão avisada');
select check_((select count(*) from guias_sessao) = 0, 'jogador não lê o guia');
update guias_sessao set titulo = 'x' where id = 'f1810000-0000-0000-0000-000000000002';

select as_('f181.mestre@exemplo.com');
select check_((select titulo from guias_sessao where id = 'f1810000-0000-0000-0000-000000000002') = 'F181 Torre',
  'jogador não muda o guia');
update guias_sessao set data = (select d + 6 from hoje), hora = '19:00' where id = 'f1810000-0000-0000-0000-000000000002';
select check_((select s.data = d + 6 and s.hora = '19:00' from proxima_sessao() s, hoje),
  'o cartão mostra a data nova assim que o mestre salva');
select check_((select count(*) from registrar_aviso_sessao('f1810000-0000-0000-0000-000000000002', true, 'F181 Torre', (select d + 6 from hoje), '19:00')) = 1,
  'mestre avisa a mudança');
select check_((select aviso_em is not null and aviso_mudanca_em is not null and aviso_data = data and aviso_hora = hora
  from guias_sessao where id = 'f1810000-0000-0000-0000-000000000002'), 'o guia guarda a data avisada por último');

-- A mais próxima ganha, e a de hoje fica até o fim do dia, mesmo depois da hora.
insert into guias_sessao (titulo, data, hora, aviso_em, aviso_data, aviso_hora)
select 'F181 Hoje', d, '00:00', now(), d, '00:00' from hoje;
insert into guias_sessao (titulo, data, hora, aviso_em, aviso_data, aviso_hora)
select 'F181 Ontem avisada', d - 1, '23:59', now(), d - 1, '23:59' from hoje;
select check_((select titulo from proxima_sessao()) = 'F181 Hoje', 'a de hoje fica até o fim do dia; a de ontem não aparece');

select as_('f181.estranho@exemplo.com');
select check_(not exists (select 1 from proxima_sessao()), 'conta não cadastrada não vê a sessão');

-- ---------- preferências ----------
select as_('f181.viva@exemplo.com');
insert into preferencias_usuario (email) values ('f181.viva@exemplo.com');
select check_((select notificacoes_chat and notificacoes_sessao from preferencias_usuario), 'as chaves nascem ligadas');
update preferencias_usuario set notificacoes_sessao = false where email = 'f181.viva@exemplo.com';
select as_('f181.morta@exemplo.com');
update preferencias_usuario set notificacoes_sessao = true where email = 'f181.viva@exemplo.com';
select check_((select count(*) from preferencias_usuario) = 0, 'jogador não lê a preferência alheia');
select check_(t_erro_com($q$insert into preferencias_usuario (email, notificacoes_chat) values ('f181.nova@exemplo.com', false)$q$,
  'row-level security'), 'jogador não cria preferência em nome alheio');
insert into preferencias_usuario (email, notificacoes_chat) values ('f181.morta@exemplo.com', false);

-- ---------- só o servidor ----------
select check_(t_erro_com($q$select * from destinatarios_push('chat')$q$, 'permission denied'), 'jogador não lista os aparelhos');
select check_(t_erro_com($q$select * from autor_do_chat('f181.viva@exemplo.com')$q$, 'permission denied'), 'jogador não acha nome por e-mail');
select as_('f181.mestre@exemplo.com');
select check_(t_erro_com($q$select * from destinatarios_push('sessao')$q$, 'permission denied'), 'nem o mestre lista os aparelhos');
select como_postgres();
select check_(not has_function_privilege('anon', 'proxima_sessao()', 'execute')
  and not has_function_privilege('anon', 'registrar_aviso_sessao(uuid, boolean, text, date, time)', 'execute')
  and not has_function_privilege('anon', 'destinatarios_push(text, text, uuid)', 'execute')
  and not has_function_privilege('anon', 'autor_do_chat(text)', 'execute'), 'quem não entrou não chama nada');

set role service_role;
select check_((select array_agg(endpoint order by endpoint) = array[
  'https://f181.exemplo.com/f181.morta@exemplo.com', 'https://f181.exemplo.com/f181.nova@exemplo.com']
  from destinatarios_push('sessao') where endpoint like 'https://f181%'),
  'sessão: só jogadores com a chave ligada; sem linha de preferência vale ligada');
select check_((select array_agg(endpoint order by endpoint) = array[
  'https://f181.exemplo.com/f181.mestre@exemplo.com', 'https://f181.exemplo.com/f181.viva@exemplo.com']
  from destinatarios_push('chat', 'F181.nova@exemplo.com') where endpoint like 'https://f181%'),
  'chat: sem quem enviou e sem quem desligou; o mestre recebe');
select check_(not exists (select 1 from destinatarios_push('outro')), 'assunto desconhecido não vai a ninguém');
select check_((select nome from autor_do_chat('F181.viva@exemplo.com')) = 'F181 Viva', 'chat: fala com o PC vivo');
select check_((select nome from autor_do_chat('f181.morta@exemplo.com')) = 'F181 Última', 'chat: sem vivo, o último personagem');
select check_((select nome is null and not mestre from autor_do_chat('f181.nova@exemplo.com')), 'chat: sem personagem, sem nome');
select check_((select mestre from autor_do_chat('f181.mestre@exemplo.com')), 'chat: o mestre');
reset role;
rollback;
