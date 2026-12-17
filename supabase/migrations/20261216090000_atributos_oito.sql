-- Reforma da ficha (spec v1.39, F2R.2): oito atributos (sem ENE), dado
-- validado, destaque -> principal e coluna de sacrifício.

-- 1) Dado: normaliza os valores existentes e valida contra a lista do Códice.
update atributos_personagem
set dado = case upper(trim(dado))
  when 'D4' then 'D4'
  when 'D6' then 'D6'
  when 'D8' then 'D8'
  when 'D10' then 'D10'
  when 'D12' then 'D12'
  when 'D20' then 'D20'
  when 'D100' then 'D100'
  else ''
end;

alter table atributos_personagem drop constraint atributos_personagem_dado_check;
alter table atributos_personagem
  add constraint atributos_personagem_dado_check
  check (dado in ('', 'D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100'));

-- 2) destaque -> principal.
alter table atributos_personagem rename column destaque to principal;

-- 3) Sacrifício: percentual acumulado, só registro (spec 5.8).
alter table atributos_personagem
  add column sacrificio_percentual numeric(5, 2) not null default 0
  check (sacrificio_percentual >= 0);

-- 4) Enum sem ENE. O Postgres não remove valor de enum: a coluna vira text,
-- o tipo é recriado com os oito valores e a coluna volta ao enum.
alter table atributos_personagem alter column codigo type text;
delete from atributos_personagem where codigo = 'ENE';
drop type codigo_atributo;
create type codigo_atributo as enum ('FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR');
alter table atributos_personagem
  alter column codigo type codigo_atributo using codigo::codigo_atributo;

-- 5) Versões: salvar grava 'principal' (mantém 'destaque' para versões lidas
-- por versões antigas do app); restaurar aceita os dois e ignora códigos fora
-- do enum atual e dados inválidos, para versões anteriores à migração.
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
