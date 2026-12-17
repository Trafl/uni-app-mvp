-- Funções de operação, RPC (seção 7 do schema v1.26).
-- Gerado a partir de supabase/referencia/schema-rpg-mvp-v1.26.sql (spec v1.37).
-- Ordem: as migrações rodam em ordem de nome. Não editar: mudanças entram em migração nova.

-- =====================================================================
-- 7. FUNÇÕES DE OPERAÇÃO (RPC)
-- =====================================================================

-- Reivindicar item do armazém pelo ID (6.3). Operação única, sem corrida.
create or replace function reivindicar_item(p_item text, p_personagem uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not pode_editar_ficha(p_personagem) then
    raise exception 'Sem permissão para esta ficha';
  end if;
  update itens set personagem_id = p_personagem, ativo = true
  where id = p_item and personagem_id is null;
  if not found then
    raise exception 'Item indisponível no armazém';
  end if;
end $$;

-- Transferir item entre PCs (6.4). Origem: mestre, ou dono com ficha ativa (6.9).
-- Destino: sempre um PC ativo.
create or replace function transferir_item(p_item text, p_destino uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update itens set personagem_id = p_destino
  where id = p_item
    and personagem_id is not null
    and pode_editar_ficha(personagem_id)
    and pc_ativo(p_destino);
  if not found then
    raise exception 'Transferência não permitida';
  end if;
end $$;

-- Retirar item (somente mestre) (6.5). Volta ao armazém.
create or replace function retirar_item(p_item text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre retira itens';
  end if;
  update itens set personagem_id = null, ativo = true where id = p_item;
  if not found then
    raise exception 'Item não encontrado';
  end if;
end $$;

-- Marcar morte de PC (6.9, decisão 74). Só o mestre.
-- Arquiva a ficha (ativo = falso). Se houver itens, abre a pendência para o mestre decidir.
-- Devolve o id da pendência, ou nulo se não havia itens.
create or replace function marcar_morte_pc(p_personagem uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_qtd integer;
  v_pendencia uuid;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre marca a morte de um personagem';
  end if;
  update personagens set ativo = false
  where id = p_personagem and tipo = 'PC' and ativo;
  if not found then
    raise exception 'PC ativo não encontrado';
  end if;
  select count(*) into v_qtd from itens where personagem_id = p_personagem;
  if v_qtd = 0 then
    return null;
  end if;
  insert into pendencias_mestre (tipo, personagem_id)
  values ('itens_pc_arquivado', p_personagem)
  returning id into v_pendencia;
  return v_pendencia;
end $$;

-- Decidir sobre os itens de PC arquivado (6.9). Só o mestre.
-- 'retirar': os itens voltam ao armazém. 'deixar': ficam na ficha arquivada.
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
    update itens set personagem_id = null, ativo = true where personagem_id = v.personagem_id;
  end if;
  update pendencias_mestre set decisao = p_decisao, resolvido_em = now() where id = p_pendencia;
end $$;

-- Salvar versão da ficha (5.7). Guarda o texto: atributos, cabeçalho, seções, entradas,
-- anotações, maestrias e perícias. SECURITY INVOKER: o snapshot lê só o que o usuário pode ver.
create or replace function salvar_versao(p_personagem uuid, p_nome text)
returns uuid language plpgsql as $$
declare
  v_id uuid;
begin
  if not pode_editar_ficha(p_personagem) then
    raise exception 'Sem permissão para esta ficha';
  end if;

  insert into fichas_versoes (personagem_id, nome, conteudo)
  values (p_personagem, p_nome, jsonb_build_object(
    'atributos', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'codigo', a.codigo, 'valor', a.valor, 'dado', a.dado, 'destaque', a.destaque)), '[]'::jsonb)
      from atributos_personagem a where a.personagem_id = p_personagem),
    'cabecalho', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'chave', c.chave, 'valor', c.valor, 'ordem', c.ordem,
        'visivel_ao_jogador', c.visivel_ao_jogador) order by c.ordem), '[]'::jsonb)
      from campos_cabecalho c where c.personagem_id = p_personagem),
    'secoes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', s.id, 'nome', s.nome, 'ordem', s.ordem,
        'visivel_ao_jogador', s.visivel_ao_jogador,
        'entradas', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', e.id, 'titulo', e.titulo, 'campos', e.campos,
            'descricao_md', e.descricao_md, 'ordem', e.ordem) order by e.ordem), '[]'::jsonb)
          from entradas e where e.secao_id = s.id)
      ) order by s.ordem), '[]'::jsonb)
      from secoes s where s.personagem_id = p_personagem),
    'anotacoes', coalesce((select t.texto_md from textos_personagem t
      where t.personagem_id = p_personagem and t.tipo = 'anotacoes'), ''),
    'maestrias', coalesce((select t.texto_md from textos_personagem t
      where t.personagem_id = p_personagem and t.tipo = 'maestrias'), ''),
    'pericias', coalesce((select t.texto_md from textos_personagem t
      where t.personagem_id = p_personagem and t.tipo = 'pericias'), '')
  ))
  returning id into v_id;

  return v_id;
end $$;

-- Restaurar versão (5.7). Antes, salva o estado atual como versão.
-- Atributos: as linhas fixas são atualizadas (valor, dado e destaque). Itens e relações não são tocados.
create or replace function restaurar_versao(p_versao uuid)
returns void language plpgsql as $$
declare
  v fichas_versoes;
  v_antes uuid;
begin
  select * into v from fichas_versoes where id = p_versao;
  if not found then
    raise exception 'Versão não encontrada';
  end if;
  if not pode_editar_ficha(v.personagem_id) then
    raise exception 'Sem permissão para esta ficha';
  end if;

  v_antes := salvar_versao(v.personagem_id, 'Antes de restaurar');

  update atributos_personagem a
  set valor = (x->>'valor')::integer, dado = x->>'dado',
      destaque = coalesce((x->>'destaque')::boolean, false)
  from jsonb_array_elements(v.conteudo->'atributos') x
  where a.personagem_id = v.personagem_id
    and a.codigo = (x->>'codigo')::codigo_atributo;

  delete from campos_cabecalho where personagem_id = v.personagem_id;
  insert into campos_cabecalho (id, personagem_id, chave, valor, ordem, visivel_ao_jogador)
  select (c->>'id')::uuid, v.personagem_id, c->>'chave', c->>'valor', (c->>'ordem')::int,
         (c->>'visivel_ao_jogador')::boolean
  from jsonb_array_elements(v.conteudo->'cabecalho') c;

  -- Apagar seções apaga as entradas (on delete cascade).
  delete from secoes where personagem_id = v.personagem_id;
  insert into secoes (id, personagem_id, nome, ordem, visivel_ao_jogador)
  select (s->>'id')::uuid, v.personagem_id, s->>'nome', (s->>'ordem')::int,
         (s->>'visivel_ao_jogador')::boolean
  from jsonb_array_elements(v.conteudo->'secoes') s;
  insert into entradas (id, secao_id, titulo, campos, descricao_md, ordem)
  select (e->>'id')::uuid, (s->>'id')::uuid, e->>'titulo', e->'campos',
         e->>'descricao_md', (e->>'ordem')::int
  from jsonb_array_elements(v.conteudo->'secoes') s,
       jsonb_array_elements(s->'entradas') e;

  insert into textos_personagem (personagem_id, tipo, texto_md)
  values (v.personagem_id, 'anotacoes', coalesce(v.conteudo->>'anotacoes', '')),
         (v.personagem_id, 'maestrias', coalesce(v.conteudo->>'maestrias', '')),
         (v.personagem_id, 'pericias', coalesce(v.conteudo->>'pericias', ''))
  on conflict (personagem_id, tipo) do update
    set texto_md = excluded.texto_md, atualizado_em = now();
end $$;

-- Poder total (5.8): soma dos nove valores. O mestre vê o de todas as fichas; o dono, o da própria.
create or replace function poder_total(p_personagem uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
begin
  if not (eh_mestre() or eh_dono(p_personagem)) then
    return null;
  end if;
  return (
    select coalesce(sum(a.valor), 0)::integer
    from atributos_personagem a
    where a.personagem_id = p_personagem);
end $$;

-- Cor de ameaça (5.8): ficha observada (p_alvo) comparada com a referência.
-- Calculada sob demanda, para cada par. Nada é guardado (decisão 80).
-- Jogador: a referência é sempre o PC ativo dele (p_referencia é ignorado).
-- Mestre: informa a referência (qualquer PC).
-- Valor = ln(poder_alvo / poder_ref) / ln(fator_extremo), limitado a -1..1, 3 casas.
-- Poder de referência <= 0 ou sem referência: sem cor (nulo). Poder do alvo <= 0: -1.
create or replace function cor_ameaca(p_alvo uuid, p_referencia uuid default null)
returns numeric
language plpgsql stable security definer set search_path = public as $$
declare
  v_ref           uuid;
  v_alvo_existe   boolean;
  v_alvo_visivel  boolean;
  v_poder_alvo    numeric;
  v_poder_ref     numeric;
  v_fator         numeric;
  v_valor         numeric;
begin
  if eh_mestre() then
    v_ref := p_referencia;
  else
    select p.id into v_ref from personagens p
    where p.dono_email = email_atual() and p.tipo = 'PC' and p.ativo;
  end if;
  if v_ref is null or not exists (select 1 from personagens where id = v_ref and tipo = 'PC') then
    return null;
  end if;

  select true, (p.tipo = 'PC') or (p.nivel_ameaca_liberado and p.liberado_ao_jogador)
    into v_alvo_existe, v_alvo_visivel
  from personagens p where p.id = p_alvo;
  if not coalesce(v_alvo_existe, false) then
    return null;
  end if;
  if not (eh_mestre() or v_alvo_visivel) then
    return null;
  end if;

  select coalesce(sum(a.valor), 0) into v_poder_alvo
  from atributos_personagem a where a.personagem_id = p_alvo;
  select coalesce(sum(a.valor), 0) into v_poder_ref
  from atributos_personagem a where a.personagem_id = v_ref;

  if v_poder_ref <= 0 then
    return null;
  end if;

  select fator_extremo into v_fator from configuracao_mesa where id = 1;

  if v_poder_alvo <= 0 then
    v_valor := -1;
  else
    v_valor := ln(v_poder_alvo / v_poder_ref) / ln(v_fator);
  end if;
  return round(greatest(-1, least(1, v_valor)), 3);
end $$;

-- Apagar imagem da biblioteca (ação manual do mestre, 12.7).
-- Devolve o caminho no Storage para a Edge Function remover o arquivo.
-- O app avisa antes se a imagem tiver referências.
create or replace function apagar_midia(p_midia uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_caminho text;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre apaga imagens';
  end if;
  delete from midias where id = p_midia returning caminho_storage into v_caminho;
  if v_caminho is null then
    raise exception 'Imagem não encontrada';
  end if;
  return v_caminho;
end $$;

-- Apagar pasta da lore (7.x, decisão 39). Só o mestre.
-- p_destino nulo: apaga a árvore inteira, documentos incluídos.
-- p_destino informado: move todos os documentos da árvore para essa pasta e apaga só as pastas.
-- Devolve o número de documentos movidos ou apagados.
-- Links e referências de imagem dos nós apagados são removidos.
create or replace function apagar_pasta(p_pasta uuid, p_destino uuid default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_ids       uuid[];
  v_apagar    uuid[];
  v_docs      integer := 0;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre apaga pastas';
  end if;
  if not exists (select 1 from nos_lore where id = p_pasta and tipo = 'pasta') then
    raise exception 'Pasta não encontrada';
  end if;

  select coalesce(array_agg(id), '{}') into v_ids from nos_da_subarvore(p_pasta) as id;

  if p_destino is null then
    select count(*) into v_docs from nos_lore where id = any(v_ids) and tipo = 'documento';
    v_apagar := v_ids;
  else
    if p_destino = any(v_ids) then
      raise exception 'O destino não pode estar dentro da pasta apagada';
    end if;
    if not exists (select 1 from nos_lore where id = p_destino and tipo = 'pasta') then
      raise exception 'O destino precisa ser uma pasta';
    end if;
    update nos_lore set pai_id = p_destino
    where id = any(v_ids) and tipo = 'documento';
    get diagnostics v_docs = row_count;
    select coalesce(array_agg(id), '{}') into v_apagar
    from nos_lore where id = any(v_ids) and tipo = 'pasta';
  end if;

  -- Uma só instrução: a FK de pai_id é checada no fim dela, então pastas filhas saem juntas.
  delete from nos_lore where id = any(v_apagar);

  delete from links where origem_tipo = 'no' and origem_id = any(v_apagar);
  delete from midia_referencias
  where origem_tipo = 'no_lore'
    and origem_id in (select u::text from unnest(v_apagar) as u);

  return v_docs;
end $$;
