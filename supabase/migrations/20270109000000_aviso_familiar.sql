-- F17.10: aviso no celular quando o mestre liga um familiar ao PC de um jogador
-- (spec 5.14 e 9.3). O app chama a função notify-familiar depois de criar, ligar ou
-- passar o vínculo. As cores de energia do familiar usam as colunas da F16.11.

-- ---------- a preferência ----------

alter table preferencias_usuario
  add column notificacoes_familiar boolean not null default true;

-- ---------- quem recebe ----------

-- Igual à da F18.2, com o assunto 'familiar' e o parâmetro dele. Só o dono do PC a
-- quem p_familiar está ligado agora recebe. A assinatura muda, então a antiga sai:
-- as duas juntas deixariam ambígua a chamada das outras funções, que segue valendo.
drop function destinatarios_push(text, text);
create function destinatarios_push(
  p_assunto text, p_remetente text default null, p_familiar uuid default null)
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
      when 'familiar' then u.papel = 'jogador' and coalesce(p.notificacoes_familiar, true)
        and exists (
          select 1 from personagens f
          join personagens d on d.id = f.vinculado_a_id
          where f.id = p_familiar and d.tipo = 'PC' and d.ativo and d.dono_email = i.usuario_email)
      else false
    end
    and i.usuario_email is distinct from lower(p_remetente)
$$;

-- ---------- o que vai no aviso ----------

-- Os dois nomes, que o dono do PC já lê no app, e mais nada. Sem linha, não há a quem
-- avisar: o vínculo é com um NPC, ou já foi desfeito.
create function aviso_de_familiar(p_familiar uuid)
returns table (familiar text, personagem text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre avisa de um familiar.';
  end if;
  return query
    select f.nome, d.nome
    from personagens f
    join personagens d on d.id = f.vinculado_a_id
    where f.id = p_familiar and d.tipo = 'PC' and d.ativo;
end $$;

-- ---------- permissões (ver 20261229000000) ----------

revoke all on function destinatarios_push(text, text, uuid) from public, anon, authenticated;
revoke all on function aviso_de_familiar(uuid) from public, anon;
grant execute on function destinatarios_push(text, text, uuid) to service_role;
grant execute on function aviso_de_familiar(uuid) to authenticated, service_role;
