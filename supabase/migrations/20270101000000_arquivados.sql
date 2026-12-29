-- F17.1: marcar a morte já decidindo os itens, desarquivar e apagar PC.
--
-- Arquivado e morto são o mesmo estado (personagens.ativo = false). As três
-- funções são só do mestre. marcar_morte_pc e decidir_pendencia_itens continuam
-- para as pendências antigas e para quem ainda está com o app anterior aberto.

-- Marca a morte e resolve os itens de uma vez: se o app fechar no meio, não
-- sobra pendência. p_itens: 'retirar' (voltam ao armazém), 'deixar' (ficam na
-- ficha) ou nulo, que só vale para quem não tem itens. Devolve quantos itens o
-- PC tinha.
create or replace function marcar_morte_pc_com_itens(p_personagem uuid, p_itens text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_itens integer;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre marca a morte de um personagem';
  end if;
  if p_itens is not null and p_itens not in ('retirar', 'deixar') then
    raise exception 'Decisão inválida';
  end if;

  -- A trava segura quem estiver pondo um item nesta ficha agora.
  perform 1 from personagens where id = p_personagem and tipo = 'PC' and ativo for update;
  if not found then
    raise exception 'PC ativo não encontrado';
  end if;

  select count(*) into v_itens from itens where personagem_id = p_personagem;
  if v_itens > 0 and p_itens is null then
    raise exception 'Este personagem tem itens. Feche e tente de novo para escolher o que fazer com eles.';
  end if;

  update personagens set ativo = false where id = p_personagem;
  if p_itens = 'retirar' then
    update itens
      set personagem_id = null, ativo = true, visivel_ao_jogador = false
      where personagem_id = p_personagem;
  end if;
  -- Uma pendência antiga desta ficha fica respondida pela decisão de agora.
  update pendencias_mestre
    set decisao = coalesce(p_itens, 'deixar'), resolvido_em = now()
    where personagem_id = p_personagem and tipo = 'itens_pc_arquivado' and resolvido_em is null;
  return v_itens;
end $$;

-- Desarquivar: a ficha volta para as ativas e o jogador volta a editar. Os itens
-- que foram para o armazém não voltam sozinhos.
create or replace function desarquivar_pc(p_personagem uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_dono text;
  v_ativo text;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre desarquiva um personagem';
  end if;
  select dono_email into v_dono from personagens
    where id = p_personagem and tipo = 'PC' and not ativo for update;
  if not found then
    raise exception 'PC arquivado não encontrado';
  end if;
  select nome into v_ativo from personagens
    where tipo = 'PC' and ativo and dono_email = v_dono;
  if found then
    raise exception '% já tem um PC ativo (%). Marque-o como morto antes.', v_dono, v_ativo;
  end if;

  begin
    update personagens set ativo = true where id = p_personagem;
  exception when unique_violation then
    -- O jogador criou um PC neste instante (índice pc_ativo_unico).
    raise exception '% já tem um PC ativo. Marque-o como morto antes.', v_dono;
  end;
  -- Os itens que ainda estavam em dúvida ficam com o personagem, que está vivo.
  update pendencias_mestre
    set decisao = 'deixar', resolvido_em = now()
    where personagem_id = p_personagem and tipo = 'itens_pc_arquivado' and resolvido_em is null;
end $$;

-- Apagar de vez: só PC arquivado. Os itens voltam ao armazém e o resto da ficha
-- some junto (on delete cascade). Devolve quantos itens voltaram.
create or replace function apagar_pc(p_personagem uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_itens integer;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre apaga um personagem';
  end if;
  perform 1 from personagens where id = p_personagem and tipo = 'PC' and not ativo for update;
  if not found then
    raise exception 'Só dá para apagar um PC arquivado';
  end if;
  update itens
    set personagem_id = null, ativo = true, visivel_ao_jogador = false
    where personagem_id = p_personagem;
  get diagnostics v_itens = row_count;
  delete from personagens where id = p_personagem;
  return v_itens;
end $$;

-- A mesma regra vale direto pela API: PC só se apaga depois de arquivado. NPC
-- continua como era.
drop policy personagens_apagar on personagens;
create policy personagens_apagar on personagens for delete
  using (eh_mestre() and (tipo = 'NPC' or not ativo));

-- Permissões dos papéis da API (ver 20261229000000): quem não entrou não chama.
revoke all on function marcar_morte_pc_com_itens(uuid, text) from public, anon;
revoke all on function desarquivar_pc(uuid) from public, anon;
revoke all on function apagar_pc(uuid) from public, anon;
grant execute on function marcar_morte_pc_com_itens(uuid, text) to authenticated, service_role;
grant execute on function desarquivar_pc(uuid) to authenticated, service_role;
grant execute on function apagar_pc(uuid) to authenticated, service_role;
