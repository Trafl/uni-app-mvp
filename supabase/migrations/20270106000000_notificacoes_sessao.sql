-- F18.1: notificações como coisa própria e aviso de sessão marcada (e o popup
-- do chat com o nome, que faltava da F18.3).
--
-- O guia continua só do mestre. O jogador recebe da sessão apenas o título, a
-- data e a hora, e só das que o mestre escolheu avisar.

-- ---------- guia: data e hora opcionais, e o aviso ----------

alter table guias_sessao alter column data drop not null;

alter table guias_sessao
  -- Horário de Brasília.
  add column hora time,
  -- Quando o mestre avisou; nulo é aviso desligado.
  add column aviso_em timestamptz,
  -- Quando avisou a última mudança de data ou de hora.
  add column aviso_mudanca_em timestamptz,
  -- A data e a hora que os jogadores receberam no último aviso.
  add column aviso_data date,
  add column aviso_hora time,
  add constraint guias_sessao_hora_com_data check (hora is null or data is not null),
  add constraint guias_sessao_aviso_completo check (
    case when aviso_em is null
      then aviso_mudanca_em is null and aviso_data is null and aviso_hora is null
      else data is not null and hora is not null and aviso_data is not null and aviso_hora is not null
    end);

-- ---------- uma preferência por assunto ----------

-- notificacoes_chat já existe. Nasce ligada, como ela.
alter table preferencias_usuario
  add column notificacoes_sessao boolean not null default true;

-- ---------- registrar o aviso ----------

-- Marca a sessão como avisada, uma vez só, e devolve o que vai na notificação.
-- Quem chama é a função do servidor (notify-sessao), com o token do mestre,
-- antes de enviar: dois toques não mandam dois avisos.
-- p_titulo, p_data e p_hora são o que o mestre leu na confirmação: se o guia
-- mudou em outro aparelho, o aviso não sai com um texto que ele não viu.
create or replace function registrar_aviso_sessao(
  p_guia uuid, p_mudanca boolean, p_titulo text, p_data date, p_hora time)
returns table (titulo text, data date, hora time)
language plpgsql security definer set search_path = public as $$
declare
  g guias_sessao;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre avisa os jogadores';
  end if;
  select * into g from guias_sessao where id = p_guia for update;
  if not found then
    raise exception 'O guia não foi encontrado.';
  end if;
  if g.data is null or g.hora is null then
    raise exception 'Para avisar, preencha a data e a hora e salve.';
  end if;
  if (g.titulo, g.data, g.hora) is distinct from (p_titulo, p_data, p_hora) then
    raise exception 'O guia mudou em outro aparelho. Confira os dados e tente de novo.';
  end if;
  if (g.data + g.hora) at time zone 'America/Sao_Paulo' <= now() then
    raise exception 'Esta sessão já passou.';
  end if;

  if p_mudanca then
    if g.aviso_em is null then
      raise exception 'O aviso desta sessão está desligado.';
    end if;
    if g.aviso_data = g.data and g.aviso_hora = g.hora then
      raise exception 'Os jogadores já foram avisados desta data.';
    end if;
    update guias_sessao
      set aviso_mudanca_em = now(), aviso_data = g.data, aviso_hora = g.hora
      where id = p_guia;
  else
    if g.aviso_em is not null then
      raise exception 'Os jogadores já foram avisados desta sessão.';
    end if;
    update guias_sessao
      set aviso_em = now(), aviso_mudanca_em = null, aviso_data = g.data, aviso_hora = g.hora
      where id = p_guia;
  end if;

  return query select g.titulo, g.data, g.hora;
end $$;

-- ---------- cartão "Próxima sessão" ----------

-- A próxima sessão avisada, até o fim do dia dela (horário de Brasília). Só os
-- três dados: o jogador não lê guias_sessao. `stable`, para o app chamar por GET
-- e o cartão abrir sem rede.
create or replace function proxima_sessao()
returns table (titulo text, data date, hora time)
language sql stable security definer set search_path = public as $$
  select g.titulo, g.data, g.hora
  from guias_sessao g
  where g.aviso_em is not null
    and g.data >= (now() at time zone 'America/Sao_Paulo')::date
    and exists (select 1 from usuarios_autorizados u where u.email = email_atual())
  order by g.data, g.hora, g.criado_em
  limit 1
$$;

-- ---------- quem recebe, e o nome de quem fala (só o servidor) ----------

-- Os aparelhos que recebem um assunto. Sem linha de preferências, vale ligado.
-- A sessão vai só para jogadores; do chat, sai quem enviou.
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
      else false
    end
    and i.usuario_email is distinct from lower(p_remetente)
$$;

-- O nome de quem fala no chat, com a mesma regra de src/features/chat/identidade.ts:
-- o PC vivo; sem ele, o último criado. Nulo para quem nunca criou personagem.
create or replace function autor_do_chat(p_email text)
returns table (mestre boolean, nome text)
language sql stable security definer set search_path = public as $$
  select u.papel = 'mestre',
    case when u.papel = 'mestre' then null else (
      select p.nome from personagens p
      where p.tipo = 'PC' and p.dono_email = u.email
      order by p.ativo desc, p.criado_em desc
      limit 1) end
  from usuarios_autorizados u
  where u.email = lower(p_email)
$$;

-- ---------- permissões (ver 20261229000000) ----------

revoke all on function registrar_aviso_sessao(uuid, boolean, text, date, time) from public, anon;
revoke all on function proxima_sessao() from public, anon;
grant execute on function registrar_aviso_sessao(uuid, boolean, text, date, time) to authenticated, service_role;
grant execute on function proxima_sessao() to authenticated, service_role;

-- Endereço de aparelho e nome por e-mail: nem quem entrou no app chama.
revoke all on function destinatarios_push(text, text) from public, anon, authenticated;
revoke all on function autor_do_chat(text) from public, anon, authenticated;
grant execute on function destinatarios_push(text, text) to service_role;
grant execute on function autor_do_chat(text) to service_role;
