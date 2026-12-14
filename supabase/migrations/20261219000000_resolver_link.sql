-- Resolução de destino de link para exibição (spec 7.8, F6.5).
-- Devolve {status, nome}: 'visivel' traz o nome atual; 'oculto' não traz
-- nome nenhum (o título de um segredo não pode vazar); 'removido' é para
-- destino que não existe mais. security definer porque precisa distinguir
-- "existe mas não liberado" de "não existe" sem vazar conteúdo.
create or replace function resolver_link(p_tipo text, p_id text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_nome text;
  v_visivel boolean;
begin
  if p_tipo = 'no' then
    select n.titulo into v_nome from nos_lore n where n.id = p_id::uuid;
    if not found then
      return jsonb_build_object('status', 'removido');
    end if;
    v_visivel := eh_mestre() or no_liberado_para_mim(p_id::uuid);
    return jsonb_build_object(
      'status', case when v_visivel then 'visivel' else 'oculto' end,
      'nome', case when v_visivel then v_nome else null end);

  elsif p_tipo = 'personagem' then
    select p.nome,
           (p.tipo = 'PC' or p.liberado_ao_jogador)
      into v_nome, v_visivel
      from personagens p where p.id = p_id::uuid;
    if not found then
      return jsonb_build_object('status', 'removido');
    end if;
    v_visivel := eh_mestre() or v_visivel;
    return jsonb_build_object(
      'status', case when v_visivel then 'visivel' else 'oculto' end,
      'nome', case when v_visivel then v_nome else null end);

  elsif p_tipo = 'item' then
    select i.nome,
           (i.personagem_id is not null and (
              eh_dono(i.personagem_id)
           or pc_arquivado(i.personagem_id)
           or pc_liberado(i.personagem_id, 'itens')
           or (npc_liberado(i.personagem_id) and i.visivel_ao_jogador)))
      into v_nome, v_visivel
      from itens i where i.id = p_id;
    if not found then
      return jsonb_build_object('status', 'removido');
    end if;
    v_visivel := eh_mestre() or v_visivel;
    return jsonb_build_object(
      'status', case when v_visivel then 'visivel' else 'oculto' end,
      'nome', case when v_visivel then v_nome else null end);
  end if;

  return jsonb_build_object('status', 'removido');
end $$;

grant execute on function resolver_link(text, text) to authenticated;
