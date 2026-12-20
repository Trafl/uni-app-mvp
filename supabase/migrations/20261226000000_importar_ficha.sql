-- Importação de ficha de PC ou NPC por JSON (pedido do dono, 20/12/2026).
--
-- O mestre importa PC (sempre atrelado ao e-mail de um jogador cadastrado e
-- sem PC ativo) ou NPC. O jogador sem PC ativo importa só o próprio PC, sem
-- notas do mestre. A importação sempre cria uma ficha nova: nunca
-- substitui nem apaga nada. Tudo roda numa transação só; qualquer erro desfaz
-- a importação inteira.
--
-- Formato: "unipolaris-ficha", versão 1. O app valida o JSON antes de chamar
-- (src/features/fichas/importacaoFicha.ts) e esta função confere de novo o
-- essencial; as demais regras vêm das CHECK constraints das tabelas.
-- O playbook que orienta a IA a montar o JSON fica em
-- public/playbook-importacao-ficha.md.
--
-- security invoker: as inserções seguem o RLS de quem importa (o jogador já
-- pode criar e editar o próprio PC ativo). Atributos e
-- ficha_sistema nascem pelas triggers de personagens e aqui só são
-- atualizados. Imagens, relações, conhecimentos e liberações ficam fora.

create or replace function gerar_id_item() returns text
language plpgsql volatile set search_path = public as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  v_id text;
begin
  loop
    select string_agg(substr(alfabeto, 1 + floor(random() * length(alfabeto))::int, 1), '')
      into v_id
      from generate_series(1, 10);
    exit when not exists (select 1 from itens where id = v_id);
  end loop;
  return v_id;
end $$;

create or replace function importar_ficha(p_ficha jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  v_tipo text := p_ficha->>'tipo';
  v_nome text := btrim(coalesce(p_ficha->>'nome', ''));
  v_dono text := lower(btrim(coalesce(p_ficha->>'dono_email', '')));
  v_id uuid;
  s jsonb := coalesce(p_ficha->'sistema', '{}'::jsonb);
  v_item jsonb;
  v_secao jsonb;
  v_secao_id uuid;
  v_entrada jsonb;
  v_ordem int;
  v_ordem_entrada int;
  v_codigo text;
  v_atributo jsonb;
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
         coalesce(m->>'efeito_md', ''), coalesce((m->>'visivel_ao_jogador')::boolean, false), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'maestrias', '[]'::jsonb)) with ordinality as t(m, ord);

  insert into pericias_personagem
    (personagem_id, nome, nivel, atributo, efeito_md, custo, visivel_ao_jogador, ordem)
  select v_id, p->>'nome', (p->>'nivel')::smallint, (nullif(p->>'atributo', ''))::codigo_atributo,
         coalesce(p->>'efeito_md', ''), coalesce(p->>'custo', ''),
         coalesce((p->>'visivel_ao_jogador')::boolean, false), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'pericias', '[]'::jsonb)) with ordinality as t(p, ord);

  insert into caminhos_personagem (personagem_id, caminho, nivel_dominio, anotacoes, ordem)
  select v_id, c->>'caminho', coalesce((c->>'nivel_dominio')::smallint, 0), coalesce(c->>'anotacoes', ''), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'caminhos', '[]'::jsonb)) with ordinality as t(c, ord);

  insert into campos_cabecalho (personagem_id, chave, valor, visivel_ao_jogador, ordem)
  select v_id, btrim(c->>'chave'), coalesce(c->>'valor', ''),
         coalesce((c->>'visivel_ao_jogador')::boolean, false), (ord - 1)::int
  from jsonb_array_elements(coalesce(p_ficha->'cabecalho', '[]'::jsonb)) with ordinality as t(c, ord);

  v_ordem := 0;
  for v_secao in select value from jsonb_array_elements(coalesce(p_ficha->'secoes', '[]'::jsonb)) loop
    insert into secoes (personagem_id, nome, visivel_ao_jogador, ordem)
      values (v_id, btrim(v_secao->>'nome'), coalesce((v_secao->>'visivel_ao_jogador')::boolean, false), v_ordem)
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
              coalesce((p_ficha->'anotacoes'->>'visivel_ao_jogador')::boolean, false));
  end if;

  if coalesce(p_ficha->>'notas_mestre', '') <> '' then
    insert into notas_mestre (personagem_id, texto_md) values (v_id, p_ficha->>'notas_mestre');
  end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_ficha->'itens', '[]'::jsonb)) loop
    insert into itens (id, nome, descricao_md, personagem_id, ativo, visivel_ao_jogador, categoria, dado_arma, bonus)
      values (gerar_id_item(), btrim(v_item->>'nome'), coalesce(v_item->>'descricao_md', ''), v_id,
              coalesce((v_item->>'ativo')::boolean, true), coalesce((v_item->>'visivel_ao_jogador')::boolean, false),
              coalesce(v_item->>'categoria', 'item'), nullif(v_item->>'dado_arma', ''), coalesce(v_item->>'bonus', ''));
  end loop;

  return v_id;
end $$;

revoke all on function importar_ficha(jsonb) from public, anon;
grant execute on function importar_ficha(jsonb) to authenticated;
revoke all on function gerar_id_item() from public, anon;
grant execute on function gerar_id_item() to authenticated;
