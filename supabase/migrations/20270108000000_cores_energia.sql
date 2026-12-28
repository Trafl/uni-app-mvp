-- Cores de energia do PC (F16.11; item 4b de plano/proximas-atualizacoes.md).
-- Três códigos hexadecimais (#RRGGBB), guardados como a pessoa escolheu: núcleo,
-- braços e brilho da galáxia. Nulo = a cor de hoje; os três nulos = a galáxia
-- padrão, pintada pela polaridade. Podem se repetir. Clarear a cor escura é só
-- do desenho, no app.
--
-- RLS: nenhuma policy nova. As colunas seguem sistema_ler e sistema_editar
-- (mesma visibilidade dos atributos; escrita por pode_editar_ficha). Só a ficha
-- de PC mostra os seletores; isso é da tela.
--
-- Versões e backup: salvar_versao e o backup leem a linha inteira, então as
-- cores entram sem mudança. restaurar_versao só aplica as cores se a versão
-- tiver as chaves. A importação não muda.

alter table ficha_sistema
  add column cor_nucleo text null
    constraint ficha_sistema_cor_nucleo_check check (cor_nucleo ~ '^#[0-9A-Fa-f]{6}$'),
  add column cor_bracos text null
    constraint ficha_sistema_cor_bracos_check check (cor_bracos ~ '^#[0-9A-Fa-f]{6}$'),
  add column cor_brilho text null
    constraint ficha_sistema_cor_brilho_check check (cor_brilho ~ '^#[0-9A-Fa-f]{6}$');

-- Mesma função de 20270104000000_contas_codice.sql; só entram as três cores.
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
                                       then v_sistema->>'raca' else s.raca end,
      -- Códice (F17.9): versão de antes da conversão não traz as duas chaves.
      -- A marca falsa deixa a ficha para a próxima rodada da conversão.
      pm_base                   = coalesce((v_sistema->>'pm_base')::integer, 600),
      bases_codice              = coalesce((v_sistema->>'bases_codice')::boolean, false),
      -- Cores de energia (F16.11): versão sem as chaves mantém as cores atuais.
      cor_nucleo                = case when v_sistema ? 'cor_nucleo'
                                       then v_sistema->>'cor_nucleo' else s.cor_nucleo end,
      cor_bracos                = case when v_sistema ? 'cor_bracos'
                                       then v_sistema->>'cor_bracos' else s.cor_bracos end,
      cor_brilho                = case when v_sistema ? 'cor_brilho'
                                       then v_sistema->>'cor_brilho' else s.cor_brilho end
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
