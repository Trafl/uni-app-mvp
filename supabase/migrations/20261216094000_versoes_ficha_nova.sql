-- Reforma da ficha (spec v1.39, F2R.7): versões passam a guardar os dados
-- novos — sistema (ficha_sistema), bonus, lista_maestrias, lista_pericias e
-- caminhos — sem apagar as chaves antigas (maestrias/pericias em texto).
-- restaurar_versao: para cada chave nova, se existir no JSON apaga e reinsere;
-- se não existir (versão antiga), não toca nas linhas atuais (plano 3.8).

create or replace function salvar_versao(p_personagem uuid, p_nome text default null)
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
        'codigo', a.codigo, 'valor', a.valor, 'dado', a.dado,
        'principal', a.principal, 'destaque', a.principal)), '[]'::jsonb)
      from atributos_personagem a where a.personagem_id = p_personagem),
    'sistema', (
      select to_jsonb(s) - 'personagem_id' - 'atualizado_em'
      from ficha_sistema s where s.personagem_id = p_personagem),
    'bonus', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', b.id, 'campo', b.campo, 'valor', b.valor,
        'nota', b.nota, 'ordem', b.ordem) order by b.ordem, b.id), '[]'::jsonb)
      from bonus_ficha b where b.personagem_id = p_personagem),
    'lista_maestrias', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'nome', m.nome, 'tipo', m.tipo, 'raridade', m.raridade,
        'nivel', m.nivel, 'atributo', m.atributo, 'pontos', m.pontos,
        'acoes_extras', m.acoes_extras, 'efeito_md', m.efeito_md,
        'ordem', m.ordem, 'visivel_ao_jogador', m.visivel_ao_jogador)
        order by m.ordem nulls last, m.criado_em, m.id), '[]'::jsonb)
      from maestrias_personagem m where m.personagem_id = p_personagem),
    'lista_pericias', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'nome', p.nome, 'nivel', p.nivel, 'atributo', p.atributo,
        'efeito_md', p.efeito_md, 'custo', p.custo,
        'ordem', p.ordem, 'visivel_ao_jogador', p.visivel_ao_jogador)
        order by p.ordem nulls last, p.criado_em, p.id), '[]'::jsonb)
      from pericias_personagem p where p.personagem_id = p_personagem),
    'caminhos', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'caminho', c.caminho, 'nivel_dominio', c.nivel_dominio,
        'anotacoes', c.anotacoes, 'ordem', c.ordem)
        order by c.ordem nulls last, c.caminho), '[]'::jsonb)
      from caminhos_personagem c where c.personagem_id = p_personagem),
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
      polaridade                = coalesce(v_sistema->>'polaridade', '')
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
