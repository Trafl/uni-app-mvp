-- F16.13: sete níveis de ameaça no lugar da cor contínua (dono, 29/12/2026; spec 5.8).
-- O banco devolve só o nível, de 1 (Inofensivo) a 7 (Deus), decidido pela razão exata
-- entre os dois poderes. No limite entre dois níveis, vale o mais alto. As regras de quem
-- vê não mudam: são as da cor_ameaca, que sai.

drop function cor_ameaca(uuid, uuid);

create function nivel_ameaca(p_alvo uuid, p_referencia uuid default null) returns integer
language plpgsql stable security definer set search_path = public as $$
declare
  v_ref     uuid;
  v_visivel boolean;
  v_alvo    numeric;
  v_poder   numeric;
begin
  -- Jogador: a referência é sempre o PC ativo dele. Mestre: qualquer PC.
  if eh_mestre() then
    v_ref := p_referencia;
  else
    select p.id into v_ref from personagens p
    where p.dono_email = email_atual() and p.tipo = 'PC' and p.ativo;
  end if;
  if v_ref is null or not exists (select 1 from personagens where id = v_ref and tipo = 'PC') then
    return null;
  end if;

  select eh_mestre() or p.tipo = 'PC' or (p.nivel_ameaca_liberado and p.liberado_ao_jogador)
    into v_visivel
  from personagens p where p.id = p_alvo;
  if not coalesce(v_visivel, false) then
    return null;
  end if;

  select coalesce(sum(a.valor), 0) into v_alvo from atributos_personagem a where a.personagem_id = p_alvo;
  select coalesce(sum(a.valor), 0) into v_poder from atributos_personagem a where a.personagem_id = v_ref;
  if v_poder <= 0 then
    return null;
  end if;

  -- Os mesmos limites estão em src/features/fichas/faixaAmeaca.ts, para a legenda.
  return case
    when v_alvo < v_poder * 0.5 then 1
    when v_alvo < v_poder * 0.8 then 2
    when v_alvo < v_poder * 1.25 then 3
    when v_alvo < v_poder * 2 then 4
    when v_alvo < v_poder * 3 then 5
    when v_alvo < v_poder * 5 then 6
    else 7
  end;
end $$;

revoke all on function nivel_ameaca(uuid, uuid) from public, anon;
grant execute on function nivel_ameaca(uuid, uuid) to authenticated, service_role;
