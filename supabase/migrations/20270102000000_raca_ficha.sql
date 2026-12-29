-- Campo Raça, em texto livre (F17.4; item 12 de plano/proximas-atualizacoes.md).
-- Nulo = sem raça e sem pílula, como a facção. Até 40 letras, sem espaço nas
-- pontas; texto vazio é recusado, para haver um jeito só de dizer "sem raça".
--
-- RLS: nenhuma policy nova. A coluna segue sistema_ler e sistema_editar (mesma
-- visibilidade dos atributos; escrita por pode_editar_ficha).
--
-- Versões: salvar_versao já grava a linha inteira de ficha_sistema (to_jsonb).
-- restaurar_versao só aplica a raça se a versão tiver a chave. O backup lê a
-- linha inteira, então a raça entra sem mudança.

alter table ficha_sistema
  add column raca text null
  constraint ficha_sistema_raca_check check (raca = btrim(raca) and char_length(raca) between 1 and 40);

-- Quem já tem "Raça" no cabeçalho livre tem o valor copiado. O campo antigo
-- nunca é apagado nem mudado. Vale qualquer grafia da chave ("raca", "RAÇA:",
-- "Raças"); espaços repetidos e quebras de linha do valor viram um espaço.
--
-- Não são copiados, e continuam só no campo antigo:
--   1. valor com mais de 40 letras (cortar perderia texto);
--   2. ficha com dois campos de raça de valores diferentes (não dá para saber
--      qual vale);
--   3. NPC com os atributos já liberados e a raça marcada como oculta: a coluna
--      segue os atributos, e a cópia mostraria a raça aos jogadores na hora.
-- Para listar quem ficou de fora, como postgres, depois da migração:
--   select p.nome, c.chave, c.valor
--   from campos_cabecalho c
--   join personagens p on p.id = c.personagem_id
--   join ficha_sistema s on s.personagem_id = p.id
--   where s.raca is null and btrim(coalesce(c.valor, '')) <> ''
--     and lower(regexp_replace(translate(normalize(c.chave, NFC), 'ÇçÁáÃãÂâÀà', 'ccaaaaaaaa'), '[^A-Za-z]', '', 'g'))
--         in ('raca', 'racas');
with campos as (
  select c.personagem_id, c.visivel_ao_jogador, c.ordem,
         btrim(regexp_replace(normalize(c.valor, NFC), '\s+', ' ', 'g')) as valor
  from campos_cabecalho c
  where lower(regexp_replace(translate(normalize(c.chave, NFC), 'ÇçÁáÃãÂâÀà', 'ccaaaaaaaa'), '[^A-Za-z]', '', 'g'))
        in ('raca', 'racas')
), racas as (
  select personagem_id, (array_agg(valor order by ordem))[1] as valor, bool_or(visivel_ao_jogador) as visivel
  from campos
  where valor <> ''
  group by personagem_id
  having count(distinct lower(valor)) = 1
)
update ficha_sistema s
set raca = r.valor
from racas r
join personagens p on p.id = r.personagem_id
where s.personagem_id = r.personagem_id
  and char_length(r.valor) <= 40
  and not (p.tipo = 'NPC' and p.liberado_ao_jogador and p.atributos_liberados_ao_jogador
           and not r.visivel);

-- Mesma função de 20261224000000_faccao_ficha.sql; só entra a raça.
create or replace function restaurar_versao(p_versao uuid)
returns void language plpgsql as $$
declare
  v fichas_versoes;
  v_antes uuid;
  v_sistema jsonb;
begin
  select * into v from fichas_versoes where id = p_versao;
  if not found then
    raise exception 'Versão não encontrada';
  end if;
  if not pode_editar_ficha(v.personagem_id) then
    raise exception 'Sem permissão para esta ficha';
  end if;

  v_antes := salvar_versao(v.personagem_id, 'Antes de restaurar');

  -- Atributos: ignora códigos fora do enum atual (ENE em versões antigas),
  -- lê principal com fallback para destaque e só aceita dado válido.
  update atributos_personagem a
  set valor = (x->>'valor')::integer,
      dado = case upper(trim(x->>'dado'))
        when 'D4' then 'D4' when 'D6' then 'D6' when 'D8' then 'D8'
        when 'D10' then 'D10' when 'D12' then 'D12' when 'D20' then 'D20'
        when 'D100' then 'D100' else '' end,
      principal = coalesce((x->>'principal')::boolean, (x->>'destaque')::boolean, false)
  from jsonb_array_elements(v.conteudo->'atributos') x
  where a.personagem_id = v.personagem_id
    and x->>'codigo' = any(enum_range(null::codigo_atributo)::text[])
    and a.codigo::text = x->>'codigo';

  -- Chaves novas: só mexe se existirem no JSON da versão.
  if v.conteudo ? 'sistema' and jsonb_typeof(v.conteudo->'sistema') = 'object' then
    v_sistema := v.conteudo->'sistema';
    update ficha_sistema s set
      classe_tipo               = v_sistema->>'classe_tipo',
      nivel                     = (v_sistema->>'nivel')::integer,
      resets                    = (v_sistema->>'resets')::smallint,
      hp_base                   = (v_sistema->>'hp_base')::integer,
      estamina_base             = (v_sistema->>'estamina_base')::integer,
      hp_atual                  = (v_sistema->>'hp_atual')::integer,
      estamina_atual            = (v_sistema->>'estamina_atual')::integer,
      pm_atual                  = (v_sistema->>'pm_atual')::integer,
      bonus_sorte               = (v_sistema->>'bonus_sorte')::smallint,
      pontos_fisicos_reservados = (v_sistema->>'pontos_fisicos_reservados')::integer,
      nivel_energetico          = (v_sistema->>'nivel_energetico')::smallint,
      categoria_energia         = v_sistema->>'categoria_energia',
      teto_pm                   = (v_sistema->>'teto_pm')::integer,
      excedente_pm              = (v_sistema->>'excedente_pm')::integer,
      pontos_refinamento        = (v_sistema->>'pontos_refinamento')::integer,
      polaridade                = coalesce(v_sistema->>'polaridade', ''),
      -- Facção (UI.8): versão sem a chave mantém o valor atual.
      faccao                    = case when v_sistema ? 'faccao'
                                       then v_sistema->>'faccao' else s.faccao end,
      -- Raça (F17.4): idem.
      raca                      = case when v_sistema ? 'raca'
                                       then v_sistema->>'raca' else s.raca end
    where s.personagem_id = v.personagem_id;
  end if;

  if v.conteudo ? 'bonus' then
    delete from bonus_ficha where personagem_id = v.personagem_id;
    insert into bonus_ficha (id, personagem_id, campo, valor, nota, ordem)
    select (b->>'id')::uuid, v.personagem_id, b->>'campo',
           (b->>'valor')::numeric, coalesce(b->>'nota', ''),
           coalesce((b->>'ordem')::integer, 0)
    from jsonb_array_elements(v.conteudo->'bonus') b;
  end if;

  if v.conteudo ? 'lista_maestrias' then
    delete from maestrias_personagem where personagem_id = v.personagem_id;
    insert into maestrias_personagem
      (id, personagem_id, nome, tipo, raridade, nivel, atributo, pontos,
       acoes_extras, efeito_md, ordem, visivel_ao_jogador)
    select (m->>'id')::uuid, v.personagem_id, m->>'nome',
           coalesce(m->>'tipo', 'aprendizado'), coalesce(m->>'raridade', 'comum'),
           coalesce((m->>'nivel')::smallint, 1), (m->>'atributo')::codigo_atributo,
           coalesce((m->>'pontos')::integer, 0),
           coalesce((m->>'acoes_extras')::smallint, 0),
           coalesce(m->>'efeito_md', ''), (m->>'ordem')::integer,
           coalesce((m->>'visivel_ao_jogador')::boolean, false)
    from jsonb_array_elements(v.conteudo->'lista_maestrias') m;
  end if;

  if v.conteudo ? 'lista_pericias' then
    delete from pericias_personagem where personagem_id = v.personagem_id;
    insert into pericias_personagem
      (id, personagem_id, nome, nivel, atributo, efeito_md, custo, ordem,
       visivel_ao_jogador)
    select (p->>'id')::uuid, v.personagem_id, p->>'nome',
           (p->>'nivel')::smallint, (p->>'atributo')::codigo_atributo,
           coalesce(p->>'efeito_md', ''), coalesce(p->>'custo', ''),
           (p->>'ordem')::integer,
           coalesce((p->>'visivel_ao_jogador')::boolean, false)
    from jsonb_array_elements(v.conteudo->'lista_pericias') p;
  end if;

  if v.conteudo ? 'caminhos' then
    delete from caminhos_personagem where personagem_id = v.personagem_id;
    insert into caminhos_personagem
      (id, personagem_id, caminho, nivel_dominio, anotacoes, ordem)
    select (c->>'id')::uuid, v.personagem_id, c->>'caminho',
           coalesce((c->>'nivel_dominio')::smallint, 0),
           coalesce(c->>'anotacoes', ''), (c->>'ordem')::integer
    from jsonb_array_elements(v.conteudo->'caminhos') c;
  end if;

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

revoke all on function restaurar_versao(uuid) from public, anon;
grant execute on function restaurar_versao(uuid) to authenticated, service_role;

-- Mesma função de 20261230000000_importar_visibilidade_pc.sql; só entra a raça.
create or replace function importar_ficha(p_ficha jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  v_tipo text := p_ficha->>'tipo';
  v_nome text := btrim(coalesce(p_ficha->>'nome', ''));
  v_dono text := lower(btrim(coalesce(p_ficha->>'dono_email', '')));
  v_id uuid;
  s jsonb := coalesce(p_ficha->'sistema', '{}'::jsonb);
  v_item jsonb;
  v_item_id text;
  v_efeito jsonb;
  v_secao jsonb;
  v_secao_id uuid;
  v_entrada jsonb;
  v_ordem int;
  v_ordem_entrada int;
  v_codigo text;
  v_atributo jsonb;
  v_raca text := nullif(btrim(regexp_replace(coalesce(p_ficha->'sistema'->>'raca', ''), '\s+', ' ', 'g')), '');
begin
  if p_ficha->>'formato' is distinct from 'unipolaris-ficha' or (p_ficha->>'versao') is distinct from '1' then
    raise exception 'Formato não reconhecido: o JSON precisa ter "formato": "unipolaris-ficha" e "versao": 1.';
  end if;
  if v_tipo not in ('PC', 'NPC') then
    raise exception 'O tipo da ficha precisa ser "PC" ou "NPC".';
  end if;
  if v_nome = '' then
    raise exception 'A ficha precisa de um nome.';
  end if;
  if char_length(v_raca) > 40 then
    raise exception 'A raça comporta no máximo 40 letras.';
  end if;

  if not eh_mestre() then
    if v_tipo is distinct from 'PC' then
      raise exception 'Você só pode importar o seu próprio PC. NPC é importado pelo mestre.';
    end if;
    if v_dono = '' then
      v_dono := email_atual();
    elsif v_dono is distinct from email_atual() then
      raise exception 'Você só pode importar o seu próprio PC (%).', email_atual();
    end if;
    if coalesce(btrim(p_ficha->>'notas_mestre'), '') <> '' then
      raise exception 'Notas do mestre só o mestre importa: tire o campo "notas_mestre".';
    end if;
  end if;

  if v_tipo = 'PC' then
    if v_dono = '' then
      raise exception 'Ficha de PC precisa do e-mail do jogador dono.';
    end if;
    if not exists (select 1 from usuarios_autorizados where email = v_dono and papel = 'jogador') then
      raise exception 'O e-mail % não está cadastrado como jogador em Fichas > Contas.', v_dono;
    end if;
    if exists (select 1 from personagens where tipo = 'PC' and ativo and dono_email = v_dono) then
      raise exception 'O jogador % já tem um PC ativo. A importação cria uma ficha nova e não substitui a atual.', v_dono;
    end if;
    insert into personagens (tipo, nome, dono_email, ativo)
      values ('PC', v_nome, v_dono, true) returning id into v_id;
  else
    insert into personagens (tipo, nome) values ('NPC', v_nome) returning id into v_id;
  end if;

  -- Sistema: só as chaves presentes; o resto fica no padrão de ficha nova.
  update ficha_sistema set
    classe_tipo = coalesce(s->>'classe_tipo', classe_tipo),
    faccao = case when s ? 'faccao' then nullif(s->>'faccao', '') else faccao end,
    raca = v_raca,
    nivel = coalesce((s->>'nivel')::int, nivel),
    resets = coalesce((s->>'resets')::smallint, resets),
    hp_base = coalesce((s->>'hp_base')::int, hp_base),
    estamina_base = coalesce((s->>'estamina_base')::int, estamina_base),
    hp_atual = case when s ? 'hp_atual' then (s->>'hp_atual')::int else hp_atual end,
    estamina_atual = case when s ? 'estamina_atual' then (s->>'estamina_atual')::int else estamina_atual end,
    pm_atual = case when s ? 'pm_atual' then (s->>'pm_atual')::int else pm_atual end,
    bonus_sorte = coalesce((s->>'bonus_sorte')::smallint, bonus_sorte),
    pontos_fisicos_reservados = coalesce((s->>'pontos_fisicos_reservados')::int, pontos_fisicos_reservados),
    nivel_energetico = coalesce((s->>'nivel_energetico')::smallint, nivel_energetico),
    categoria_energia = coalesce(s->>'categoria_energia', categoria_energia),
    teto_pm = case when s ? 'teto_pm' then (s->>'teto_pm')::int else teto_pm end,
    excedente_pm = case when s ? 'excedente_pm' then (s->>'excedente_pm')::int else excedente_pm end,
    pontos_refinamento = coalesce((s->>'pontos_refinamento')::int, pontos_refinamento),
    polaridade = coalesce(s->>'polaridade', polaridade)
  where personagem_id = v_id;

  -- Atributos: objeto { "FOR": { "valor": 10, "dado": "D6", ... }, ... }.
  for v_codigo, v_atributo in select key, value from jsonb_each(coalesce(p_ficha->'atributos', '{}'::jsonb)) loop
    if v_codigo not in ('FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR') then
      raise exception 'Atributo desconhecido: %. Use FOR, CON, DES, AGI, INT, VON, PER ou CAR.', v_codigo;
    end if;
    update atributos_personagem set
      valor = coalesce((v_atributo->>'valor')::int, valor),
      dado = coalesce(v_atributo->>'dado', dado),
      principal = coalesce((v_atributo->>'principal')::boolean, principal),
      sacrificio_percentual = coalesce((v_atributo->>'sacrificio_percentual')::numeric, sacrificio_percentual)
    where personagem_id = v_id and codigo = v_codigo::codigo_atributo;
  end loop;

  insert into bonus_ficha (personagem_id, campo, valor, nota, ordem)
  select v_id, b->>'campo', (b->>'valor')::numeric, coalesce(b->>'nota', ''), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'bonus', '[]'::jsonb)) with ordinality as t(b, ord);

  if exists (
    select 1 from jsonb_array_elements(coalesce(p_ficha->'maestrias', '[]'::jsonb)) m
    group by m->>'atributo' having count(*) > 5
  ) then
    raise exception 'Cada atributo comporta no máximo 5 maestrias.';
  end if;

  insert into maestrias_personagem
    (personagem_id, nome, tipo, raridade, nivel, atributo, pontos, acoes_extras, efeito_md, visivel_ao_jogador, ordem)
  select v_id, m->>'nome', coalesce(m->>'tipo', 'aprendizado'), coalesce(m->>'raridade', 'comum'),
         coalesce((m->>'nivel')::smallint, 1), (m->>'atributo')::codigo_atributo,
         coalesce((m->>'pontos')::int, 0), coalesce((m->>'acoes_extras')::smallint, 0),
         coalesce(m->>'efeito_md', ''), (v_tipo = 'NPC' and coalesce((m->>'visivel_ao_jogador')::boolean, false)), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'maestrias', '[]'::jsonb)) with ordinality as t(m, ord);

  insert into pericias_personagem
    (personagem_id, nome, nivel, atributo, efeito_md, custo, visivel_ao_jogador, ordem)
  select v_id, p->>'nome', (p->>'nivel')::smallint, (nullif(p->>'atributo', ''))::codigo_atributo,
         coalesce(p->>'efeito_md', ''), coalesce(p->>'custo', ''),
         (v_tipo = 'NPC' and coalesce((p->>'visivel_ao_jogador')::boolean, false)), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'pericias', '[]'::jsonb)) with ordinality as t(p, ord);

  insert into caminhos_personagem (personagem_id, caminho, nivel_dominio, anotacoes, ordem)
  select v_id, c->>'caminho', coalesce((c->>'nivel_dominio')::smallint, 0), coalesce(c->>'anotacoes', ''), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'caminhos', '[]'::jsonb)) with ordinality as t(c, ord);

  insert into campos_cabecalho (personagem_id, chave, valor, visivel_ao_jogador, ordem)
  select v_id, btrim(c->>'chave'), coalesce(c->>'valor', ''),
         (v_tipo = 'NPC' and coalesce((c->>'visivel_ao_jogador')::boolean, false)), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'cabecalho', '[]'::jsonb)) with ordinality as t(c, ord);

  v_ordem := 0;
  for v_secao in select value from jsonb_array_elements(coalesce(p_ficha->'secoes', '[]'::jsonb)) loop
    insert into secoes (personagem_id, nome, visivel_ao_jogador, ordem)
      values (v_id, btrim(v_secao->>'nome'), (v_tipo = 'NPC' and coalesce((v_secao->>'visivel_ao_jogador')::boolean, false)), v_ordem)
      returning id into v_secao_id;
    v_ordem := v_ordem + 1;
    v_ordem_entrada := 0;
    for v_entrada in select value from jsonb_array_elements(coalesce(v_secao->'entradas', '[]'::jsonb)) loop
      insert into entradas (secao_id, titulo, campos, descricao_md, ordem)
        values (v_secao_id, btrim(v_entrada->>'titulo'), coalesce(v_entrada->'campos', '[]'::jsonb),
                coalesce(v_entrada->>'descricao_md', ''), v_ordem_entrada);
      v_ordem_entrada := v_ordem_entrada + 1;
    end loop;
  end loop;

  if p_ficha ? 'anotacoes' then
    insert into textos_personagem (personagem_id, tipo, texto_md, visivel_ao_jogador)
      values (v_id, 'anotacoes', coalesce(p_ficha->'anotacoes'->>'texto_md', ''),
              (v_tipo = 'NPC' and coalesce((p_ficha->'anotacoes'->>'visivel_ao_jogador')::boolean, false)));
  end if;

  if coalesce(p_ficha->>'notas_mestre', '') <> '' then
    insert into notas_mestre (personagem_id, texto_md) values (v_id, p_ficha->>'notas_mestre');
  end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_ficha->'itens', '[]'::jsonb)) loop
    v_item_id := gerar_id_item();
    insert into itens (id, nome, descricao_md, personagem_id, ativo, visivel_ao_jogador, categoria, dado_arma, bonus,
                       atributo_dano)
      values (v_item_id, btrim(v_item->>'nome'), coalesce(v_item->>'descricao_md', ''), v_id,
              coalesce((v_item->>'ativo')::boolean, true), (v_tipo = 'NPC' and coalesce((v_item->>'visivel_ao_jogador')::boolean, false)),
              coalesce(v_item->>'categoria', 'item'), nullif(v_item->>'dado_arma', ''), coalesce(v_item->>'bonus', ''),
              nullif(v_item->>'atributo_dano', ''));
    v_ordem := 0;
    for v_efeito in select value from jsonb_array_elements(coalesce(v_item->'efeitos', '[]'::jsonb)) loop
      insert into efeitos_item (item_id, alvo, tipo, valor, ordem)
        values (v_item_id, v_efeito->>'alvo', v_efeito->>'tipo', (v_efeito->>'valor')::numeric, v_ordem);
      v_ordem := v_ordem + 1;
    end loop;
  end loop;

  return v_id;
end $$;

revoke all on function importar_ficha(jsonb) from public, anon;
grant execute on function importar_ficha(jsonb) to authenticated, service_role;
