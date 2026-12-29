-- F21.2: as mensagens do chat ficam no servidor por 12 horas, para quem estava com
-- o app fechado ou sem conexão recebê-las ao abrir (decisão do dono, 29/12/2026).
-- O tempo real continua pelo canal 'mesa-chat'; a tabela é só passagem, e
-- o histórico de 2 dias fica no aparelho.

create table mensagens_chat (
  -- Vem do aparelho de quem envia: é por ele que o tempo real e a busca não se repetem.
  id uuid primary key,
  -- Id do personagem, ou 'mestre'. Nunca o e-mail: a mesa inteira lê esta tabela.
  autor text not null,
  nome text not null,
  morto boolean not null default false,
  texto text not null constraint mensagens_chat_texto check (char_length(texto) between 1 and 500),
  em timestamptz not null default now()
);
create index mensagens_chat_em on mensagens_chat (em);

alter table mensagens_chat enable row level security;

-- A vencida some na hora, mesmo antes de a limpeza passar.
create policy mensagens_chat_ler on mensagens_chat for select to authenticated
  using (em > now() - interval '12 hours'
         and exists (select 1 from usuarios_autorizados u where u.email = email_atual()));

-- Quem fala sai do login, com a mesma regra de src/features/chat/identidade.ts:
-- ninguém escreve em nome de outro.
create or replace function enviar_mensagem_chat(p_id uuid, p_texto text)
returns mensagens_chat
language plpgsql security definer set search_path = public as $$
declare
  v_papel text;
  v_pc record;
  v_mensagem mensagens_chat;
begin
  select u.papel into v_papel from usuarios_autorizados u where u.email = email_atual();
  if v_papel is null then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;

  v_mensagem.id := p_id;
  v_mensagem.texto := btrim(p_texto, E' \t\r\n');
  v_mensagem.em := now();
  if v_papel = 'mestre' then
    v_mensagem.autor := 'mestre';
    v_mensagem.nome := 'Mestre';
    v_mensagem.morto := false;
  else
    select p.id, p.nome, p.ativo into v_pc
    from personagens p
    where p.tipo = 'PC' and p.dono_email = email_atual()
    order by p.ativo desc, p.criado_em desc
    limit 1;
    if not found then
      raise exception 'Crie seu personagem na aba Ficha para escrever no chat.';
    end if;
    v_mensagem.autor := v_pc.id::text;
    v_mensagem.nome := v_pc.nome;
    v_mensagem.morto := not v_pc.ativo;
  end if;

  insert into mensagens_chat select v_mensagem.*;
  return v_mensagem;
end $$;

-- ---------- limpeza: de hora em hora ----------

create or replace function apagar_mensagens_chat_vencidas() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from mensagens_chat where em <= now() - interval '12 hours';
  -- O pg_cron não limpa o próprio histórico.
  delete from cron.job_run_details
    where end_time < now() - interval '7 days'
      and jobid in (select jobid from cron.job where jobname = 'limpeza-chat');
end $$;

select cron.schedule('limpeza-chat', '7 * * * *', 'select public.apagar_mensagens_chat_vencidas()');

-- ---------- permissões (ver 20261229000000) ----------

revoke all on table mensagens_chat from public, anon, authenticated;
grant select on table mensagens_chat to authenticated;

revoke all on function enviar_mensagem_chat(uuid, text) from public, anon;
grant execute on function enviar_mensagem_chat(uuid, text) to authenticated;
revoke all on function apagar_mensagens_chat_vencidas() from public, anon, authenticated, service_role;
