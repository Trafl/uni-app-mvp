-- Suíte do lembrete antes da sessão (F18.2). Rodar como postgres no Supabase local.
-- Reexecutável: tudo numa transação desfeita no fim. Casos: horas de 1 a 72, e só o
-- mestre muda; quando o lembrete existe e quando é refeito; sai uma vez só, com a
-- chave do agendador; volta se ninguém recebeu; quem desligou não recebe; o que o
-- agendador pede. O pg_cron só existe no banco `postgres`: numa cópia com outro nome,
-- os casos dele são pulados. Duas chamadas ao mesmo tempo não cabem numa transação.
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
update guias_sessao set aviso_em = null, aviso_mudanca_em = null, aviso_data = null, aviso_hora = null;

insert into usuarios_autorizados (email, papel) values
  ('f182.mestre@exemplo.com', 'mestre'),
  ('f182.liga@exemplo.com', 'jogador'),
  ('f182.desliga@exemplo.com', 'jogador');
insert into inscricoes_push (usuario_email, endpoint, chave_p256dh, chave_auth)
select e, 'https://f182.exemplo.com/' || e, 'p', 'a' from unnest(array[
  'f182.mestre@exemplo.com', 'f182.liga@exemplo.com', 'f182.desliga@exemplo.com']) e;

-- A sessão começa daqui a 30 horas, no minuto cheio.
create temp table sessao as
select 'f1820000-0000-0000-0000-000000000001'::uuid as id, m as em,
  (m at time zone 'America/Sao_Paulo')::date as d, (m at time zone 'America/Sao_Paulo')::time as h
from date_trunc('minute', now() + interval '30 hours') m;
grant select on sessao to authenticated, service_role;
create or replace function g_() returns guias_sessao language sql as $$
  select g from guias_sessao g where g.id = 'f1820000-0000-0000-0000-000000000001' $$;

-- ---------- o tempo do lembrete ----------
select as_('f182.mestre@exemplo.com');
insert into guias_sessao (id, titulo, data, hora, conteudo_md) select id, 'F182 Torre', d, h, 'segredo' from sessao;
select check_((g_()).lembrete_horas = 6, 'nasce em 6 horas');
select check_((g_()).lembrete_sai_em is null, 'sem aviso não há lembrete');
select check_(t_erro_com($q$update guias_sessao set lembrete_horas = 0 where id = (select id from sessao)$q$,
  'guias_sessao_lembrete_horas'), 'zero horas é recusado');
select check_(t_erro_com($q$update guias_sessao set lembrete_horas = 73 where id = (select id from sessao)$q$,
  'guias_sessao_lembrete_horas'), '73 horas é recusado');
select check_(t_erro_com($q$update guias_sessao set lembrete_horas = null where id = (select id from sessao)$q$,
  'null value'), 'vazio é recusado');
update guias_sessao set lembrete_horas = 1 where id = (select id from sessao);
update guias_sessao set lembrete_horas = 72 where id = (select id from sessao);
select check_((g_()).lembrete_horas = 72, 'de 1 a 72 vale');

select as_('f182.liga@exemplo.com');
update guias_sessao set lembrete_horas = 3;
select como_postgres();
select check_((g_()).lembrete_horas = 72, 'jogador não muda o tempo');

-- ---------- quando ele existe ----------
select as_('f182.mestre@exemplo.com');
select registrar_aviso_sessao(id, false, 'F182 Torre', d, h) from sessao;
select check_((g_()).lembrete_sai_em is null, 'a sessão começa em menos de 72 horas: sem lembrete');
update guias_sessao set lembrete_horas = 30 where id = (select id from sessao);
select check_((g_()).lembrete_sai_em is null, 'na hora exata já não cabe');
update guias_sessao set lembrete_horas = 6 where id = (select id from sessao);
select check_((select (g_()).lembrete_sai_em = em - interval '6 hours' from sessao),
  'mudar o tempo refaz: sai 6 horas antes, em Brasília');

-- ---------- sair, uma vez só ----------
select check_(t_erro_com($q$select * from reservar_lembretes('x')$q$, 'permission denied'), 'nem o mestre dispara o lembrete');
select check_(t_erro_com($q$select devolver_lembrete((select id from sessao), now())$q$, 'permission denied'), 'nem devolve');
select check_(t_erro_com($q$select disparar_lembretes()$q$, 'permission denied'), 'nem roda o agendador');
select check_(t_erro_com($q$select * from vault.decrypted_secrets$q$, 'permission denied'), 'nem lê a chave');
select como_postgres();
select check_(not has_function_privilege('anon', 'reservar_lembretes(text)', 'execute')
  and not has_function_privilege('anon', 'devolver_lembrete(uuid, timestamptz)', 'execute')
  and not has_function_privilege('anon', 'disparar_lembretes()', 'execute'), 'quem não entrou não chama nada');
select check_((select decrypted_secret ~ '^[0-9a-f]{64}$' from vault.decrypted_secrets where name = 'chave_do_lembrete'),
  'a chave do agendador foi sorteada');
create temp table chave as select decrypted_secret as c from vault.decrypted_secrets where name = 'chave_do_lembrete';
create temp table saiu (vez int, id uuid, titulo text, data date, hora time, lembrete_em timestamptz);
grant select on chave to service_role;
grant all on saiu to service_role;

set role service_role;
select check_(t_erro_com($q$select * from reservar_lembretes('errada')$q$, 'Chave do lembrete recusada'), 'chave errada é recusada');
select check_(t_erro_com($q$select * from reservar_lembretes(null)$q$, 'Chave do lembrete recusada'), 'sem chave também');
select check_((select count(*) from chave, reservar_lembretes(c)) = 0, 'antes da hora não sai');
reset role;
update guias_sessao set lembrete_sai_em = now() - interval '1 minute' where id = (select id from sessao);
set role service_role;
insert into saiu select 1, r.* from chave, reservar_lembretes(c) r;
select check_((select count(*) = 1 and bool_and((x.titulo, x.data, x.hora) = ('F182 Torre', s.d, s.h)) from saiu x, sessao s),
  'na hora sai, com título, data e hora');
select check_((select count(*) from chave, reservar_lembretes(c)) = 0, 'sai uma vez só');
select devolver_lembrete(id, now() - interval '1 hour') from sessao;
select check_((select count(*) from chave, reservar_lembretes(c)) = 0, 'reserva antiga não devolve');
select devolver_lembrete(id, lembrete_em) from saiu;
select check_((select count(*) from chave, reservar_lembretes(c)) = 1, 'devolvido, sai na próxima rodada');
reset role;

-- ---------- refazer ----------
select as_('f182.mestre@exemplo.com');
update guias_sessao set titulo = 'F182 Torre alta', hora = hora, lembrete_horas = 6 where id = (select id from sessao);
select check_((g_()).lembrete_em is not null, 'mudar o título não refaz');
update guias_sessao set hora = (select h + interval '1 minute' from sessao) where id = (select id from sessao);
select check_((g_()).lembrete_em is null and (g_()).lembrete_sai_em is not null, 'mudar a hora refaz');
update guias_sessao set lembrete_em = now() where id = (select id from sessao);
update guias_sessao set data = data + 1 where id = (select id from sessao);
select check_((select (g_()).lembrete_em is null and (g_()).lembrete_sai_em = em + interval '1 day 1 minute' - interval '6 hours' from sessao),
  'mudar a data refaz');
update guias_sessao set lembrete_em = now() where id = (select id from sessao);
update guias_sessao set lembrete_horas = 5 where id = (select id from sessao);
select check_((g_()).lembrete_em is null, 'mudar o tempo refaz');
select check_((g_()).aviso_mudanca_em is null, 'mudar o tempo não avisa ninguém');
update guias_sessao set lembrete_em = now() where id = (select id from sessao);
select registrar_aviso_sessao(id, true, titulo, data, hora) from guias_sessao where id = (select id from sessao);
select check_((g_()).lembrete_em is not null, 'avisar a mudança não refaz de novo');
update guias_sessao set aviso_em = null, aviso_mudanca_em = null, aviso_data = null, aviso_hora = null
  where id = (select id from sessao);
select check_((g_()).lembrete_em is null and (g_()).lembrete_sai_em is null, 'desligar o aviso cancela');
select registrar_aviso_sessao(id, false, titulo, data, hora) from guias_sessao where id = (select id from sessao);
select check_((g_()).lembrete_sai_em is not null, 'ligar de novo refaz');
select como_postgres();

-- O agendador ficou parado e a sessão já começou: não sai mais.
insert into guias_sessao (id, titulo, data, hora, aviso_em, aviso_data, aviso_hora)
select 'f1820000-0000-0000-0000-000000000002', 'F182 Ontem', d - 3, h, now(), d - 3, h from sessao;
update guias_sessao set lembrete_sai_em = now() - interval '2 days' where id = 'f1820000-0000-0000-0000-000000000002';
select check_((select count(*) from chave, reservar_lembretes(c)) = 0, 'sessão que já começou não é lembrada');

-- ---------- quem recebe ----------
select as_('f182.desliga@exemplo.com');
insert into preferencias_usuario (email) values ('f182.desliga@exemplo.com');
select check_((select notificacoes_lembrete from preferencias_usuario), 'a chave nasce ligada');
update preferencias_usuario set notificacoes_lembrete = false where email = 'f182.desliga@exemplo.com';
select como_postgres();
select check_((select array_agg(endpoint) = array['https://f182.exemplo.com/f182.liga@exemplo.com']
  from destinatarios_push('lembrete') where endpoint like 'https://f182%'),
  'só jogadores com a chave ligada; sem linha de preferência vale ligada');
select check_((select count(*) from destinatarios_push('sessao') where endpoint like 'https://f182%') = 2,
  'desligar o lembrete não desliga "Sessão marcada"');

-- ---------- o agendador ----------
do $$
declare
  v_antes bigint;
  v_pedido record;
begin
  if to_regclass('cron.job') is null then
    raise notice 'PULADO: sem pg_cron neste banco';
    return;
  end if;
  perform check_((select schedule = '*/15 * * * *' and active from cron.job where jobname = 'lembrete-sessao'),
    'agendado a cada 15 minutos');
  delete from vault.secrets where name = 'url_do_projeto';
  select count(*) into v_antes from net.http_request_queue;
  perform disparar_lembretes();
  perform check_((select count(*) from net.http_request_queue) = v_antes, 'sem lembrete na hora, não chama a função');

  update guias_sessao set lembrete_sai_em = now() where id = 'f1820000-0000-0000-0000-000000000001';
  perform check_(t_erro_com('select disparar_lembretes()', 'url_do_projeto'), 'sem o endereço do projeto, diz o que falta');
  perform vault.create_secret('http://f182.exemplo.com/', 'url_do_projeto');
  perform disparar_lembretes();
  select url, headers into v_pedido from net.http_request_queue order by id desc limit 1;
  perform check_(v_pedido.url = 'http://f182.exemplo.com/functions/v1/notify-lembrete'
    and v_pedido.headers ->> 'x-chave-lembrete' = (select c from chave), 'chama a função com a chave');
end $$;
rollback;
