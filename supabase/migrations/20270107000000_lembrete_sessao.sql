-- F18.2: lembrete automático antes da sessão, no tempo que o mestre escolher.
--
-- O caminho: a cada 15 minutos o pg_cron roda disparar_lembretes(). Havendo
-- lembrete na hora, ela chama por HTTP (pg_net) a função notify-lembrete, que
-- reserva os lembretes, envia e devolve os que não conseguiu enviar.
--
-- Passo de fora, uma vez por banco: guardar no Vault o endereço do projeto, com o
-- nome 'url_do_projeto' (README, "Lembrete da sessão"). Sem ele nada sai, e o erro
-- fica em cron.job_run_details.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- ---------- guia: o tempo do lembrete e quando ele sai ----------

alter table guias_sessao
  -- Horas antes da sessão, escolhidas pelo mestre.
  add column lembrete_horas smallint not null default 6
    constraint guias_sessao_lembrete_horas check (lembrete_horas between 1 and 72),
  -- Quando o lembrete deve sair; nulo é sem lembrete. Só o trigger escreve.
  add column lembrete_sai_em timestamptz,
  -- Quando saiu; nulo é ainda não.
  add column lembrete_em timestamptz;

-- Refaz o lembrete quando muda a data, a hora, o tempo, ou o aviso liga ou
-- desliga. A hora do lembrete que já tinha passado nesse momento não vale: a
-- sessão começa em menos tempo do que o mestre escolheu.
create or replace function refazer_lembrete_sessao() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE'
    and (new.data, new.hora, new.lembrete_horas, new.aviso_em is null)
      is not distinct from (old.data, old.hora, old.lembrete_horas, old.aviso_em is null) then
    return new;
  end if;
  new.lembrete_em := null;
  new.lembrete_sai_em := null;
  if new.aviso_em is not null then
    new.lembrete_sai_em :=
      (new.data + new.hora) at time zone 'America/Sao_Paulo' - make_interval(hours => new.lembrete_horas);
    if new.lembrete_sai_em <= now() then
      new.lembrete_sai_em := null;
    end if;
  end if;
  return new;
end $$;

create trigger guias_sessao_lembrete before insert or update on guias_sessao
  for each row execute function refazer_lembrete_sessao();

-- As sessões avisadas antes desta migração também ganham o lembrete.
update guias_sessao
  set lembrete_sai_em = (data + hora) at time zone 'America/Sao_Paulo' - make_interval(hours => lembrete_horas)
  where aviso_em is not null
    and (data + hora) at time zone 'America/Sao_Paulo' - make_interval(hours => lembrete_horas) > now();

-- ---------- a preferência e quem recebe ----------

alter table preferencias_usuario
  add column notificacoes_lembrete boolean not null default true;

-- Igual à da F18.1, com o assunto 'lembrete'.
create or replace function destinatarios_push(p_assunto text, p_remetente text default null)
returns table (id uuid, endpoint text, chave_p256dh text, chave_auth text)
language sql stable security definer set search_path = public as $$
  select i.id, i.endpoint, i.chave_p256dh, i.chave_auth
  from inscricoes_push i
  join usuarios_autorizados u on u.email = i.usuario_email
  left join preferencias_usuario p on p.email = i.usuario_email
  where case p_assunto
      when 'chat' then coalesce(p.notificacoes_chat, true)
      when 'sessao' then u.papel = 'jogador' and coalesce(p.notificacoes_sessao, true)
      when 'lembrete' then u.papel = 'jogador' and coalesce(p.notificacoes_lembrete, true)
      else false
    end
    and i.usuario_email is distinct from lower(p_remetente)
$$;

-- ---------- a chave do agendador ----------

-- O agendador não tem pessoa logada. A chave é sorteada aqui, fica no Vault e só
-- serve para pedir os lembretes: nenhuma chave do projeto passa pela fila do pg_net.
select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'chave_do_lembrete',
  'F18.2: o agendador mostra esta chave à função notify-lembrete.')
where not exists (select 1 from vault.secrets where name = 'chave_do_lembrete');

-- ---------- reservar e devolver (só o servidor) ----------

-- Marca como enviados os lembretes da hora e devolve o que vai na notificação.
-- A marca vem antes do envio: numa segunda chamada ao mesmo tempo, o banco espera a
-- primeira terminar e já não os encontra.
create or replace function reservar_lembretes(p_chave text)
returns table (id uuid, titulo text, data date, hora time, lembrete_em timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not exists (
    select 1 from vault.decrypted_secrets s
    where s.name = 'chave_do_lembrete' and s.decrypted_secret = p_chave) then
    raise exception 'Chave do lembrete recusada.' using errcode = '42501';
  end if;
  return query
    update guias_sessao g set lembrete_em = now()
    where g.lembrete_em is null
      and g.lembrete_sai_em <= now()
      and (g.data + g.hora) at time zone 'America/Sao_Paulo' > now()
    returning g.id, g.titulo, g.data, g.hora, g.lembrete_em;
end $$;

-- Nenhum aparelho recebeu: o lembrete volta para a próxima rodada. A hora da
-- reserva impede de devolver um lembrete que o mestre já refez.
create or replace function devolver_lembrete(p_guia uuid, p_reservado_em timestamptz) returns void
language sql security definer set search_path = public as $$
  update guias_sessao set lembrete_em = null where id = p_guia and lembrete_em = p_reservado_em
$$;

-- ---------- o agendador ----------

create or replace function disparar_lembretes() returns void
language plpgsql set search_path = public as $$
declare
  v_url text;
begin
  -- O pg_cron não limpa o próprio histórico.
  delete from cron.job_run_details
    where end_time < now() - interval '7 days'
      and jobid in (select jobid from cron.job where jobname = 'lembrete-sessao');

  if not exists (
    select 1 from guias_sessao
    where lembrete_em is null
      and lembrete_sai_em <= now()
      and (data + hora) at time zone 'America/Sao_Paulo' > now()) then
    return;
  end if;

  select rtrim(decrypted_secret, '/') into v_url from vault.decrypted_secrets where name = 'url_do_projeto';
  if v_url is null then
    raise exception 'Falta o segredo url_do_projeto no Vault: o lembrete da sessão não sai.';
  end if;
  perform net.http_post(
    url := v_url || '/functions/v1/notify-lembrete',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-chave-lembrete', (select decrypted_secret from vault.decrypted_secrets where name = 'chave_do_lembrete')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
end $$;

select cron.schedule('lembrete-sessao', '*/15 * * * *', 'select public.disparar_lembretes()');

-- ---------- permissões (ver 20261229000000) ----------

revoke all on function refazer_lembrete_sessao() from public, anon, authenticated;
revoke all on function disparar_lembretes() from public, anon, authenticated;
revoke all on function reservar_lembretes(text) from public, anon, authenticated;
revoke all on function devolver_lembrete(uuid, timestamptz) from public, anon, authenticated;
grant execute on function reservar_lembretes(text) to service_role;
grant execute on function devolver_lembrete(uuid, timestamptz) to service_role;
