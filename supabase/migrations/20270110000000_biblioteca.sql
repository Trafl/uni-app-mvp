-- F19.1: aba Biblioteca do mestre. Espaço do banco de imagens e do banco de dados,
-- onde cada imagem é usada, e apagar uma imagem que está em uso.

-- ---------- espaço ----------

-- Antes somava só as imagens inteiras e os PDFs. O tamanho gravado pelo Storage inclui
-- também as miniaturas, que ocupam o mesmo 1 GB.
create or replace function espaco_usado_storage() returns bigint
language plpgsql stable security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Sem permissão para consultar o espaço usado';
  end if;
  return (select coalesce(sum((o.metadata->>'size')::bigint), 0) from storage.objects o);
end $$;

create function espaco_usado_banco() returns bigint
language plpgsql stable security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Sem permissão para consultar o espaço usado';
  end if;
  return pg_database_size(current_database());
end $$;

-- ---------- onde cada imagem é usada ----------

-- midia_referencias existe para a permissão de leitura e não guarda as imagens dentro dos
-- textos da lore e do guia. Aqui o uso sai do que está gravado: as colunas de imagem e o
-- `midia:ID` dos textos. Um lugar conta uma vez, mesmo com a imagem repetida nele.
-- Uma linha por imagem usada: [{origem, nome, dono}], na ordem em que a tela mostra.
create function usos_das_imagens()
returns table (midia_id uuid, usos jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre vê onde as imagens são usadas';
  end if;
  return query
  with textos (origem, origem_id, nome, dono, texto) as (
    select 'lore', n.id::text, n.titulo, null::text, n.conteudo_md from nos_lore n
    union all
    select 'guia', g.id::text, g.titulo, null, g.conteudo_md from guias_sessao g
    union all
    select 'guia', g.id::text, g.titulo, null, s.conteudo_md
    from guia_secoes s join guias_sessao g on g.id = s.guia_id
    union all
    select 'guia', g.id::text, g.titulo, null, i.texto
    from guia_itens i
    join guia_secoes s on s.id = i.secao_id
    join guias_sessao g on g.id = s.guia_id
    union all
    select 'item', i.id, i.nome, null, i.descricao_md from itens i
    union all
    select 'entrada', e.id::text, e.titulo, p.nome, e.descricao_md
    from entradas e join secoes s on s.id = e.secao_id join personagens p on p.id = s.personagem_id
    union all
    select 'conhecimento', c.id::text, c.titulo, p.nome, c.conteudo_md
    from conhecimentos c join personagens p on p.id = c.personagem_id
    union all
    select t.tipo, t.personagem_id::text, p.nome, null, t.texto_md
    from textos_personagem t join personagens p on p.id = t.personagem_id
    union all
    select 'pericias', x.personagem_id::text, p.nome, null, x.efeito_md
    from pericias_personagem x join personagens p on p.id = x.personagem_id
    union all
    select 'maestrias', x.personagem_id::text, p.nome, null, x.efeito_md
    from maestrias_personagem x join personagens p on p.id = x.personagem_id
    union all
    select 'notas', n.personagem_id::text, p.nome, null, n.texto_md
    from notas_mestre n join personagens p on p.id = n.personagem_id
  ),
  -- union (e não union all): tira as repetições do mesmo lugar.
  lugares (midia, origem, origem_id, nome, dono) as (
    select i.midia_id, i.papel, i.personagem_id::text, p.nome, null::text
    from imagens_personagem i join personagens p on p.id = i.personagem_id
    union
    select i.midia_id, 'item', i.id, i.nome, null from itens i where i.midia_id is not null
    union
    select n.midia_id, 'lore', n.id::text, n.titulo, null from nos_lore n where n.midia_id is not null
    union
    select lower(r.achado[1])::uuid, t.origem, t.origem_id, t.nome, t.dono
    from textos t
    cross join lateral regexp_matches(
      t.texto, 'midia:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})', 'gi') as r(achado)
  )
  select l.midia,
         jsonb_agg(jsonb_build_object('origem', l.origem, 'nome', l.nome, 'dono', l.dono)
                   order by l.origem, l.nome, l.origem_id)
  from lugares l
  join midias m on m.id = l.midia
  group by l.midia
  order by l.midia;
end $$;

-- ---------- apagar ----------

-- Itens, lore e fichas apontam para a imagem sem "on delete": apagar uma imagem em uso era
-- recusado pelo banco. Agora esses lugares ficam sem imagem, como a confirmação avisa.
create or replace function apagar_midia(p_midia uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_caminho text;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre apaga imagens';
  end if;
  update itens set midia_id = null where midia_id = p_midia;
  update nos_lore set midia_id = null where midia_id = p_midia;
  delete from imagens_personagem where midia_id = p_midia;
  delete from midias where id = p_midia returning caminho_storage into v_caminho;
  if v_caminho is null then
    raise exception 'Imagem não encontrada';
  end if;
  return v_caminho;
end $$;

-- ---------- permissões (ver 20261229000000) ----------

revoke all on function espaco_usado_storage() from public, anon;
revoke all on function espaco_usado_banco() from public, anon;
revoke all on function usos_das_imagens() from public, anon;
revoke all on function apagar_midia(uuid) from public, anon;
grant execute on function espaco_usado_storage() to authenticated, service_role;
grant execute on function espaco_usado_banco() to authenticated, service_role;
grant execute on function usos_das_imagens() to authenticated, service_role;
grant execute on function apagar_midia(uuid) to authenticated, service_role;
