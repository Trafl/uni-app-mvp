-- Suíte da raça da ficha (F17.4): ficha_sistema.raca, em texto livre.
-- Rodar como postgres no Supabase local. Reexecutável: fixtures com ids fixos
-- e limpeza no início. Casos: mestre, jogador
-- (dono do PC), NPC liberado com atributos liberados e NPC sem atributos
-- liberados; limite de 40 letras; importação; versão antiga restaura sem erro.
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
  ('f174.mestre@exemplo.com', 'mestre'),
  ('f174.dona@exemplo.com', 'jogador'),
  ('f174.outra@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador) values
  ('a9400001-0000-4000-8000-000000000001', 'PC',  'PC da Dona F174',      'f174.dona@exemplo.com', false),
  ('a9400002-0000-4000-8000-000000000002', 'NPC', 'NPC Atributos F174',   null,                   true),
  ('a9400003-0000-4000-8000-000000000003', 'NPC', 'NPC Sem Atrib F174',   null,                   true)
on conflict (id) do nothing;
update personagens set liberado_ao_jogador = true, atributos_liberados_ao_jogador = true
where id = 'a9400002-0000-4000-8000-000000000002';
update personagens set liberado_ao_jogador = true, atributos_liberados_ao_jogador = false
where id = 'a9400003-0000-4000-8000-000000000003';

update ficha_sistema set raca = null
where personagem_id in ('a9400001-0000-4000-8000-000000000001',
                        'a9400002-0000-4000-8000-000000000002',
                        'a9400003-0000-4000-8000-000000000003');
update ficha_sistema set raca = 'Dracônica' where personagem_id = 'a9400002-0000-4000-8000-000000000002';
update ficha_sistema set raca = 'Meio-elfa' where personagem_id = 'a9400003-0000-4000-8000-000000000003';
delete from fichas_versoes where personagem_id = 'a9400001-0000-4000-8000-000000000001';

select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') is null,
  'ficha nova começa sem raça');

-- ---------- limite e texto vazio ----------
select check_(t_erro($q$update ficha_sistema set raca = repeat('é', 41)
  where personagem_id = 'a9400001-0000-4000-8000-000000000001'$q$),
  'raça com 41 letras é recusada');
select check_(not t_erro($q$update ficha_sistema set raca = repeat('é', 40)
  where personagem_id = 'a9400001-0000-4000-8000-000000000001'$q$),
  'raça com 40 letras acentuadas é aceita');
select check_(t_erro($q$update ficha_sistema set raca = ''
  where personagem_id = 'a9400001-0000-4000-8000-000000000001'$q$),
  'texto vazio é recusado (sem raça é nulo)');
select check_(t_erro($q$update ficha_sistema set raca = ' Elfa'
  where personagem_id = 'a9400001-0000-4000-8000-000000000001'$q$),
  'espaço na ponta é recusado');

-- ---------- jogador: lê e grava a do próprio PC ----------
select as_('f174.dona@exemplo.com');
update ficha_sistema set raca = 'Meio-elfa' where personagem_id = 'a9400001-0000-4000-8000-000000000001';
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') = 'Meio-elfa',
  'jogadora grava e lê a raça do próprio PC');
update ficha_sistema set raca = null where personagem_id = 'a9400001-0000-4000-8000-000000000001';
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') is null,
  'jogadora tira a raça do próprio PC');
update ficha_sistema set raca = 'Meio-elfa' where personagem_id = 'a9400001-0000-4000-8000-000000000001';

-- ---------- NPC liberado com atributos liberados: lê, não grava ----------
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400002-0000-4000-8000-000000000002') = 'Dracônica',
  'jogadora lê a raça de NPC com atributos liberados');
update ficha_sistema set raca = 'Meio-elfa' where personagem_id = 'a9400002-0000-4000-8000-000000000002';

-- ---------- NPC sem atributos liberados: não lê, não grava ----------
select check_(
  not exists (select 1 from ficha_sistema where personagem_id = 'a9400003-0000-4000-8000-000000000003'),
  'jogadora não lê a raça de NPC sem atributos liberados');
update ficha_sistema set raca = 'Dracônica' where personagem_id = 'a9400003-0000-4000-8000-000000000003';

-- ---------- outra jogadora: não lê nem grava PC alheio ----------
select as_('f174.outra@exemplo.com');
select check_(
  not exists (select 1 from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001'),
  'outra jogadora não lê a raça de PC alheio');
update ficha_sistema set raca = 'Dracônica' where personagem_id = 'a9400001-0000-4000-8000-000000000001';

select como_postgres();
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400002-0000-4000-8000-000000000002') = 'Dracônica',
  'jogadora não altera a raça de NPC liberado');
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400003-0000-4000-8000-000000000003') = 'Meio-elfa',
  'jogadora não altera a raça de NPC sem atributos liberados');
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') = 'Meio-elfa',
  'outra jogadora não altera a raça de PC alheio');

-- ---------- mestre: lê e grava em PC e NPC ----------
select as_('f174.mestre@exemplo.com');
select check_(
  (select count(*) from ficha_sistema
   where personagem_id in ('a9400001-0000-4000-8000-000000000001',
                           'a9400002-0000-4000-8000-000000000002',
                           'a9400003-0000-4000-8000-000000000003')
     and raca is not null) = 3,
  'mestre lê a raça de PC e dos dois NPCs');
update ficha_sistema set raca = 'Meio-elfa' where personagem_id = 'a9400002-0000-4000-8000-000000000002';
update ficha_sistema set raca = null   where personagem_id = 'a9400003-0000-4000-8000-000000000003';
select como_postgres();
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400002-0000-4000-8000-000000000002') = 'Meio-elfa'
  and (select raca from ficha_sistema where personagem_id = 'a9400003-0000-4000-8000-000000000003') is null,
  'mestre grava e tira a raça de NPC');

-- ---------- versões ----------
select as_('f174.dona@exemplo.com');
select salvar_versao('a9400001-0000-4000-8000-000000000001', 'Elfa F174');
select check_(
  (select conteudo->'sistema'->>'raca' from fichas_versoes
   where personagem_id = 'a9400001-0000-4000-8000-000000000001' and nome = 'Elfa F174') = 'Meio-elfa',
  'salvar_versao grava a raça dentro de sistema');

update ficha_sistema set raca = 'Dracônica' where personagem_id = 'a9400001-0000-4000-8000-000000000001';
select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'a9400001-0000-4000-8000-000000000001' and nome = 'Elfa F174'));
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') = 'Meio-elfa',
  'restaurar_versao aplica a raça da versão');

-- Versão sem raça explícita (nula) tira a raça ao restaurar.
update ficha_sistema set raca = null where personagem_id = 'a9400001-0000-4000-8000-000000000001';
select salvar_versao('a9400001-0000-4000-8000-000000000001', 'Sem raca F174');
update ficha_sistema set raca = 'Dracônica' where personagem_id = 'a9400001-0000-4000-8000-000000000001';
select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'a9400001-0000-4000-8000-000000000001' and nome = 'Sem raca F174'));
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') is null,
  'versão salva sem raça restaura sem raça');

-- Versão antiga, de antes da coluna: sem a chave 'raca' em sistema.
select como_postgres();
update ficha_sistema set raca = 'Dracônica' where personagem_id = 'a9400001-0000-4000-8000-000000000001';
insert into fichas_versoes (personagem_id, nome, conteudo)
select personagem_id, 'Antiga F174', conteudo #- '{sistema,raca}'
from fichas_versoes
where personagem_id = 'a9400001-0000-4000-8000-000000000001' and nome = 'Elfa F174';
select check_(
  not ((select conteudo->'sistema' from fichas_versoes
        where personagem_id = 'a9400001-0000-4000-8000-000000000001' and nome = 'Antiga F174') ? 'raca'),
  'versão antiga de teste não tem a chave raca');
select as_('f174.dona@exemplo.com');
select check_(not t_erro($q$select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'a9400001-0000-4000-8000-000000000001' and nome = 'Antiga F174'))$q$),
  'versão antiga restaura sem erro');
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') = 'Dracônica',
  'versão antiga mantém a raça atual');

-- Versão de antes da reforma, sem 'sistema': também restaura sem erro.
select como_postgres();
-- Copia a versão mais recente: o limite de versões pode já ter descartado as
-- primeiras (cada restauração grava uma "Antes de restaurar").
insert into fichas_versoes (personagem_id, nome, conteudo)
select personagem_id, 'Sem sistema F174', conteudo - 'sistema'
from fichas_versoes
where personagem_id = 'a9400001-0000-4000-8000-000000000001'
order by criado_em desc
limit 1;
select check_(
  exists (select 1 from fichas_versoes
          where personagem_id = 'a9400001-0000-4000-8000-000000000001' and nome = 'Sem sistema F174'),
  'versão sem sistema de teste existe');
select as_('f174.dona@exemplo.com');
select check_(not t_erro($q$select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'a9400001-0000-4000-8000-000000000001' and nome = 'Sem sistema F174'))$q$),
  'versão sem sistema restaura sem erro');
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') = 'Dracônica',
  'versão sem sistema mantém a raça atual');

-- ---------- PC liberado e PC arquivado ----------
select como_postgres();
delete from liberacoes_pc where personagem_id = 'a9400001-0000-4000-8000-000000000001';
insert into liberacoes_pc (personagem_id, jogador_email, nome, imagens)
  values ('a9400001-0000-4000-8000-000000000001', 'f174.outra@exemplo.com', true, true);
select as_('f174.outra@exemplo.com');
select check_(
  not exists (select 1 from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001'),
  'PC liberado sem a parte atributos não mostra a raça');
select como_postgres();
update liberacoes_pc set atributos = true where personagem_id = 'a9400001-0000-4000-8000-000000000001';
select as_('f174.outra@exemplo.com');
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') = 'Dracônica',
  'PC liberado com a parte atributos mostra a raça');
select como_postgres();
delete from liberacoes_pc where personagem_id = 'a9400001-0000-4000-8000-000000000001';
select as_('f174.mestre@exemplo.com');
update personagens set ativo = false where id = 'a9400001-0000-4000-8000-000000000001';
select as_('f174.outra@exemplo.com');
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') = 'Dracônica',
  'PC arquivado mostra a raça a todos');
select as_('f174.dona@exemplo.com');
update ficha_sistema set raca = 'Outra' where personagem_id = 'a9400001-0000-4000-8000-000000000001';
select como_postgres();
select check_(
  (select raca from ficha_sistema where personagem_id = 'a9400001-0000-4000-8000-000000000001') = 'Dracônica',
  'a dona não muda a raça do PC arquivado');
select as_('f174.mestre@exemplo.com');
update personagens set ativo = true where id = 'a9400001-0000-4000-8000-000000000001';

-- ---------- importação ----------
select as_('f174.mestre@exemplo.com');
select importar_ficha(('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"F174 ' || n || '","sistema":' || s || '}')::jsonb)
from (values ('Com', '{"raca":"  Povo   do Mar "}'), ('Vazia', '{"raca":"  "}'), ('Nula', '{"raca":null}'), ('Sem', '{}')) t(n, s);
select check_(t_erro($q$select importar_ficha(('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"F174 Longa","sistema":{"raca":"' || repeat('a', 41) || '"}}')::jsonb)$q$),
  'importação com raça de 41 letras é recusada');
select como_postgres();
select check_(
  (select raca from ficha_sistema join personagens p on p.id = personagem_id where p.nome = 'F174 Com') = 'Povo do Mar',
  'importação grava a raça, sem espaços repetidos');
select check_(
  (select count(*) = 3 and bool_and(raca is null) from ficha_sistema join personagens p on p.id = personagem_id
   where p.nome in ('F174 Vazia', 'F174 Nula', 'F174 Sem')),
  'importação sem raça, com raça nula ou vazia fica sem raça');
select check_(not exists (select 1 from personagens where nome = 'F174 Longa'),
  'importação recusada não deixa ficha');

-- ---------- permissões das funções ----------
select check_(
  not has_function_privilege('anon', 'restaurar_versao(uuid)', 'execute')
  and not has_function_privilege('anon', 'importar_ficha(jsonb)', 'execute')
  and has_function_privilege('authenticated', 'restaurar_versao(uuid)', 'execute')
  and has_function_privilege('authenticated', 'importar_ficha(jsonb)', 'execute'),
  'só quem entrou restaura versão e importa ficha');

-- ---------- limpeza ----------
select como_postgres();
delete from personagens where nome like 'F174 %'
  or id in ('a9400001-0000-4000-8000-000000000001',
            'a9400002-0000-4000-8000-000000000002',
            'a9400003-0000-4000-8000-000000000003');
delete from usuarios_autorizados where email like 'f174.%';
select check_(not exists (select 1 from personagens where nome like '%F174%'), 'limpeza feita');
