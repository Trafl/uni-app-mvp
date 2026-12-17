-- F7.1: conhecimentos criados pelo jogador podem embutir imagens
-- (midia:ID). A visibilidade da mídia já segue a linha de conhecimentos
-- via midia_visivel(); aqui o jogador passa a poder registrar as
-- referências da origem 'conhecimento' quando edita a própria ficha.

create or replace function sincronizar_referencias_midia(
  p_origem_tipo text,
  p_origem_id   text,
  p_midia_ids   uuid[]
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (
    eh_mestre()
    or (p_origem_tipo = 'anotacao' and pode_editar_ficha(p_origem_id::uuid))
    or (p_origem_tipo = 'entrada' and exists (
         select 1
         from entradas e
         join secoes s on s.id = e.secao_id
         where e.id::text = p_origem_id and pode_editar_ficha(s.personagem_id)))
    or (p_origem_tipo = 'conhecimento' and exists (
         select 1
         from conhecimentos c
         where c.id::text = p_origem_id and pode_editar_ficha(c.personagem_id)))
  ) then
    raise exception 'Sem permissão para alterar as referências desta origem';
  end if;

  delete from midia_referencias
  where origem_tipo = p_origem_tipo
    and origem_id = p_origem_id
    and midia_id <> all (coalesce(p_midia_ids, '{}'::uuid[]));

  -- Ignora ids que não existem mais em midias (imagem apagada da biblioteca
  -- mas ainda citada no texto): a FK falharia e bloquearia o save inteiro.
  insert into midia_referencias (midia_id, origem_tipo, origem_id)
  select midia, p_origem_tipo, p_origem_id
  from unnest(coalesce(p_midia_ids, '{}'::uuid[])) as midia
  where exists (select 1 from midias where id = midia)
  on conflict do nothing;
end $$;

-- Apagar um conhecimento remove as referências de mídia dele — sem isso
-- ficariam linhas órfãs em midia_referencias (a visibilidade já cairia
-- pelo RLS de conhecimentos, mas a limpeza mantém a tabela honesta).
create or replace function limpar_referencias_conhecimento()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from midia_referencias
  where origem_tipo = 'conhecimento' and origem_id = OLD.id::text;
  return OLD;
end $$;

drop trigger if exists trg_limpar_referencias_conhecimento on conhecimentos;
create trigger trg_limpar_referencias_conhecimento
  after delete on conhecimentos
  for each row execute function limpar_referencias_conhecimento();
