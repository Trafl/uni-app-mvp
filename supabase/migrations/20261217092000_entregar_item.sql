-- F4.4 (spec 6.4/6.5/6.7): entrega de item do armazém ou de NPC para um PC.
-- O item passa a seguir as regras de item de PC: visivel_ao_jogador desligado.
-- Item de PC (ativo ou arquivado) não entra por aqui: PC arquivado só sai por
-- retirar_item (pendência da 6.9), e PC ativo recebe transferência normal.
create or replace function entregar_item(p_item text, p_pc uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre entrega itens';
  end if;
  if not pc_ativo(p_pc) then
    raise exception 'O destino precisa ser um PC ativo';
  end if;
  update itens
    set personagem_id = p_pc, ativo = true, visivel_ao_jogador = false
    where id = p_item
      and (personagem_id is null
           or exists (
             select 1 from personagens p
             where p.id = itens.personagem_id and p.tipo = 'NPC'));
  if not found then
    raise exception 'Item não está no armazém nem em um NPC';
  end if;
end $$;
