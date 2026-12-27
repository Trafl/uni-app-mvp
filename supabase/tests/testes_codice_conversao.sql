-- Suíte da conversão das bases (F17.9). A conversão tem a própria transação;
-- por isso, esta suíte monta as fichas, e o arquivo da conversão entra no meio,
-- duas vezes, para provar que repetir não muda nada. No Git Bash:
--
--   sed '/^-- CONVERSAO$/{
--   r supabase/conversoes/f17_9_bases_codice.sql
--   }' supabase/tests/testes_codice_conversao.sql \
--     | docker exec -i supabase_db_uni-app-mvp psql -U postgres -v ON_ERROR_STOP=1
--
-- Atenção: converte também as fichas do banco em que roda. Só no Supabase local.
create or replace function pg_temp.check_(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS: %', p_msg;
  else raise exception 'FAIL: %', p_msg; end if;
end $$;

delete from personagens where nome like '%F179C';
insert into personagens (id, tipo, nome) values
  ('b1790001-0000-4000-8000-000000000001', 'NPC', 'Fisica F179C'),
  ('b1790002-0000-4000-8000-000000000002', 'NPC', 'Magica F179C'),
  ('b1790003-0000-4000-8000-000000000003', 'NPC', 'Thorne F179C'),
  ('b1790004-0000-4000-8000-000000000004', 'NPC', 'Dois resets F179C'),
  ('b1790005-0000-4000-8000-000000000005', 'NPC', 'Nova F179C');
update ficha_sistema s set bases_codice = false, classe_tipo = v.classe, nivel = v.nivel, resets = v.resets,
  hp_base = v.hp, estamina_base = v.est, hp_atual = 77
from (values
  ('b1790001-0000-4000-8000-000000000001'::uuid, 'fisico', 127, 1, 2200, 1480),
  ('b1790002-0000-4000-8000-000000000002'::uuid, 'magico', 113, 1, 75, 40),
  ('b1790003-0000-4000-8000-000000000003'::uuid, 'magico', 150, 1, 11250, 0),
  ('b1790004-0000-4000-8000-000000000004'::uuid, 'fisico', 1, 2, 0, 0)
) as v(id, classe, nivel, resets, hp, est)
where s.personagem_id = v.id;
insert into bonus_ficha (personagem_id, campo, valor, nota) values
  ('b1790003-0000-4000-8000-000000000003', 'pm', 600, 'Diferença da ficha original'),
  ('b1790003-0000-4000-8000-000000000003', 'pm', 50, 'Anel'),
  ('b1790001-0000-4000-8000-000000000001', 'pm', 600, 'Diferença da ficha original');
-- Versões como as de antes da F17.9, e uma de antes da v1.39 (sem "sistema").
insert into fichas_versoes (personagem_id, nome, conteudo)
select s.personagem_id, 'antiga F179C', jsonb_build_object(
  'atributos', '[]'::jsonb,
  'sistema', to_jsonb(s) - 'personagem_id' - 'atualizado_em' - 'pm_base' - 'bases_codice',
  'bonus', (select coalesce(jsonb_agg(to_jsonb(b)), '[]'::jsonb) from bonus_ficha b where b.personagem_id = s.personagem_id))
from ficha_sistema s join personagens p on p.id = s.personagem_id where p.nome like '%F179C';
insert into fichas_versoes (personagem_id, nome, conteudo)
values ('b1790001-0000-4000-8000-000000000001', 'sem sistema F179C', '{"atributos": []}');

-- CONVERSAO
-- CONVERSAO

select pg_temp.check_(
  (select jsonb_object_agg(split_part(p.nome, ' F179C', 1), jsonb_build_array(s.hp_base, s.estamina_base, s.pm_base)) =
     '{"Fisica": [32000, 600, 600], "Magica": [11250, 300, 600], "Thorne": [11250, 300, 600],
       "Dois resets": [89600, 600, 600], "Nova": [1200, 600, 600]}'::jsonb
   from ficha_sistema s join personagens p on p.id = s.personagem_id where p.nome like '%F179C'),
  'bases convertidas uma vez só, por classe e resets; a ficha nova não muda');
select pg_temp.check_(not exists (select 1 from ficha_sistema where not bases_codice), 'nenhuma ficha ficou sem converter');
select pg_temp.check_(
  (select bool_and(hp_atual = 77) from ficha_sistema s join personagens p on p.id = s.personagem_id
   where p.nome like '%F179C' and p.nome not like 'Nova%'), 'os valores atuais não mudam');
select pg_temp.check_(
  (select array_agg(nota) = array['Anel'] from bonus_ficha where personagem_id = 'b1790003-0000-4000-8000-000000000003')
  and (select count(*) = 1 from bonus_ficha where personagem_id = 'b1790001-0000-4000-8000-000000000001'),
  'só o bônus da base sai, e só do Thorne');
select pg_temp.check_(
  not exists (
    select 1 from fichas_versoes v join ficha_sistema s using (personagem_id)
    where v.nome = 'antiga F179C' and s.personagem_id <> 'b1790005-0000-4000-8000-000000000005'
      and (v.conteudo->'sistema'->>'hp_base')::int is distinct from s.hp_base)
  and (select count(*) = 5 from fichas_versoes where nome = 'antiga F179C' and (conteudo->'sistema'->>'bases_codice')::boolean),
  'as versões guardadas passam pela mesma conta');
select pg_temp.check_(
  (select jsonb_array_length(conteudo->'bonus') = 1 from fichas_versoes
   where nome = 'antiga F179C' and personagem_id = 'b1790003-0000-4000-8000-000000000003'),
  'o bônus da base sai também das versões do Thorne');
select pg_temp.check_(
  (select conteudo = '{"atributos": []}'::jsonb from fichas_versoes where nome = 'sem sistema F179C'),
  'versão de antes da v1.39 não muda');

delete from personagens where nome like '%F179C';
