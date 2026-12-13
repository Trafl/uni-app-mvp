-- Sincroniza as referências de mídia de um texto ao salvar (spec 12.8 e F3.10).
-- Remove as referências que saíram do texto e registra as que entraram, para que
-- midia_visivel() passe a refletir o uso real da imagem.
-- Security definer porque o jogador precisa registrar imagens que ainda não são
-- visíveis por ele (ex.: pixel art compartilhada ainda sem referência).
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
