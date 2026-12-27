-- F17.5: apagar itens e equipamentos.
--
-- O jogador que apaga um item não o destrói: o item sai da ficha e volta ao
-- armazém, de onde ele pode ser pego de volta pelo ID (reivindicar_item).
-- Apagar de vez é só do mestre. Até aqui a política deixava quem edita a ficha
-- apagar de vez pela API.

drop policy itens_apagar on itens;
create policy itens_apagar on itens for delete
  using (eh_mestre());

-- Devolver o próprio item ao armazém: só o dono, com a ficha ativa (6.9).
-- O mestre continua com retirar_item, que vale para qualquer ficha.
-- Volta ativo e oculto, como em retirar_item.
create or replace function devolver_item(p_item text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update itens
    set personagem_id = null, ativo = true, visivel_ao_jogador = false
    where id = p_item
      and personagem_id is not null
      and eh_dono(personagem_id)
      and pc_ativo(personagem_id);
  if not found then
    raise exception 'Este item não está na sua ficha ativa';
  end if;
end $$;

-- Permissões dos papéis da API (ver 20261229000000): quem não entrou não chama.
revoke all on function devolver_item(text) from public, anon;
grant execute on function devolver_item(text) to authenticated, service_role;
