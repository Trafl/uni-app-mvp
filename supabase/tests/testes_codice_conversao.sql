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

delete from itens where id = 'F179CARMOR';
delete from personagens where nome like '%F179C';
insert into personagens (id, tipo, nome) values
  ('b1790001-0000-4000-8000-000000000001', 'NPC', 'Fisica F179C'),
  ('b1790002-0000-4000-8000-000000000002', 'NPC', 'Magica F179C'),
  ('b1790003-0000-4000-8000-000000000003', 'NPC', 'Thorne F179C'),
  ('b1790004-0000-4000-8000-000000000004', 'NPC', 'Dois resets F179C'),
  ('b1790005-0000-4000-8000-000000000005', 'NPC', 'Nova F179C'),
  ('b1790006-0000-4000-8000-000000000006', 'NPC', 'Icarus F179C'),
  ('b1790008-0000-4000-8000-000000000008', 'NPC', 'Daberu F179C'),
  ('b1790009-0000-4000-8000-000000000009', 'NPC', 'Black F179C'),
  ('b179000a-0000-4000-8000-00000000000a', 'NPC', 'Salazar F179C'),
  ('b179000b-0000-4000-8000-00000000000b', 'NPC', 'Glacies F179C'),
  ('b179000c-0000-4000-8000-00000000000c', 'NPC', 'Varg F179C'),
  ('b179000d-0000-4000-8000-00000000000d', 'NPC', 'Lykaon F179C'),
  ('b179000e-0000-4000-8000-00000000000e', 'NPC', 'Trafal F179C');
insert into personagens (id, tipo, nome, ativo) values
  ('b1790007-0000-4000-8000-000000000007', 'NPC', 'Icarus velho F179C', false);
update ficha_sistema s set bases_codice = false, classe_tipo = v.classe, nivel = v.nivel, resets = v.resets,
  hp_base = v.hp, estamina_base = v.est, hp_atual = v.atual,
  estamina_atual = case when v.atual = 90000 then 9000 else 55 end, nivel_energetico = 0, categoria_energia = 'D'
from (values
  ('b1790001-0000-4000-8000-000000000001'::uuid, 'fisico', 127, 1, 2200, 1480, 77),
  ('b1790002-0000-4000-8000-000000000002'::uuid, 'magico', 113, 1, 75, 40, 77),
  ('b1790003-0000-4000-8000-000000000003'::uuid, 'magico', 150, 1, 11250, 0, 77),
  ('b1790004-0000-4000-8000-000000000004'::uuid, 'fisico', 1, 2, 0, 0, 77),
  ('b1790006-0000-4000-8000-000000000006', 'fisico', 10, 1, 0, 0, 77),
  ('b1790007-0000-4000-8000-000000000007', 'fisico', 10, 1, 32000, 0, 77),
  ('b1790008-0000-4000-8000-000000000008', 'fisico', 1, 0, 100, 100, 77),
  ('b1790009-0000-4000-8000-000000000009', 'fisico', 10, 1, 0, 0, 77),
  ('b179000a-0000-4000-8000-00000000000a', 'magico', 11, 2, 0, 0, 90000),
  ('b179000b-0000-4000-8000-00000000000b', 'magico', 11, 1, 0, 0, 90000),
  ('b179000c-0000-4000-8000-00000000000c', 'magico', 11, 1, 0, 0, 90000),
  ('b179000d-0000-4000-8000-00000000000d', 'fisico', 1, 0, 0, 0, 90000),
  ('b179000e-0000-4000-8000-00000000000e', 'fisico', 127, 1, 2200, 500, 77)
) as v(id, classe, nivel, resets, hp, est, atual)
where s.personagem_id = v.id;
insert into atributos_personagem (personagem_id, codigo, valor) values
  ('b179000a-0000-4000-8000-00000000000a', 'CON', 250)
  on conflict (personagem_id, codigo) do update set valor = excluded.valor;
insert into bonus_ficha (personagem_id, campo, valor, nota) values
  ('b179000b-0000-4000-8000-00000000000b', 'hp', 1000, 'Vilão'),
  ('b1790003-0000-4000-8000-000000000003', 'pm', 600, 'Diferença da ficha original'),
  ('b1790003-0000-4000-8000-000000000003', 'pm', 50, 'Anel'),
  ('b1790001-0000-4000-8000-000000000001', 'pm', 600, 'Diferença da ficha original');
insert into itens (id, personagem_id, nome, categoria, ativo, bonus) values
  ('F179CARMOR', 'b1790009-0000-4000-8000-000000000009', 'Armadura negra F179C', 'equipamento', true, '+15% de defesa');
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
       "Dois resets": [89600, 600, 600], "Nova": [1200, 600, 600],
       "Icarus": [32000, 600, 600], "Icarus velho": [32000, 600, 600], "Daberu": [1500, 600, 600],
       "Black": [29800, 600, 600], "Trafal": [32000, 600, 600], "Salazar": [33600, 300, 1796], "Glacies": [11175, 300, 600],
       "Varg": [11175, 300, 600], "Lykaon": [0, 600, 600]}'::jsonb
   from ficha_sistema s join personagens p on p.id = s.personagem_id where p.nome like '%F179C'),
  'bases convertidas uma vez só, por classe e resets; a ficha nova não muda');
select pg_temp.check_(not exists (select 1 from ficha_sistema where not bases_codice), 'nenhuma ficha ficou sem converter');
select pg_temp.check_(
  (select bool_and(coalesce(hp_atual, 0) = case when f.manter then 90000 else 77 end
                   and coalesce(estamina_atual, 0) = case when f.manter then 9000 else 55 end)
   from ficha_sistema s join personagens p on p.id = s.personagem_id
   cross join lateral (select p.nome ~ '^(Salazar|Glacies|Varg|Lykaon)' as manter) f
   where p.nome like '%F179C' and p.nome not like 'Nova%'),
  'os valores atuais não mudam');
-- Salazar: Vida 90.000 − (33.600 + 750 + 1.000 de CON + 2.000); Estamina 9.000 − (300 + 8 × 250 + 1.000).
-- Glacies: conta o bônus que já tinha. Varg: a Estamina não é mantida.
select pg_temp.check_(
  (select jsonb_object_agg(split_part(p.nome, ' F179C', 1) || ' ' || b.campo, b.valor::int) =
     '{"Salazar hp": 52650, "Glacies hp": 76075, "Varg hp": 77075, "Lykaon hp": 90000,
       "Salazar estamina": 5700, "Glacies estamina": 8200, "Lykaon estamina": 8400}'::jsonb and count(*) = 7
   from bonus_ficha b join personagens p on p.id = b.personagem_id
   where b.nota = 'Bônus de vilão' and p.nome like '%F179C'),
  'a Vida e a Estamina dos vilões são mantidas com um bônus só de cada, do que falta');
select pg_temp.check_(
  (select jsonb_object_agg(split_part(p.nome, ' F179C', 1), s.nivel_energetico || s.categoria_energia) =
     '{"Trafal": "0C", "Black": "3D", "Lykaon": "1A"}'::jsonb
   from ficha_sistema s join personagens p on p.id = s.personagem_id
   where p.nome like '%F179C' and p.nome not like 'Nova%' and (s.nivel_energetico, s.categoria_energia) <> (0, 'D')),
  'nível e categoria energética só nas fichas que o mestre corrigiu');
select pg_temp.check_(
  (select array_agg(alvo || ' ' || tipo || ' ' || valor::int order by ordem) = array['reducao_fisica fixo 15', 'reducao_magica fixo 15']
   from efeitos_item where item_id = 'F179CARMOR'),
  'a defesa da armadura do Black vira os dois efeitos, uma vez só');
select pg_temp.check_(
  (select array_agg(nota) = array['Anel'] from bonus_ficha where personagem_id = 'b1790003-0000-4000-8000-000000000003')
  and (select count(*) = 1 from bonus_ficha where personagem_id = 'b1790001-0000-4000-8000-000000000001'),
  'só o bônus da base sai, e só do Thorne');
select pg_temp.check_(
  not exists (
    select 1 from fichas_versoes v join ficha_sistema s using (personagem_id)
    where v.nome = 'antiga F179C' and s.personagem_id <> 'b1790005-0000-4000-8000-000000000005'
      and (v.conteudo->'sistema'->>'hp_base')::int is distinct from s.hp_base)
  and (select count(*) = 14 from fichas_versoes where nome = 'antiga F179C' and (conteudo->'sistema'->>'bases_codice')::boolean),
  'as versões guardadas passam pela mesma conta');
select pg_temp.check_(
  (select jsonb_array_length(conteudo->'bonus') = 1 from fichas_versoes
   where nome = 'antiga F179C' and personagem_id = 'b1790003-0000-4000-8000-000000000003'),
  'o bônus da base sai também das versões do Thorne');
select pg_temp.check_(
  (select conteudo = '{"atributos": []}'::jsonb from fichas_versoes where nome = 'sem sistema F179C'),
  'versão de antes da v1.39 não muda');

delete from itens where id = 'F179CARMOR';
delete from personagens where nome like '%F179C';
