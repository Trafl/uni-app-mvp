-- Suíte das cores de energia (F16.11): ficha_sistema.cor_nucleo, cor_bracos e
-- cor_brilho. Rodar como postgres no Supabase local. Reexecutável: fixtures com
-- ids fixos e limpeza no início e no fim. Casos: mestre, dona do PC, outra
-- jogadora, NPC com e sem atributos liberados; código inválido é recusado;
-- versão antiga restaura sem apagar as cores.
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
  ('f1611.mestre@exemplo.com', 'mestre'),
  ('f1611.dona@exemplo.com', 'jogador'),
  ('f1611.outra@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador) values
  ('b1100001-0000-4000-8000-000000000001', 'PC',  'PC da Dona F1611',    'f1611.dona@exemplo.com',  false),
  ('b1100002-0000-4000-8000-000000000002', 'NPC', 'NPC Atributos F1611', null,                      true),
  ('b1100003-0000-4000-8000-000000000003', 'NPC', 'NPC Sem Atrib F1611', null,                      true),
  ('b1100004-0000-4000-8000-000000000004', 'PC',  'PC da Outra F1611',   'f1611.outra@exemplo.com', false)
on conflict (id) do nothing;
update personagens set liberado_ao_jogador = true, atributos_liberados_ao_jogador = true where id = 'b1100002-0000-4000-8000-000000000002';
update personagens set liberado_ao_jogador = true, atributos_liberados_ao_jogador = false where id = 'b1100003-0000-4000-8000-000000000003';
delete from fichas_versoes where personagem_id = 'b1100001-0000-4000-8000-000000000001';
update ficha_sistema set cor_nucleo = default, cor_bracos = default, cor_brilho = default
where personagem_id in ('b1100001-0000-4000-8000-000000000001', 'b1100002-0000-4000-8000-000000000002', 'b1100003-0000-4000-8000-000000000003', 'b1100004-0000-4000-8000-000000000004');

select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100001-0000-4000-8000-000000000001') = '',
  'ficha nova começa sem cores');

-- ---------- código hexadecimal ----------
select check_(t_erro($q$update ficha_sistema set cor_nucleo = '' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_nucleo: texto vazio é recusado');
select check_(t_erro($q$update ficha_sistema set cor_nucleo = 'E5486B' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_nucleo: sem # é recusado');
select check_(t_erro($q$update ficha_sistema set cor_nucleo = '#FFF' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_nucleo: código curto é recusado');
select check_(t_erro($q$update ficha_sistema set cor_nucleo = '#GG0000' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_nucleo: letra fora do hexadecimal é recusado');
select check_(t_erro($q$update ficha_sistema set cor_nucleo = '#E5486B80' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_nucleo: com transparência é recusado');
select check_(t_erro($q$update ficha_sistema set cor_nucleo = 'red;}' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_nucleo: texto livre é recusado');
select check_(t_erro($q$update ficha_sistema set cor_bracos = '' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_bracos: texto vazio é recusado');
select check_(t_erro($q$update ficha_sistema set cor_bracos = 'E5486B' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_bracos: sem # é recusado');
select check_(t_erro($q$update ficha_sistema set cor_bracos = '#FFF' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_bracos: código curto é recusado');
select check_(t_erro($q$update ficha_sistema set cor_bracos = '#GG0000' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_bracos: letra fora do hexadecimal é recusado');
select check_(t_erro($q$update ficha_sistema set cor_bracos = '#E5486B80' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_bracos: com transparência é recusado');
select check_(t_erro($q$update ficha_sistema set cor_bracos = 'red;}' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_bracos: texto livre é recusado');
select check_(t_erro($q$update ficha_sistema set cor_brilho = '' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_brilho: texto vazio é recusado');
select check_(t_erro($q$update ficha_sistema set cor_brilho = 'E5486B' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_brilho: sem # é recusado');
select check_(t_erro($q$update ficha_sistema set cor_brilho = '#FFF' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_brilho: código curto é recusado');
select check_(t_erro($q$update ficha_sistema set cor_brilho = '#GG0000' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_brilho: letra fora do hexadecimal é recusado');
select check_(t_erro($q$update ficha_sistema set cor_brilho = '#E5486B80' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_brilho: com transparência é recusado');
select check_(t_erro($q$update ficha_sistema set cor_brilho = 'red;}' where personagem_id = 'b1100001-0000-4000-8000-000000000001'$q$),
  'cor_brilho: texto livre é recusado');

-- ---------- dona do PC: grava, repete a mesma cor, tira ----------
select as_('f1611.dona@exemplo.com');
update ficha_sistema set cor_nucleo = '#E5486B', cor_bracos = '#E5486B', cor_brilho = '#E5486B' where personagem_id = 'b1100001-0000-4000-8000-000000000001';
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100001-0000-4000-8000-000000000001') = '#E5486B #E5486B #E5486B',
  'dona grava a mesma cor nas três');
update ficha_sistema set cor_nucleo = null, cor_bracos = null, cor_brilho = null where personagem_id = 'b1100001-0000-4000-8000-000000000001';
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100001-0000-4000-8000-000000000001') = '',
  'dona volta ao padrão');
update ficha_sistema set cor_nucleo = '#E5486B', cor_bracos = '#8b6cff', cor_brilho = '#FFD27A' where personagem_id = 'b1100001-0000-4000-8000-000000000001';
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100001-0000-4000-8000-000000000001') = '#E5486B #8b6cff #FFD27A',
  'o código fica como foi escolhido, com maiúscula ou minúscula');

-- ---------- NPC: lê com atributos liberados, nunca grava ----------
select como_postgres();
update ficha_sistema set cor_nucleo = '#FFD27A', cor_bracos = '#FFD27A', cor_brilho = '#FFD27A' where personagem_id in ('b1100002-0000-4000-8000-000000000002', 'b1100003-0000-4000-8000-000000000003');
select as_('f1611.dona@exemplo.com');
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100002-0000-4000-8000-000000000002') = '#FFD27A #FFD27A #FFD27A',
  'jogadora lê as cores de NPC com atributos liberados');
select check_(not exists (select 1 from ficha_sistema where personagem_id = 'b1100003-0000-4000-8000-000000000003'),
  'jogadora não lê as cores de NPC sem atributos liberados');
update ficha_sistema set cor_nucleo = '#000000' where personagem_id in ('b1100002-0000-4000-8000-000000000002', 'b1100003-0000-4000-8000-000000000003');

-- ---------- outra jogadora: cores próprias, sem tocar nas alheias ----------
select as_('f1611.outra@exemplo.com');
select check_(not exists (select 1 from ficha_sistema where personagem_id = 'b1100001-0000-4000-8000-000000000001'),
  'outra jogadora não lê as cores de PC alheio');
update ficha_sistema set cor_nucleo = '#000000' where personagem_id = 'b1100001-0000-4000-8000-000000000001';
update ficha_sistema set cor_nucleo = '#8b6cff', cor_bracos = '#8b6cff', cor_brilho = '#FFD27A' where personagem_id = 'b1100004-0000-4000-8000-000000000004';

select como_postgres();
select check_((select count(*) from ficha_sistema where personagem_id in ('b1100002-0000-4000-8000-000000000002', 'b1100003-0000-4000-8000-000000000003') and cor_nucleo = '#FFD27A') = 2,
  'jogadora não altera as cores de NPC');
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100001-0000-4000-8000-000000000001') = '#E5486B #8b6cff #FFD27A',
  'outra jogadora não altera as cores de PC alheio');
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100004-0000-4000-8000-000000000004') = '#8b6cff #8b6cff #FFD27A',
  'cada PC guarda as próprias cores');

-- ---------- mestre: lê e grava ----------
select as_('f1611.mestre@exemplo.com');
update ficha_sistema set cor_brilho = '#E5486B' where personagem_id = 'b1100004-0000-4000-8000-000000000004';
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100004-0000-4000-8000-000000000004') = '#8b6cff #8b6cff #E5486B',
  'mestre lê e grava as cores de um PC');

-- ---------- versões ----------
select as_('f1611.dona@exemplo.com');
select salvar_versao('b1100001-0000-4000-8000-000000000001', 'Cores F1611');
select check_((select conteudo->'sistema'->>'cor_bracos' from fichas_versoes
  where personagem_id = 'b1100001-0000-4000-8000-000000000001' and nome = 'Cores F1611') = '#8b6cff',
  'salvar_versao grava as cores dentro de sistema');
update ficha_sistema set cor_nucleo = null, cor_bracos = null, cor_brilho = null where personagem_id = 'b1100001-0000-4000-8000-000000000001';
select salvar_versao('b1100001-0000-4000-8000-000000000001', 'Padrao F1611');
select restaurar_versao((select id from fichas_versoes where personagem_id = 'b1100001-0000-4000-8000-000000000001' and nome = 'Cores F1611'));
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100001-0000-4000-8000-000000000001') = '#E5486B #8b6cff #FFD27A',
  'restaurar_versao aplica as cores da versão');
select restaurar_versao((select id from fichas_versoes where personagem_id = 'b1100001-0000-4000-8000-000000000001' and nome = 'Padrao F1611'));
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100001-0000-4000-8000-000000000001') = '',
  'versão salva sem cores volta ao padrão');

-- Versão de antes das colunas: sem as chaves, mantém as cores atuais.
update ficha_sistema set cor_nucleo = '#E5486B', cor_bracos = '#8b6cff', cor_brilho = '#FFD27A' where personagem_id = 'b1100001-0000-4000-8000-000000000001';
select como_postgres();
insert into fichas_versoes (personagem_id, nome, conteudo)
select personagem_id, 'Antiga F1611',
       conteudo #- '{sistema,cor_nucleo}' #- '{sistema,cor_bracos}' #- '{sistema,cor_brilho}'
from fichas_versoes where personagem_id = 'b1100001-0000-4000-8000-000000000001' and nome = 'Padrao F1611';
select check_(not ((select conteudo->'sistema' from fichas_versoes
  where personagem_id = 'b1100001-0000-4000-8000-000000000001' and nome = 'Antiga F1611') ?| array['cor_nucleo', 'cor_bracos', 'cor_brilho']),
  'versão antiga de teste não tem as chaves das cores');
select as_('f1611.dona@exemplo.com');
select check_(not t_erro($q$select restaurar_versao((select id from fichas_versoes
  where personagem_id = 'b1100001-0000-4000-8000-000000000001' and nome = 'Antiga F1611'))$q$),
  'versão antiga restaura sem erro');
select check_((select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema
   where personagem_id = 'b1100001-0000-4000-8000-000000000001') = '#E5486B #8b6cff #FFD27A',
  'versão antiga mantém as cores atuais');

-- ---------- limpeza ----------
select como_postgres();
delete from fichas_versoes where personagem_id in ('b1100001-0000-4000-8000-000000000001', 'b1100002-0000-4000-8000-000000000002', 'b1100003-0000-4000-8000-000000000003', 'b1100004-0000-4000-8000-000000000004');
-- PC só se apaga arquivado, e só o mestre arquiva (F17.1).
select as_('f1611.mestre@exemplo.com');
update personagens set ativo = false where id in ('b1100001-0000-4000-8000-000000000001', 'b1100004-0000-4000-8000-000000000004');
delete from personagens where id in ('b1100001-0000-4000-8000-000000000001', 'b1100002-0000-4000-8000-000000000002', 'b1100003-0000-4000-8000-000000000003', 'b1100004-0000-4000-8000-000000000004');
select como_postgres();
delete from usuarios_autorizados where email like 'f1611.%@exemplo.com';
