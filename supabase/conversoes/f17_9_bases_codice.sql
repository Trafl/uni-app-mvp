-- Conversão única das fichas para as bases do Códice (F17.9; spec v1.40, 5.11).
--
-- ANTES: guarde um backup do banco e um do app (Sistema > Backup do mestre). Com o
-- do app, scripts/relatorio-codice.ts mostra o antes e o depois de cada ficha.
-- QUANDO: logo depois da migração 20270104000000_contas_codice.sql, junto da
-- publicação do código. COMO: cole tudo no SQL Editor do Supabase e rode.
--
-- O que faz, só nas fichas e versões ainda não convertidas (bases_codice falso):
--   HP base: soma os níveis dos ciclos anteriores (200 ou 75 por nível), menos
--     nas fichas da lista abaixo, que já os têm na base;
--   Estamina base: 600 na classe Física, 300 na Mágica;
--   Base de PM: 600;
--   Bônus manual de 600 de PM do Thorne: sai, porque a base de PM o substitui.
-- As versões guardadas passam pela mesma conta, para que restaurar uma delas não
-- traga a base antiga. Nada mais muda. Rodar de novo não muda nada.
-- Se algo falhar, nada é gravado.

begin;

-- Fichas em que a HP base já traz os ciclos anteriores. O nome vale do começo.
-- Se a ficha não existir ou houver mais de uma com o nome, a conversão para.
create temp table base_pronta (nome text primary key, tirar_bonus_pm boolean not null) on commit drop;
insert into base_pronta values
  ('Thorne', true)
  -- Tire os dois traços se a ficha original do Icarus confirmar a HP base de 32.000:
  -- , ('Icarus', false)
;

create temp table fichas_prontas on commit drop as
select p.id, b.nome, b.tirar_bonus_pm
from base_pronta b join personagens p on p.nome ilike b.nome || '%';

do $$
declare v text;
begin
  select string_agg(format('%s (%s fichas)', b.nome, coalesce(f.n, 0)), ', ') into v
  from base_pronta b
  left join (select nome, count(*) as n from fichas_prontas group by nome) f using (nome)
  where coalesce(f.n, 0) <> 1;
  if v is not null then
    raise exception 'Confira a lista base_pronta: cada nome precisa achar uma ficha só. Problema em: %', v;
  end if;
end $$;

create or replace function pg_temp.bases_do_codice(s jsonb, p_base_pronta boolean) returns jsonb
language sql immutable as $$
  select s || jsonb_build_object(
    'hp_base', (s->>'hp_base')::integer + case when p_base_pronta then 0 else
      case when s->>'classe_tipo' = 'magico' then 75 else 200 end
      * (select coalesce(sum(n - 1), 0)::integer
         from unnest(array[150, 300, 450, 600, 750, 900, 999]) with ordinality as r(n, i)
         where i <= (s->>'resets')::integer) end,
    'estamina_base', case when s->>'classe_tipo' = 'magico' then 300 else 600 end,
    'pm_base', 600,
    'bases_codice', true)
$$;

create or replace function pg_temp.eh_bonus_da_base(p_campo text, p_valor numeric, p_nota text) returns boolean
language sql immutable as $$
  select p_campo = 'pm' and p_valor = 600 and p_nota ilike 'Diferença da ficha original%'
$$;

create temp table antes on commit drop as
select personagem_id, hp_base, estamina_base from ficha_sistema where not bases_codice;

-- O bônus sai antes, enquanto ainda dá para saber quais fichas não foram convertidas.
delete from bonus_ficha b
using fichas_prontas f, antes a
where f.id = b.personagem_id and f.tirar_bonus_pm and a.personagem_id = b.personagem_id
  and pg_temp.eh_bonus_da_base(b.campo, b.valor, b.nota);

update ficha_sistema s
set hp_base = (n.novo->>'hp_base')::integer,
    estamina_base = (n.novo->>'estamina_base')::integer,
    pm_base = (n.novo->>'pm_base')::integer,
    bases_codice = true
from (
  select x.personagem_id,
         pg_temp.bases_do_codice(to_jsonb(x), exists (select 1 from fichas_prontas f where f.id = x.personagem_id)) as novo
  from ficha_sistema x where not x.bases_codice
) n
where n.personagem_id = s.personagem_id;

-- Versões de antes da v1.39 não têm "sistema" e não mexem nas bases ao restaurar.
update fichas_versoes v
set conteudo = v.conteudo
  || jsonb_build_object('sistema', pg_temp.bases_do_codice(v.conteudo->'sistema',
       exists (select 1 from fichas_prontas f where f.id = v.personagem_id)))
  || case when v.conteudo ? 'bonus'
       and exists (select 1 from fichas_prontas f where f.id = v.personagem_id and f.tirar_bonus_pm)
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
       a.estamina_base as estamina_base_antes, s.estamina_base as estamina_base_depois, s.pm_base
from antes a
join ficha_sistema s using (personagem_id)
join personagens p on p.id = s.personagem_id;

commit;

select * from resultado order by tipo desc, nome;
