-- F4.4 (spec 6.7, ajuste do dono): a entrega do mestre aceita PC ativo ou
-- NPC como destino — itens podem ser entregues a NPC para simular loot.
-- O item entregue sempre nasce/volta com visivel_ao_jogador desligado:
-- em PC segue a regra de item de PC; em NPC o mestre liga a flag item a item
-- quando for o caso (F4.6).
drop function entregar_item(text, uuid);

create or replace function entregar_item(p_item text, p_destino uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre entrega itens';
  end if;
  if not (pc_ativo(p_destino)
          or exists (select 1 from personagens p
                     where p.id = p_destino and p.tipo = 'NPC')) then
    raise exception 'O destino precisa ser um PC ativo ou um NPC';
  end if;
  update itens
    set personagem_id = p_destino, ativo = true, visivel_ao_jogador = false
    where id = p_item
      and (personagem_id is null
           or exists (
             select 1 from personagens p
             where p.id = itens.personagem_id and p.tipo = 'NPC'));
  if not found then
    raise exception 'Item não está no armazém nem em um NPC';
  end if;
end $$;
