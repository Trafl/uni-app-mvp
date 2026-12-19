-- Suíte da facção da ficha (UI.8): ficha_sistema.faccao.
-- Rodar como postgres no Supabase local. Reexecutável: fixtures com ids fixos
-- e limpeza no início. Casos da spec de interface, seção 6.1: mestre, jogador
-- (dono do PC), NPC liberado com atributos liberados e NPC sem atributos
-- liberados; valor fora da lista é recusado; versão antiga restaura sem erro.
create or replace function as_(p_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('email', p_email)::text, false);
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, false);
  execute 'set role authenticated';
end $$;

create or replace function como_postgres() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', false);
end $$;

create or replace function check_(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS: %', p_msg;
  else raise exception 'FAIL: %', p_msg; end if;
end $$;

create or replace function t_erro(p_sql text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return true;
end $$;

-- ---------- cenário ----------
select como_postgres();
insert into usuarios_autorizados (email, papel) values
  ('ui8.mestre@exemplo.com', 'mestre'),
  ('ui8.dona@exemplo.com', 'jogador'),
  ('ui8.outra@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador) values
  ('a8000001-0000-4000-8000-000000000001', 'PC',  'PC da Dona UI8',      'ui8.dona@exemplo.com', false),
  ('a8000002-0000-4000-8000-000000000002', 'NPC', 'NPC Atributos UI8',   null,                   true),
  ('a8000003-0000-4000-8000-000000000003', 'NPC', 'NPC Sem Atrib UI8',   null,                   true)
on conflict (id) do nothing;
update personagens set liberado_ao_jogador = true, atributos_liberados_ao_jogador = true
where id = 'a8000002-0000-4000-8000-000000000002';
update personagens set liberado_ao_jogador = true, atributos_liberados_ao_jogador = false
where id = 'a8000003-0000-4000-8000-000000000003';

update ficha_sistema set faccao = null
where personagem_id in ('a8000001-0000-4000-8000-000000000001',
                        'a8000002-0000-4000-8000-000000000002',
                        'a8000003-0000-4000-8000-000000000003');
update ficha_sistema set faccao = 'lunar' where personagem_id = 'a8000002-0000-4000-8000-000000000002';
update ficha_sistema set faccao = 'solar' where personagem_id = 'a8000003-0000-4000-8000-000000000003';
delete from fichas_versoes where personagem_id = 'a8000001-0000-4000-8000-000000000001';

select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001') is null,
  'ficha nova começa sem facção');

-- ---------- lista fechada ----------
select check_(t_erro($q$update ficha_sistema set faccao = 'neutro'
  where personagem_id = 'a8000001-0000-4000-8000-000000000001'$q$),
  'valor fora da lista é recusado');
select check_(t_erro($q$update ficha_sistema set faccao = 'Solar'
  where personagem_id = 'a8000001-0000-4000-8000-000000000001'$q$),
  'valor com maiúscula é recusado');
select check_(t_erro($q$update ficha_sistema set faccao = ''
  where personagem_id = 'a8000001-0000-4000-8000-000000000001'$q$),
  'texto vazio é recusado (sem facção é nulo)');

-- ---------- jogador: lê e grava a do próprio PC ----------
select as_('ui8.dona@exemplo.com');
update ficha_sistema set faccao = 'solar' where personagem_id = 'a8000001-0000-4000-8000-000000000001';
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001') = 'solar',
  'jogadora grava e lê a facção do próprio PC');
update ficha_sistema set faccao = null where personagem_id = 'a8000001-0000-4000-8000-000000000001';
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001') is null,
  'jogadora tira a facção do próprio PC');
update ficha_sistema set faccao = 'solar' where personagem_id = 'a8000001-0000-4000-8000-000000000001';

-- ---------- NPC liberado com atributos liberados: lê, não grava ----------
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000002-0000-4000-8000-000000000002') = 'lunar',
  'jogadora lê a facção de NPC com atributos liberados');
update ficha_sistema set faccao = 'solar' where personagem_id = 'a8000002-0000-4000-8000-000000000002';

-- ---------- NPC sem atributos liberados: não lê, não grava ----------
select check_(
  not exists (select 1 from ficha_sistema where personagem_id = 'a8000003-0000-4000-8000-000000000003'),
  'jogadora não lê a facção de NPC sem atributos liberados');
update ficha_sistema set faccao = 'lunar' where personagem_id = 'a8000003-0000-4000-8000-000000000003';

-- ---------- outra jogadora: não lê nem grava PC alheio ----------
select as_('ui8.outra@exemplo.com');
select check_(
  not exists (select 1 from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001'),
  'outra jogadora não lê a facção de PC alheio');
update ficha_sistema set faccao = 'lunar' where personagem_id = 'a8000001-0000-4000-8000-000000000001';

select como_postgres();
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000002-0000-4000-8000-000000000002') = 'lunar',
  'jogadora não altera a facção de NPC liberado');
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000003-0000-4000-8000-000000000003') = 'solar',
  'jogadora não altera a facção de NPC sem atributos liberados');
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001') = 'solar',
  'outra jogadora não altera a facção de PC alheio');

-- ---------- mestre: lê e grava em PC e NPC ----------
select as_('ui8.mestre@exemplo.com');
select check_(
  (select count(*) from ficha_sistema
   where personagem_id in ('a8000001-0000-4000-8000-000000000001',
                           'a8000002-0000-4000-8000-000000000002',
                           'a8000003-0000-4000-8000-000000000003')
     and faccao is not null) = 3,
  'mestre lê a facção de PC e dos dois NPCs');
update ficha_sistema set faccao = 'solar' where personagem_id = 'a8000002-0000-4000-8000-000000000002';
update ficha_sistema set faccao = null   where personagem_id = 'a8000003-0000-4000-8000-000000000003';
select como_postgres();
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000002-0000-4000-8000-000000000002') = 'solar'
  and (select faccao from ficha_sistema where personagem_id = 'a8000003-0000-4000-8000-000000000003') is null,
  'mestre grava e tira a facção de NPC');

-- ---------- versões ----------
select as_('ui8.dona@exemplo.com');
select salvar_versao('a8000001-0000-4000-8000-000000000001', 'Solar UI8');
select check_(
  (select conteudo->'sistema'->>'faccao' from fichas_versoes
   where personagem_id = 'a8000001-0000-4000-8000-000000000001' and nome = 'Solar UI8') = 'solar',
  'salvar_versao grava a facção dentro de sistema');

update ficha_sistema set faccao = 'lunar' where personagem_id = 'a8000001-0000-4000-8000-000000000001';
select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'a8000001-0000-4000-8000-000000000001' and nome = 'Solar UI8'));
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001') = 'solar',
  'restaurar_versao aplica a facção da versão');

-- Versão sem facção explícita (nula) tira a facção ao restaurar.
update ficha_sistema set faccao = null where personagem_id = 'a8000001-0000-4000-8000-000000000001';
select salvar_versao('a8000001-0000-4000-8000-000000000001', 'Sem faccao UI8');
update ficha_sistema set faccao = 'lunar' where personagem_id = 'a8000001-0000-4000-8000-000000000001';
select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'a8000001-0000-4000-8000-000000000001' and nome = 'Sem faccao UI8'));
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001') is null,
  'versão salva sem facção restaura sem facção');

-- Versão antiga, de antes da coluna: sem a chave 'faccao' em sistema.
select como_postgres();
update ficha_sistema set faccao = 'lunar' where personagem_id = 'a8000001-0000-4000-8000-000000000001';
insert into fichas_versoes (personagem_id, nome, conteudo)
select personagem_id, 'Antiga UI8', conteudo #- '{sistema,faccao}'
from fichas_versoes
where personagem_id = 'a8000001-0000-4000-8000-000000000001' and nome = 'Solar UI8';
select check_(
  not ((select conteudo->'sistema' from fichas_versoes
        where personagem_id = 'a8000001-0000-4000-8000-000000000001' and nome = 'Antiga UI8') ? 'faccao'),
  'versão antiga de teste não tem a chave faccao');
select as_('ui8.dona@exemplo.com');
select check_(not t_erro($q$select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'a8000001-0000-4000-8000-000000000001' and nome = 'Antiga UI8'))$q$),
  'versão antiga restaura sem erro');
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001') = 'lunar',
  'versão antiga mantém a facção atual');

-- Versão de antes da reforma, sem 'sistema': também restaura sem erro.
select como_postgres();
-- Copia a versão mais recente: o limite de versões pode já ter descartado as
-- primeiras (cada restauração grava uma "Antes de restaurar").
insert into fichas_versoes (personagem_id, nome, conteudo)
select personagem_id, 'Sem sistema UI8', conteudo - 'sistema'
from fichas_versoes
where personagem_id = 'a8000001-0000-4000-8000-000000000001'
order by criado_em desc
limit 1;
select check_(
  exists (select 1 from fichas_versoes
          where personagem_id = 'a8000001-0000-4000-8000-000000000001' and nome = 'Sem sistema UI8'),
  'versão sem sistema de teste existe');
select as_('ui8.dona@exemplo.com');
select check_(not t_erro($q$select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'a8000001-0000-4000-8000-000000000001' and nome = 'Sem sistema UI8'))$q$),
  'versão sem sistema restaura sem erro');
select check_(
  (select faccao from ficha_sistema where personagem_id = 'a8000001-0000-4000-8000-000000000001') = 'lunar',
  'versão sem sistema mantém a facção atual');

-- ---------- limpeza ----------
select como_postgres();
delete from fichas_versoes where personagem_id = 'a8000001-0000-4000-8000-000000000001';
update ficha_sistema set faccao = null
where personagem_id in ('a8000001-0000-4000-8000-000000000001',
                        'a8000002-0000-4000-8000-000000000002',
                        'a8000003-0000-4000-8000-000000000003');
