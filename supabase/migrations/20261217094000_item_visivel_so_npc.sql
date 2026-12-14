-- F4.6 (spec 6.7): a flag "visível ao jogador" de item só vale em item de
-- NPC — mesmo critério dos textos (validar_texto_personagem). Em PC, armazém
-- ou ficha arquivada a flag é sempre falsa; a entrega do mestre já a desliga.
create or replace function validar_visivel_item() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.visivel_ao_jogador and not exists (
    select 1 from personagens where id = new.personagem_id and tipo = 'NPC') then
    raise exception 'Só item de NPC pode ser marcado como visível ao jogador';
  end if;
  return new;
end $$;

drop trigger if exists validar_visivel_item_trg on itens;
create trigger validar_visivel_item_trg
  before insert or update on itens
  for each row execute function validar_visivel_item();

-- Com a flag restrita a NPC, toda saída de NPC para o armazém precisa zerá-la,
-- senão o trigger acima recusaria a retirada de item visível.
create or replace function retirar_item(p_item text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre retira itens';
  end if;
  update itens
    set personagem_id = null, ativo = true, visivel_ao_jogador = false
    where id = p_item;
  if not found then
    raise exception 'Item não encontrado';
  end if;
end $$;

create or replace function decidir_pendencia_itens(p_pendencia uuid, p_decisao text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v pendencias_mestre;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre decide sobre os itens';
  end if;
  if p_decisao not in ('retirar', 'deixar') then
    raise exception 'Decisão inválida';
  end if;
  select * into v from pendencias_mestre
  where id = p_pendencia and resolvido_em is null and tipo = 'itens_pc_arquivado';
  if not found then
    raise exception 'Pendência não encontrada ou já decidida';
  end if;
  if p_decisao = 'retirar' then
    update itens
      set personagem_id = null, ativo = true, visivel_ao_jogador = false
      where personagem_id = v.personagem_id;
  end if;
  update pendencias_mestre set decisao = p_decisao, resolvido_em = now() where id = p_pendencia;
end $$;
