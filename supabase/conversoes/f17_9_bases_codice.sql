-- Conversão única das fichas para as bases do Códice (F17.9; spec v1.40, 5.11).
--
-- ANTES: guarde um backup do banco e um do app (Sistema > Backup do mestre). Com o
-- do app, scripts/relatorio-codice.ts mostra o antes e o depois de cada ficha.
-- QUANDO: logo depois da migração 20270104000000_contas_codice.sql, junto da
-- publicação do código. COMO: cole tudo no SQL Editor do Supabase e rode.
--
-- O que faz, só nas fichas e versões ainda não convertidas (bases_codice falso):
--   HP base: soma os níveis dos ciclos anteriores (200 ou 75 por nível);
--   Estamina base: 600 na classe Física, 300 na Mágica;
--   Base de PM: 600, também com reset (mestre, 26/12/2026: é a base das fichas que
--     já existem). Os próximos resets somam a ela, pelo "Registrar reset";
--   Fichas da lista "ajustes", abaixo: o que o mestre respondeu para cada uma.
-- As versões guardadas passam pela mesma conta, para que restaurar uma delas não
-- traga a base antiga; só o bônus de vilão novo e os efeitos da armadura do Black não
-- entram nelas. Nada mais muda. Rodar de novo não muda nada.
-- Se algo falhar, nada é gravado.

begin;

-- Ajustes por ficha, com as respostas do mestre de 29/12/2026. O nome vale do
-- começo, entre as fichas ativas ou entre as arquivadas. Cada linha precisa achar
-- uma ficha só; se não achar, ou achar mais de uma, a conversão para.
--   base_pronta: a HP base já traz os ciclos anteriores;
--   tirar_bonus_pm: sai o bônus manual de 600 de PM, que a base de PM substitui;
--   hp_base, pm_base, nivel_energetico, categoria: o valor final;
--   manter_vida, manter_estamina: o valor atual gravado vira o máximo, com um
--     "Bônus de vilão" do que falta.
create temp table ajustes (
  nome text, ativo boolean, base_pronta boolean, tirar_bonus_pm boolean,
  hp_base integer, pm_base integer, nivel_energetico smallint, categoria text,
  manter_vida boolean, manter_estamina boolean,
  primary key (nome, ativo)
) on commit drop;
insert into ajustes values
  ('Thorne',  true,  true,  true,  null,  null, null, null, false, false),
  ('Icarus',  true,  false, false, 32000, null, null, null, false, false),
  ('Icarus',  false, true,  false, null,  null, null, null, false, false),
  ('Daberu',  true,  false, false, 1500,  null, null, null, false, false),
  ('Trafal',  true,  false, false, null,  null, 0,    'C',  false, false),
  -- A base que mantém a Vida de hoje: o máximo menos o que os cálculos já somam.
  ('Black',   true,  false, false, 29800, null, 3,    'D',  false, false),
  -- 600 + 4 × 299: o mestre fixou o PM em 8.600, que conta só o segundo ciclo.
  ('Salazar', true,  false, false, null,  1796, null, null, true,  true),
  ('Glacies', true,  false, false, null,  null, null, null, true,  true),
  ('Varg',    true,  false, false, null,  null, null, null, true,  false),
  ('Lykaon',  true,  false, false, null,  null, 1,    'A',  true,  true);

create temp table fichas_ajustadas on commit drop as
select p.id, a.* from ajustes a join personagens p on p.ativo = a.ativo and p.nome ilike a.nome || '%';

do $$
declare v text;
begin
  select string_agg(format('%s %s (%s fichas)', a.nome, case when a.ativo then 'ativo' else 'arquivado' end, coalesce(f.n, 0)), ', ')
  into v
  from ajustes a
  left join (select nome, ativo, count(*) as n from fichas_ajustadas group by nome, ativo) f using (nome, ativo)
  where coalesce(f.n, 0) <> 1;
  if v is not null then
    raise exception 'Confira a lista ajustes: cada linha precisa achar uma ficha só. Problema em: %', v;
  end if;
end $$;

create or replace function pg_temp.bases_do_codice(s jsonb, p_id uuid) returns jsonb
language sql stable as $$
  select s || jsonb_build_object(
    'hp_base', coalesce(a.hp_base, (s->>'hp_base')::integer + case when a.base_pronta then 0 else
      case when s->>'classe_tipo' = 'magico' then 75 else 200 end * c.niveis end),
    'estamina_base', case when s->>'classe_tipo' = 'magico' then 300 else 600 end,
    'pm_base', coalesce(a.pm_base, 600),
    'bases_codice', true)
    || jsonb_strip_nulls(jsonb_build_object('nivel_energetico', a.nivel_energetico, 'categoria_energia', a.categoria))
  from (
    select coalesce(sum(n - 1), 0)::integer as niveis
    from unnest(array[150, 300, 450, 600, 750, 900, 999]) with ordinality as r(n, i)
    where i <= (s->>'resets')::integer
  ) c left join fichas_ajustadas a on a.id = p_id
$$;

create or replace function pg_temp.eh_bonus_da_base(p_campo text, p_valor numeric, p_nota text) returns boolean
language sql immutable as $$
  select p_campo = 'pm' and p_valor = 600 and p_nota ilike 'Diferença da ficha original%'
$$;

create temp table antes on commit drop as
select personagem_id, hp_base, estamina_base from ficha_sistema where not bases_codice;

-- O bônus sai antes, enquanto ainda dá para saber quais fichas não foram convertidas.
delete from bonus_ficha b
using fichas_ajustadas f, antes a
where f.id = b.personagem_id and f.tirar_bonus_pm and a.personagem_id = b.personagem_id
  and pg_temp.eh_bonus_da_base(b.campo, b.valor, b.nota);

update ficha_sistema s
set hp_base = (n.novo->>'hp_base')::integer,
    estamina_base = (n.novo->>'estamina_base')::integer,
    pm_base = (n.novo->>'pm_base')::integer,
    nivel_energetico = (n.novo->>'nivel_energetico')::smallint,
    categoria_energia = n.novo->>'categoria_energia',
    bases_codice = true
from (
  select x.personagem_id,
         pg_temp.bases_do_codice(to_jsonb(x), x.personagem_id) as novo
  from ficha_sistema x where not x.bases_codice
) n
where n.personagem_id = s.personagem_id;

-- Vida e Estamina mantidas: o que falta entre o máximo novo e o atual gravado. Conta
-- os bônus manuais; equipamento não entra, porque nenhuma destas fichas tem efeito
-- de Vida, de Estamina ou de CON.
create temp table mantidos on commit drop as
select s.personagem_id, f.nome, r.campo, r.atual - r.calculado
    - coalesce((select sum(b.valor) from bonus_ficha b where b.personagem_id = s.personagem_id and b.campo = r.campo), 0) as falta
from ficha_sistema s
join antes a using (personagem_id)
join fichas_ajustadas f on f.id = s.personagem_id
cross join lateral (
  select greatest(0, coalesce((select t.valor from atributos_personagem t
    where t.personagem_id = s.personagem_id and t.codigo = 'CON'), 0)) as con
) c
cross join lateral (values
  ('hp', f.manter_vida, s.hp_atual,
    s.hp_base + case when s.classe_tipo = 'magico' then 75 else 200 end * (s.nivel - 1)
      + 500 * (c.con / 100) + 1000 * s.resets),
  ('estamina', f.manter_estamina, s.estamina_atual, s.estamina_base + 8 * c.con + 500 * s.resets)
) as r(campo, manter, atual, calculado)
where r.manter;

do $$
declare v text;
begin
  select string_agg(format('%s (%s)', nome, campo), ', ') into v from mantidos where coalesce(falta, 0) <= 0;
  if v is not null then
    raise exception 'Valor atual vazio ou abaixo do máximo novo, sem o que manter: %', v;
  end if;
end $$;

insert into bonus_ficha (personagem_id, campo, valor, nota, ordem)
select personagem_id, campo, falta, 'Bônus de vilão',
       (select coalesce(max(b.ordem), -1) from bonus_ficha b where b.personagem_id = m.personagem_id)
       + row_number() over (partition by personagem_id order by campo desc)
from mantidos m;

-- Toda defesa entra na redução física e na mágica: os "+15% de defesa" da armadura
-- do Black, que eram só texto, viram os dois efeitos.
create temp table armadura on commit drop as
select i.id from itens i
join fichas_ajustadas f on f.id = i.personagem_id and f.nome = 'Black'
join antes a on a.personagem_id = f.id
where i.nome ilike 'Armadura negra%' and i.categoria = 'equipamento';

do $$
begin
  if exists (select 1 from antes a join fichas_ajustadas f on f.id = a.personagem_id where f.nome = 'Black')
     and (select count(*) from armadura) <> 1 then
    raise exception 'O Black precisa ter um equipamento só com o nome Armadura negra.';
  end if;
  if exists (select 1 from efeitos_item e join armadura m on m.id = e.item_id where e.alvo in ('reducao_fisica', 'reducao_magica')) then
    raise exception 'A Armadura negra já tem efeito de redução: confira antes, para não somar duas vezes.';
  end if;
end $$;

insert into efeitos_item (item_id, alvo, tipo, valor, ordem)
select m.id, d.alvo, 'fixo', 15,
       (select coalesce(max(e.ordem), -1) from efeitos_item e where e.item_id = m.id) + d.n
from armadura m, (values ('reducao_fisica', 1), ('reducao_magica', 2)) as d(alvo, n);

-- Versões de antes da v1.39 não têm "sistema" e não mexem nas bases ao restaurar.
update fichas_versoes v
set conteudo = v.conteudo
  || jsonb_build_object('sistema', pg_temp.bases_do_codice(v.conteudo->'sistema', v.personagem_id))
  || case when v.conteudo ? 'bonus'
       and exists (select 1 from fichas_ajustadas f where f.id = v.personagem_id and f.tirar_bonus_pm)
     then jsonb_build_object('bonus', (
       select coalesce(jsonb_agg(b order by i), '[]'::jsonb)
       from jsonb_array_elements(v.conteudo->'bonus') with ordinality as t(b, i)
       where not pg_temp.eh_bonus_da_base(b->>'campo', (b->>'valor')::numeric, coalesce(b->>'nota', ''))))
     else '{}'::jsonb end
where jsonb_typeof(v.conteudo->'sistema') = 'object'
  and not coalesce((v.conteudo->'sistema'->>'bases_codice')::boolean, false);

drop table if exists pg_temp.resultado;
create temp table resultado as
select p.tipo, p.nome, s.classe_tipo, s.nivel, s.resets,
       a.hp_base as hp_base_antes, s.hp_base as hp_base_depois,
       a.estamina_base as estamina_base_antes, s.estamina_base as estamina_base_depois, s.pm_base,
       s.nivel_energetico, s.categoria_energia,
       (select falta from mantidos m where m.personagem_id = s.personagem_id and m.campo = 'hp') as bonus_de_vida,
       (select falta from mantidos m where m.personagem_id = s.personagem_id and m.campo = 'estamina') as bonus_de_estamina
from antes a
join ficha_sistema s using (personagem_id)
join personagens p on p.id = s.personagem_id;

commit;

select * from resultado order by tipo desc, nome;
