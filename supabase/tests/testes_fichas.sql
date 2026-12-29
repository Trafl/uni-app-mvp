-- Suíte de permissão de fichas (F2.12): textos, atributos, versões, morte e cabeçalho.
-- Rodar como postgres. Reexecutável: fixtures usam ids fixos e o setup reativa PCs.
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
  perform set_config('realtime.topic', '', false);
end $$;

create or replace function check_(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS: %', p_msg;
  else raise exception 'FAIL: %', p_msg; end if;
end $$;

-- ---------- cenário ----------
insert into usuarios_autorizados (email, papel) values
  ('f2.mestre@exemplo.com', 'mestre'),
  ('f2.dona@exemplo.com', 'jogador'),
  ('f2.outra@exemplo.com', 'jogador'),
  ('f2.morto@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador, atributos_liberados_ao_jogador) values
  ('f2000001-0000-4000-8000-000000000001', 'PC',   'PC da Dona',    'f2.dona@exemplo.com',  false, false),
  ('f2000003-0000-4000-8000-000000000003', 'PC',   'PC do Morto',   'f2.morto@exemplo.com', false, false),
  ('f2000004-0000-4000-8000-000000000004', 'NPC',  'NPC Livre',     null,                   true,  true),
  ('f2000005-0000-4000-8000-000000000005', 'NPC',  'NPC Oculto',    null,                   false, false),
  ('f2000006-0000-4000-8000-000000000006', 'NPC',  'NPC So Nome',    null,                   true,  false)
on conflict (id) do nothing;

insert into textos_personagem (personagem_id, tipo, texto_md, visivel_ao_jogador) values
  ('f2000001-0000-4000-8000-000000000001', 'anotacoes', 'anotação do PC', false),
  ('f2000001-0000-4000-8000-000000000001', 'maestrias',  'maestria do PC', false),
  ('f2000004-0000-4000-8000-000000000004', 'anotacoes', 'anotação visível', true),
  ('f2000005-0000-4000-8000-000000000005', 'anotacoes', 'anotação oculta', true),
  ('f2000006-0000-4000-8000-000000000006', 'anotacoes', 'anotação não liberada', false),
  ('f2000006-0000-4000-8000-000000000006', 'maestrias',  'maestria não liberada', false)
on conflict (personagem_id, tipo) do nothing;
-- reexecutável: remove textos de fixture que não fazem parte do cenário atual
delete from textos_personagem
where personagem_id = 'f2000001-0000-4000-8000-000000000001' and tipo = 'pericias';

insert into campos_cabecalho (id, personagem_id, chave, valor, ordem, visivel_ao_jogador) values
  ('f2c00001-0000-4000-8000-000000000001', 'f2000001-0000-4000-8000-000000000001', 'Raça',   'Humana', 1, false),
  ('f2c00002-0000-4000-8000-000000000002', 'f2000001-0000-4000-8000-000000000001', 'Classe', 'Guerreiro', 2, false),
  ('f2c00003-0000-4000-8000-000000000003', 'f2000004-0000-4000-8000-000000000004', 'Clã',    'Aurora', 1, true),
  ('f2c00004-0000-4000-8000-000000000004', 'f2000004-0000-4000-8000-000000000004', 'Segredo','Oculto', 2, false),
  ('f2c00005-0000-4000-8000-000000000005', 'f2000005-0000-4000-8000-000000000005', 'Segredo','NPC oculto', 1, true),
  ('f2c00007-0000-4000-8000-000000000007', 'f2000006-0000-4000-8000-000000000006', 'Clã',    'Não liberado', 1, false)
on conflict (id) do nothing;

insert into secoes (id, personagem_id, nome, ordem, visivel_ao_jogador) values
  ('f2e00001-0000-4000-8000-000000000001', 'f2000006-0000-4000-8000-000000000006', 'Seção NPC', 1, false)
on conflict (id) do nothing;

insert into itens (id, nome, personagem_id, ativo) values
  ('F2MORTO001', 'Item do morto', 'f2000003-0000-4000-8000-000000000003', true)
on conflict (id) do update set personagem_id = excluded.personagem_id, ativo = true;

-- reexecutável: arquiva PCs ativos extras dos donos de fixture (um PC ativo por jogador),
-- reativa os PCs do cenário e limpa pendências de execuções anteriores
select as_('f2.mestre@exemplo.com');
update personagens set ativo = false
where tipo = 'PC' and ativo
  and dono_email in ('f2.dona@exemplo.com', 'f2.morto@exemplo.com')
  and id not in ('f2000001-0000-4000-8000-000000000001', 'f2000003-0000-4000-8000-000000000003');
update personagens set ativo = true
where id in ('f2000001-0000-4000-8000-000000000001', 'f2000003-0000-4000-8000-000000000003');
delete from pendencias_mestre
where personagem_id in ('f2000001-0000-4000-8000-000000000001', 'f2000003-0000-4000-8000-000000000003');
-- bônus de fixtures de execuções anteriores (ex.: F2R.7 deixa linhas no PC da dona)
delete from bonus_ficha
where personagem_id in (
  'f2000001-0000-4000-8000-000000000001', 'f2000003-0000-4000-8000-000000000003',
  'f2000004-0000-4000-8000-000000000004', 'f2000005-0000-4000-8000-000000000005',
  'f2000006-0000-4000-8000-000000000006');
-- maestrias, perícias e caminhos são recriados pelas seções abaixo; limpa sobras
delete from maestrias_personagem
where personagem_id in (
  'f2000001-0000-4000-8000-000000000001', 'f2000003-0000-4000-8000-000000000003',
  'f2000004-0000-4000-8000-000000000004', 'f2000005-0000-4000-8000-000000000005',
  'f2000006-0000-4000-8000-000000000006');
delete from pericias_personagem
where personagem_id in (
  'f2000001-0000-4000-8000-000000000001', 'f2000003-0000-4000-8000-000000000003',
  'f2000004-0000-4000-8000-000000000004', 'f2000005-0000-4000-8000-000000000005',
  'f2000006-0000-4000-8000-000000000006');
delete from caminhos_personagem
where personagem_id in (
  'f2000001-0000-4000-8000-000000000001', 'f2000003-0000-4000-8000-000000000003',
  'f2000004-0000-4000-8000-000000000004', 'f2000005-0000-4000-8000-000000000005',
  'f2000006-0000-4000-8000-000000000006');
-- itens de fixture das seções F4.x são recriados; limpa sobras de runs anteriores
delete from itens where id like 'F4ITM%';
-- restaura as liberações dos NPCs de fixture (podem ter sido alteradas pela UI do painel)
update personagens set liberado_ao_jogador = true,  atributos_liberados_ao_jogador = true,  nivel_ameaca_liberado = false where id = 'f2000004-0000-4000-8000-000000000004';
update personagens set liberado_ao_jogador = false, atributos_liberados_ao_jogador = false, nivel_ameaca_liberado = false where id = 'f2000005-0000-4000-8000-000000000005';
update personagens set liberado_ao_jogador = true,  atributos_liberados_ao_jogador = false, nivel_ameaca_liberado = false where id = 'f2000006-0000-4000-8000-000000000006';

-- ---------- TEXTOS ----------
select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from textos_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 2, 'dona lê os textos do próprio PC');
  update textos_personagem set texto_md = 'editado'
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and tipo = 'anotacoes';
  perform check_(found, 'dona edita texto do próprio PC');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from textos_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'outra jogadora não lê textos de PC alheio');
  select count(*) into v from textos_personagem where personagem_id = 'f2000004-0000-4000-8000-000000000004';
  perform check_(v = 1, 'jogadora lê texto de NPC liberado e visível');
  select count(*) into v from textos_personagem where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  perform check_(v = 0, 'jogadora não lê texto de NPC não liberado');
end $$;

do $$
begin
  insert into textos_personagem (personagem_id, tipo, texto_md)
  values ('f2000004-0000-4000-8000-000000000004', 'maestrias', 'invasão');
  raise exception 'FAIL: jogadora gravou texto de NPC';
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: jogadora bloqueada ao gravar texto de NPC';
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from textos_personagem
  where tipo = 'anotacoes'
    and personagem_id in ('f2000001-0000-4000-8000-000000000001', 'f2000004-0000-4000-8000-000000000004', 'f2000005-0000-4000-8000-000000000005');
  perform check_(v = 3, 'mestre lê textos de PCs e NPCs');
  insert into textos_personagem (personagem_id, tipo, texto_md, visivel_ao_jogador)
  values ('f2000005-0000-4000-8000-000000000005', 'maestrias', 'do mestre', true)
  on conflict (personagem_id, tipo) do update set texto_md = 'do mestre';
  perform check_(true, 'mestre grava texto de NPC');
end $$;

-- ---------- ATRIBUTOS ----------
select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from atributos_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 8, 'dona lê os oito atributos do próprio PC');
  update atributos_personagem set valor = 42
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and codigo = 'FOR';
  perform check_(found, 'dona edita atributo do próprio PC');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int; n int;
begin
  select count(*) into v from atributos_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'outra jogadora não lê atributos de PC alheio');
  select count(*) into v from atributos_personagem where personagem_id = 'f2000004-0000-4000-8000-000000000004';
  perform check_(v = 8, 'jogadora lê atributos de NPC com atributos liberados');
  select count(*) into v from atributos_personagem where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  perform check_(v = 0, 'jogadora não lê atributos de NPC sem liberação');
  update atributos_personagem set valor = 99
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and codigo = 'FOR';
  get diagnostics n = row_count;
  perform check_(n = 0, 'outra jogadora não edita atributo de PC alheio');
end $$;

-- ---------- VERSÕES ----------
select as_('f2.dona@exemplo.com');
do $$
declare v uuid; n int;
begin
  v := salvar_versao('f2000001-0000-4000-8000-000000000001', 'minha versão');
  perform check_(v is not null, 'dona salva versão do próprio PC');
  select count(*) into n from fichas_versoes where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(n >= 1, 'dona lê as próprias versões');
end $$;

select as_('f2.outra@exemplo.com');
do $$
begin
  perform salvar_versao('f2000001-0000-4000-8000-000000000001', 'invasão');
  raise exception 'FAIL: jogadora salvou versão de PC alheio';
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: jogadora bloqueada ao salvar versão de PC alheio';
end $$;

do $$
begin
  perform salvar_versao('f2000004-0000-4000-8000-000000000004', 'invasão');
  raise exception 'FAIL: jogadora salvou versão de NPC';
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: jogadora bloqueada ao salvar versão de NPC';
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v uuid;
begin
  v := salvar_versao('f2000001-0000-4000-8000-000000000001', 'versão do mestre');
  perform check_(v is not null, 'mestre salva versão de PC alheio');
end $$;

-- ---------- MORTE ----------
select as_('f2.mestre@exemplo.com');
do $$
declare v_pend uuid;
begin
  v_pend := marcar_morte_pc('f2000003-0000-4000-8000-000000000003');
  perform check_(v_pend is not null, 'morte de PC com itens abre pendência');
  perform check_(exists (select 1 from pendencias_mestre where id = v_pend and resolvido_em is null),
    'pendência de itens aberta e visível ao mestre');
  perform check_(not (select ativo from personagens where id = 'f2000003-0000-4000-8000-000000000003'),
    'PC fica inativo após a morte');
end $$;

select as_('f2.morto@exemplo.com');
do $$
declare n int;
begin
  perform check_(not pode_editar_ficha('f2000003-0000-4000-8000-000000000003'),
    'ficha arquivada não pode ser editada pelo dono');
  update atributos_personagem set valor = 7
  where personagem_id = 'f2000003-0000-4000-8000-000000000003' and codigo = 'FOR';
  get diagnostics n = row_count;
  perform check_(n = 0, 'dono não edita atributos de ficha arquivada');
  update textos_personagem set texto_md = 'tentativa'
  where personagem_id = 'f2000003-0000-4000-8000-000000000003';
  get diagnostics n = row_count;
  perform check_(n = 0, 'dono não edita textos de ficha arquivada');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare n int;
begin
  select count(*) into n from pendencias_mestre;
  perform check_(n = 0, 'jogadora não lê pendências do mestre');
end $$;

do $$
begin
  perform marcar_morte_pc('f2000001-0000-4000-8000-000000000001');
  raise exception 'FAIL: jogadora marcou morte de PC';
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: jogadora bloqueada em marcar_morte_pc';
end $$;

-- ---------- CABEÇALHO ----------
select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from campos_cabecalho where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 2, 'dona lê campos de cabeçalho do próprio PC');
  update campos_cabecalho set valor = 'Alterada'
  where id = 'f2c00001-0000-4000-8000-000000000001';
  perform check_(found, 'dona edita campo de cabeçalho do próprio PC');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int; n int;
begin
  select count(*) into v from campos_cabecalho where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'outra jogadora não lê cabeçalho de PC alheio');
  select count(*) into v from campos_cabecalho where personagem_id = 'f2000004-0000-4000-8000-000000000004';
  perform check_(v = 1, 'jogadora lê só campos visíveis de NPC liberado');
  select count(*) into v from campos_cabecalho where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  perform check_(v = 0, 'jogadora não lê cabeçalho de NPC não liberado');
  update campos_cabecalho set valor = 'hack'
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  perform check_(n = 0, 'outra jogadora não edita cabeçalho de PC alheio');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from campos_cabecalho
  where personagem_id = 'f2000005-0000-4000-8000-000000000005' and chave = 'Segredo';
  perform check_(v = 1, 'mestre lê cabeçalho de NPC oculto');
  insert into campos_cabecalho (id, personagem_id, chave, valor, ordem, visivel_ao_jogador)
  values ('f2c00006-0000-4000-8000-000000000006', 'f2000005-0000-4000-8000-000000000005', 'Novo', 'x', 9, false)
  on conflict (id) do nothing;
  perform check_(true, 'mestre cria campo de cabeçalho em NPC');
end $$;

-- ---------- LIBERAÇÃO DE NPC (F2.15): só o nome não mostra mais nada ----------
select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from personagens where id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 1, 'jogadora vê o nome do NPC liberado');
  select count(*) into v from textos_personagem where personagem_id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 0, 'textos do NPC não liberados ficam ocultos');
  select count(*) into v from campos_cabecalho where personagem_id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 0, 'campos de cabeçalho não liberados ficam ocultos');
  select count(*) into v from secoes where personagem_id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 0, 'seções não liberadas ficam ocultas');
  select count(*) into v from atributos_personagem where personagem_id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 0, 'atributos não liberados ficam ocultos');
end $$;

-- ---------- PODER TOTAL / NÍVEL DE AMEAÇA ----------
select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  select poder_total('f2000001-0000-4000-8000-000000000001') into v;
  perform check_(v is not null, 'dona vê o poder total do próprio PC');
  select poder_total('f2000003-0000-4000-8000-000000000003') into v;
  perform check_(v is not null, 'dona vê poder total de PC arquivado alheio (ficha inteira, F2.21)');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v numeric;
begin
  select poder_total('f2000001-0000-4000-8000-000000000001') into v;
  perform check_(v is null, 'outra jogadora não vê poder total de PC alheio');
  select nivel_ameaca('f2000001-0000-4000-8000-000000000001') into v;
  perform check_(v is null, 'outra jogadora não vê nível de ameaça de PC alheio');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  select poder_total('f2000001-0000-4000-8000-000000000001') into v;
  perform check_(v is not null, 'mestre vê o poder total de PC alheio');
end $$;

select como_postgres();
select como_postgres();

-- ---------- FICHA_SISTEMA E BÔNUS (F2R.3) ----------
create or replace function t_erro(p_sql text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return true;
end $$;

select como_postgres();
select check_(
  (select count(*) from ficha_sistema) = (select count(*) from personagens),
  'toda ficha tem uma linha de ficha_sistema');
select check_(
  (select count(*) from ficha_sistema where personagem_id = 'f2000001-0000-4000-8000-000000000001') = 1,
  'ficha nova ganha ficha_sistema pelo trigger');

insert into bonus_ficha (personagem_id, campo, valor, nota) values
  ('f2000004-0000-4000-8000-000000000004', 'hp', 100, 'anel do npc livre'),
  ('f2000005-0000-4000-8000-000000000005', 'estamina', 50, 'anel do npc oculto'),
  ('f2000006-0000-4000-8000-000000000006', 'pm', 10, 'anel do npc so nome');

select check_(
  t_erro($q$update ficha_sistema set classe_tipo = 'hibrido' where personagem_id = 'f2000001-0000-4000-8000-000000000001'$q$),
  'classe_tipo inválida é recusada');
select check_(
  t_erro($q$update ficha_sistema set resets = 8 where personagem_id = 'f2000001-0000-4000-8000-000000000001'$q$),
  'resets acima de 7 é recusado');
select check_(
  t_erro($q$update ficha_sistema set pm_atual = -1 where personagem_id = 'f2000001-0000-4000-8000-000000000001'$q$),
  'pm_atual negativo é recusado');
select check_(
  t_erro($q$update ficha_sistema set estamina_atual = -30 where personagem_id = 'f2000001-0000-4000-8000-000000000001'$q$) = false,
  'estamina_atual negativa é aceita');
select check_(
  t_erro($q$insert into bonus_ficha (personagem_id, campo, valor) values ('f2000001-0000-4000-8000-000000000001', 'sorte', 1)$q$),
  'campo de bônus inválido é recusado');

select as_('f2.dona@exemplo.com');
do $$
declare v int; n int;
begin
  select count(*) into v from ficha_sistema where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 1, 'dona lê ficha_sistema do próprio PC');
  select count(*) into v from bonus_ficha where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'dona não lê bônus de PC sem bônus cadastrados');
  update ficha_sistema set nivel = 7, classe_tipo = 'magico', resets = 2
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(found, 'dona edita ficha_sistema do próprio PC');
  insert into bonus_ficha (personagem_id, campo, valor, nota)
  values ('f2000001-0000-4000-8000-000000000001', 'estamina', 350, 'Anel do Vigor');
  perform check_(found, 'dona cria bônus no próprio PC');
  select count(*) into n from bonus_ficha where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(n = 1, 'dona lê o bônus que criou');
  update ficha_sistema set nivel = 1, classe_tipo = 'fisico', resets = 0
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  delete from bonus_ficha where personagem_id = 'f2000001-0000-4000-8000-000000000001';
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int; n int;
begin
  select count(*) into v from ficha_sistema where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'outra jogadora não lê ficha_sistema de PC alheio');
  select count(*) into v from bonus_ficha where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'outra jogadora não lê bônus de PC alheio');
  update ficha_sistema set nivel = 9 where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  perform check_(n = 0, 'outra jogadora não edita ficha_sistema de PC alheio');
  perform check_(t_erro($q$insert into bonus_ficha (personagem_id, campo, valor)
    values ('f2000001-0000-4000-8000-000000000001', 'hp', 1)$q$),
    'outra jogadora não cria bônus em PC alheio');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from ficha_sistema where personagem_id = 'f2000004-0000-4000-8000-000000000004';
  perform check_(v = 1, 'jogadora lê ficha_sistema de NPC com atributos liberados');
  select count(*) into v from bonus_ficha where personagem_id = 'f2000004-0000-4000-8000-000000000004';
  perform check_(v = 1, 'jogadora lê bônus de NPC com atributos liberados');
  select count(*) into v from ficha_sistema where personagem_id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 0, 'jogadora não lê ficha_sistema de NPC sem atributos liberados');
  select count(*) into v from bonus_ficha where personagem_id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 0, 'jogadora não lê bônus de NPC sem atributos liberados');
  select count(*) into v from ficha_sistema where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  perform check_(v = 0, 'jogadora não lê ficha_sistema de NPC não liberado');
  select count(*) into v from bonus_ficha where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  perform check_(v = 0, 'jogadora não lê bônus de NPC não liberado');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from ficha_sistema;
  perform check_(v >= 5, 'mestre lê ficha_sistema de todas as fichas');
  select count(*) into v from bonus_ficha;
  perform check_(v >= 3, 'mestre lê bônus de todas as fichas');
  update ficha_sistema set nivel = 3 where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  perform check_(found, 'mestre edita ficha_sistema de NPC');
  update ficha_sistema set nivel = 1 where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  delete from bonus_ficha where personagem_id = 'f2000005-0000-4000-8000-000000000005';
end $$;

select como_postgres();

select como_postgres();

-- ---------- MAESTRIAS E PERÍCIAS (F2R.4) ----------
select como_postgres();
select check_(
  t_erro($q$insert into maestrias_personagem (personagem_id, nome, tipo, atributo, pontos)
    values ('f2000001-0000-4000-8000-000000000001', 'Reset X', 'reset', 'FOR', 10)$q$),
  'maestria de reset não aceita pontos');
select check_(
  t_erro($q$insert into maestrias_personagem (personagem_id, nome, atributo, nivel)
    values ('f2000001-0000-4000-8000-000000000001', 'Nível 6', 'FOR', 6)$q$),
  'maestria recusa nível acima de 5');
select check_(
  t_erro($q$insert into maestrias_personagem (personagem_id, nome, atributo, acoes_extras)
    values ('f2000001-0000-4000-8000-000000000001', 'Ações 6', 'FOR', 6)$q$),
  'maestria recusa ações extras acima de 5');
select check_(
  t_erro($q$insert into pericias_personagem (personagem_id, nome, nivel)
    values ('f2000001-0000-4000-8000-000000000001', 'Perícia 9', 9)$q$),
  'perícia recusa nível fora de 1 a 5');

insert into maestrias_personagem (id, personagem_id, nome, atributo, acoes_extras, visivel_ao_jogador) values
  ('f2a00001-0000-4000-8000-000000000001', 'f2000001-0000-4000-8000-000000000001', 'Corpo Relâmpago', 'AGI', 1, false),
  ('f2a00002-0000-4000-8000-000000000002', 'f2000001-0000-4000-8000-000000000001', 'M1 FOR', 'FOR', 0, false),
  ('f2a00003-0000-4000-8000-000000000003', 'f2000001-0000-4000-8000-000000000001', 'M2 FOR', 'FOR', 0, false),
  ('f2a00004-0000-4000-8000-000000000004', 'f2000001-0000-4000-8000-000000000001', 'M3 FOR', 'FOR', 0, false),
  ('f2a00005-0000-4000-8000-000000000005', 'f2000001-0000-4000-8000-000000000001', 'M4 FOR', 'FOR', 0, false),
  ('f2a00006-0000-4000-8000-000000000006', 'f2000004-0000-4000-8000-000000000004', 'Maestria visível NPC', 'CON', 0, true),
  ('f2a00007-0000-4000-8000-000000000007', 'f2000004-0000-4000-8000-000000000004', 'Maestria oculta NPC', 'DES', 0, false),
  ('f2a00008-0000-4000-8000-000000000008', 'f2000006-0000-4000-8000-000000000006', 'Maestria só nome', 'INT', 0, true)
on conflict (id) do nothing;

insert into pericias_personagem (id, personagem_id, nome, nivel, atributo, visivel_ao_jogador) values
  ('f2b00001-0000-4000-8000-000000000001', 'f2000001-0000-4000-8000-000000000001', 'Furtividade', 2, 'AGI', false),
  ('f2b00002-0000-4000-8000-000000000002', 'f2000004-0000-4000-8000-000000000004', 'Perícia visível NPC', null, null, true),
  ('f2b00003-0000-4000-8000-000000000003', 'f2000006-0000-4000-8000-000000000006', 'Perícia só nome', 1, 'PER', true)
on conflict (id) do nothing;

insert into maestrias_personagem (personagem_id, nome, atributo)
  select 'f2000001-0000-4000-8000-000000000001', 'M5 FOR', 'FOR'
  where not exists (
    select 1 from maestrias_personagem
    where personagem_id = 'f2000001-0000-4000-8000-000000000001' and nome = 'M5 FOR');
select check_(
  t_erro($q$insert into maestrias_personagem (personagem_id, nome, atributo)
    values ('f2000001-0000-4000-8000-000000000001', 'M6 FOR', 'FOR')$q$),
  'sexta maestria do mesmo atributo é recusada');
select check_(
  not t_erro($q$insert into maestrias_personagem (personagem_id, nome, atributo)
    values ('f2000001-0000-4000-8000-000000000001', 'M2 CAR', 'CAR')$q$),
  'maestria em atributo com menos de 5 passa');
select check_(
  (select count(*) from maestrias_personagem where personagem_id = 'f2000004-0000-4000-8000-000000000004') = 2,
  'maestrias do NPC liberado gravadas');

select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from maestrias_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 7, 'dona lê as maestrias do próprio PC');
  select count(*) into v from pericias_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 1, 'dona lê as perícias do próprio PC');
  select count(*) into v from textos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and tipo = 'maestrias';
  perform check_(v = 1, 'texto antigo de maestrias continua legível');
  update maestrias_personagem set nome = 'Corpo Relâmpago II'
  where id = 'f2a00001-0000-4000-8000-000000000001';
  perform check_(found, 'dona edita maestria do próprio PC');
  delete from maestrias_personagem where id = 'f2a00008-0000-4000-8000-000000000008';
  get diagnostics v = row_count;
  perform check_(v = 0, 'dona não apaga maestria de NPC');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from maestrias_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'outra jogadora não lê maestrias de PC alheio');
  select count(*) into v from pericias_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'outra jogadora não lê perícias de PC alheio');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  -- NPC liberado (f2000004): só a linha visível chega ao jogador.
  select count(*) into v from maestrias_personagem where personagem_id = 'f2000004-0000-4000-8000-000000000004';
  perform check_(v = 1, 'jogadora lê só a maestria visível do NPC liberado');
  select count(*) into v from maestrias_personagem where id = 'f2a00006-0000-4000-8000-000000000006';
  perform check_(v = 1, 'maestria visível do NPC liberado aparece');
  select count(*) into v from maestrias_personagem where id = 'f2a00007-0000-4000-8000-000000000007';
  perform check_(v = 0, 'maestria oculta do NPC liberado não aparece');
  select count(*) into v from pericias_personagem where personagem_id = 'f2000004-0000-4000-8000-000000000004';
  perform check_(v = 1, 'jogadora lê perícia visível do NPC liberado');
  -- NPC não liberado (f2000005): nada vaza. NPC só com nome liberado
  -- (f2000006): a linha marcada como visível aparece, como nos textos.
  select count(*) into v from maestrias_personagem where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  perform check_(v = 0, 'maestrias de NPC não liberado não aparecem');
  select count(*) into v from maestrias_personagem where personagem_id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 1, 'maestria visível de NPC só com nome liberado aparece');
  select count(*) into v from pericias_personagem where personagem_id = 'f2000005-0000-4000-8000-000000000005';
  perform check_(v = 0, 'perícias de NPC não liberado não aparecem');
  select count(*) into v from pericias_personagem where personagem_id = 'f2000006-0000-4000-8000-000000000006';
  perform check_(v = 1, 'perícia visível de NPC só com nome liberado aparece');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from maestrias_personagem;
  perform check_(v >= 9, 'mestre lê todas as maestrias');
  select count(*) into v from pericias_personagem;
  perform check_(v >= 3, 'mestre lê todas as perícias');
  update maestrias_personagem set efeito_md = '**novo**'
  where id = 'f2a00007-0000-4000-8000-000000000007';
  perform check_(found, 'mestre edita maestria oculta de NPC');
  update maestrias_personagem set efeito_md = ''
  where id = 'f2a00007-0000-4000-8000-000000000007';
end $$;

select como_postgres();

-- ---------- CAMINHOS DE ENERGIA (F2R.5) ----------
select como_postgres();
select check_(
  t_erro($q$insert into caminhos_personagem (personagem_id, caminho) values
    ('f2000001-0000-4000-8000-000000000001', 'caminho_invalido')$q$),
  'caminho fora dos 12 é recusado');

insert into caminhos_personagem (personagem_id, caminho, nivel_dominio, anotacoes) values
  ('f2000001-0000-4000-8000-000000000001', 'vitalidade', 3, 'coração do PC'),
  ('f2000004-0000-4000-8000-000000000004', 'manipulacao', 1, 'caminho do NPC livre'),
  ('f2000006-0000-4000-8000-000000000006', 'tempo', 2, 'caminho do NPC só nome');

select check_(
  t_erro($q$insert into caminhos_personagem (personagem_id, caminho)
    values ('f2000001-0000-4000-8000-000000000001', 'vitalidade')$q$),
  'caminho repetido no mesmo personagem é recusado');
select check_(
  not t_erro($q$insert into caminhos_personagem (personagem_id, caminho)
    values ('f2000001-0000-4000-8000-000000000001', 'axioma')$q$),
  'outro caminho no mesmo personagem passa');
select check_(
  t_erro($q$insert into caminhos_personagem (personagem_id, caminho, nivel_dominio)
    values ('f2000001-0000-4000-8000-000000000001', 'retorno', -5)$q$),
  'nível de domínio negativo é recusado');

select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from caminhos_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 2, 'dona lê caminhos do próprio PC');
  update caminhos_personagem set nivel_dominio = 4
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and caminho = 'vitalidade';
  perform check_(found, 'dona edita caminho do próprio PC');
  delete from caminhos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and caminho = 'axioma';
  perform check_(found, 'dona apaga caminho do próprio PC');
  update caminhos_personagem set nivel_dominio = 3
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and caminho = 'vitalidade';
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from caminhos_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'outra jogadora não lê caminhos de PC alheio');
  -- NPC liberado com atributos (f2000004): lê. NPC só com nome (f2000006)
  -- e NPC não liberado (f2000005): não lê.
  select count(*) into v from caminhos_personagem where personagem_id = 'f2000004-0000-4000-8000-000000000004';
  perform check_(v = 1, 'jogadora lê caminhos de NPC com atributos liberados');
  select count(*) into v from caminhos_personagem where personagem_id in
    ('f2000005-0000-4000-8000-000000000005', 'f2000006-0000-4000-8000-000000000006');
  perform check_(v = 0, 'jogadora não lê caminhos de NPC sem atributos liberados');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from caminhos_personagem;
  perform check_(v >= 3, 'mestre lê caminhos de todas as fichas');
  update caminhos_personagem set anotacoes = 'revisado'
  where personagem_id = 'f2000004-0000-4000-8000-000000000004' and caminho = 'manipulacao';
  perform check_(found, 'mestre edita caminho de NPC');
  update caminhos_personagem set anotacoes = 'caminho do NPC livre'
  where personagem_id = 'f2000004-0000-4000-8000-000000000004' and caminho = 'manipulacao';
end $$;

select como_postgres();

-- ---------- ITENS E EQUIPAMENTOS (F2R.6) ----------
select como_postgres();
select check_(
  t_erro($q$insert into itens (id, nome, categoria, dado_arma)
    values ('F2ITM00001', 'Poção', 'item', 'D6')$q$),
  'item comum com dado de arma é recusado');
select check_(
  t_erro($q$insert into itens (id, nome, categoria, bonus)
    values ('F2ITM00002', 'Amuleto', 'item', '+2')$q$),
  'item comum com bônus é recusado');
select check_(
  t_erro($q$insert into itens (id, nome, categoria)
    values ('F2ITM00003', 'X', 'arma')$q$),
  'categoria fora de item/equipamento é recusada');
select check_(
  t_erro($q$insert into itens (id, nome, categoria, dado_arma)
    values ('F2ITM00004', 'Espada', 'equipamento', 'D7')$q$),
  'dado de arma fora da lista é recusado');
select check_(
  t_erro($q$update itens set categoria = 'item', dado_arma = 'D6'
    where id = 'F2MORTO001'$q$),
  'item existente não pode virar item com dado');

-- ID de item (F4.1): 10 caracteres alfanuméricos, único.
select check_(
  t_erro($q$insert into itens (id, nome) values ('CURTO', 'X')$q$),
  'ID de item com menos de 10 caracteres é recusado');
select check_(
  t_erro($q$insert into itens (id, nome) values ('F2MORTO001', 'Repetido')$q$),
  'ID de item repetido é recusado');

insert into itens (id, nome, categoria, dado_arma, bonus, personagem_id) values
  ('F2ITM00005', 'Espada curta', 'equipamento', 'D6', '+1 dano', 'f2000001-0000-4000-8000-000000000001'),
  ('F2ITM00006', 'Arco', 'equipamento', 'D8', '', null),
  ('F2ITM00007', 'Elmo', 'equipamento', null, '+1 def', null)
on conflict (id) do update set
  categoria = excluded.categoria, dado_arma = excluded.dado_arma,
  bonus = excluded.bonus, personagem_id = excluded.personagem_id;
select check_(
  (select categoria = 'equipamento' and dado_arma = 'D6' and bonus = '+1 dano'
   from itens where id = 'F2ITM00005'),
  'equipamento aceita dado de arma e bônus');

-- PC do Morto está arquivado após o teste de morte; o mestre o reativa
-- para a transferência (só o mestre muda a situação de uma ficha).
select as_('f2.mestre@exemplo.com');
update personagens set ativo = true
where id = 'f2000003-0000-4000-8000-000000000003';
select como_postgres();

select as_('f2.dona@exemplo.com');
do $$
declare v text;
begin
  perform reivindicar_item('F2ITM00006', 'f2000001-0000-4000-8000-000000000001');
  select nome into v from itens where id = 'F2ITM00006';
  perform check_(v = 'Arco', 'dona reivindica equipamento do armazém');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v uuid;
begin
  perform transferir_item('F2ITM00005', 'f2000003-0000-4000-8000-000000000003');
  select personagem_id into v from itens where id = 'F2ITM00005';
  perform check_(v = 'f2000003-0000-4000-8000-000000000003', 'mestre transfere equipamento entre PCs');
  perform retirar_item('F2ITM00007');
  select personagem_id into v from itens where id = 'F2ITM00007';
  perform check_(v is null, 'mestre retira equipamento para o armazém');
end $$;

select como_postgres();

-- ---------- CRIAÇÃO DE ITENS (F4.2) ----------
select as_('f2.dona@exemplo.com');
do $$
declare v record;
begin
  insert into itens (id, nome, personagem_id)
    values ('F4ITM00001', 'Poção da dona', 'f2000001-0000-4000-8000-000000000001')
    returning personagem_id, ativo into v;
  perform check_(v.personagem_id = 'f2000001-0000-4000-8000-000000000001' and v.ativo,
    'jogadora cria item ativo na própria ficha');
  perform check_(t_erro($q$insert into itens (id, nome)
    values ('F4ITM00002', 'Item do armazém')$q$),
    'jogadora não cria item no armazém');
  perform check_(t_erro($q$insert into itens (id, nome, personagem_id)
    values ('F4ITM00003', 'Item alheio', 'f2000003-0000-4000-8000-000000000003')$q$),
    'jogadora não cria item em PC alheio');
  perform check_(t_erro($q$insert into itens (id, nome, personagem_id)
    values ('F4ITM00005', 'Item de NPC', 'f2000004-0000-4000-8000-000000000004')$q$),
    'jogadora não cria item em NPC');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v uuid;
begin
  insert into itens (id, nome) values ('F4ITM00004', 'Item do mestre')
    returning personagem_id into v;
  perform check_(v is null, 'mestre cria item no armazém');
end $$;

select como_postgres();

-- ---------- REIVINDICAÇÃO PELO ID (F4.3) ----------
select como_postgres();
-- PC da "outra" jogadora, para o teste de disputa do mesmo item.
insert into personagens (id, tipo, nome, dono_email) values
  ('f2000007-0000-4000-8000-000000000007', 'PC', 'PC da Outra', 'f2.outra@exemplo.com')
on conflict (id) do nothing;
insert into itens (id, nome, personagem_id) values
  ('F4ITM00006', 'Item do armazém A', null),
  ('F4ITM00007', 'Item do armazém B', null),
  ('F4ITM00008', 'Item disputado', null)
on conflict (id) do update set personagem_id = null;

select as_('f2.dona@exemplo.com');
do $$
declare v uuid;
begin
  perform reivindicar_item('F4ITM00006', 'f2000001-0000-4000-8000-000000000001');
  select personagem_id into v from itens where id = 'F4ITM00006';
  perform check_(v = 'f2000001-0000-4000-8000-000000000001', 'dona reivindica item do armazém');
  perform check_(t_erro($q$select reivindicar_item('F4ITM00006',
    'f2000001-0000-4000-8000-000000000001')$q$),
    'item já na ficha não pode ser reivindicado de novo');
  perform check_(t_erro($q$select reivindicar_item('F4ITM00007',
    'f2000003-0000-4000-8000-000000000003')$q$),
    'dona não reivindica para PC de outro jogador');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v uuid;
begin
  perform reivindicar_item('F4ITM00007', 'f2000007-0000-4000-8000-000000000007');
  select personagem_id into v from itens where id = 'F4ITM00007';
  perform check_(v = 'f2000007-0000-4000-8000-000000000007', 'outra jogadora reivindica para o próprio PC');
end $$;

-- Disputa: a segunda reivindicação do mesmo item falha (update atômico).
select as_('f2.dona@exemplo.com');
do $$
begin
  perform reivindicar_item('F4ITM00008', 'f2000001-0000-4000-8000-000000000001');
end $$;
select as_('f2.outra@exemplo.com');
do $$
begin
  perform check_(t_erro($q$select reivindicar_item('F4ITM00008',
    'f2000007-0000-4000-8000-000000000007')$q$),
    'segunda reivindicação do mesmo item falha');
end $$;
select como_postgres();

-- ---------- TRANSFERÊNCIA, RETIRADA E ENTREGA (F4.4) ----------
select como_postgres();
-- PC arquivado da morta, para os casos negativos.
insert into personagens (id, tipo, nome, dono_email, ativo) values
  ('f2000008-0000-4000-8000-000000000008', 'PC', 'PC Arquivado', 'f2.morto@exemplo.com', false)
on conflict (id) do nothing;
insert into itens (id, nome, personagem_id) values
  ('F4ITM00009', 'Item do PC arquivado', 'f2000008-0000-4000-8000-000000000008'),
  ('F4ITM00010', 'Item do armazém C', null),
  ('F4ITM00011', 'Item do NPC', 'f2000004-0000-4000-8000-000000000004')
on conflict (id) do update set
  personagem_id = excluded.personagem_id, visivel_ao_jogador = false;

-- Jogador transfere da própria ficha para outro PC ativo.
-- (a leitura de conferência é como postgres: depois da transferência o item
-- já não é mais visível para a doadora pelo RLS)
select as_('f2.dona@exemplo.com');
do $$
begin
  perform transferir_item('F4ITM00006', 'f2000007-0000-4000-8000-000000000007');
  perform check_(t_erro($q$select transferir_item('F4ITM00008',
    'f2000008-0000-4000-8000-000000000008')$q$),
    'não transfere para PC arquivado');
end $$;
select como_postgres();
do $$
declare v uuid;
begin
  select personagem_id into v from itens where id = 'F4ITM00006';
  perform check_(v = 'f2000007-0000-4000-8000-000000000007',
    'jogadora transfere item da própria ficha para outro PC');
end $$;

-- Jogador não transfere item que não é dele e não retira nada.
select as_('f2.outra@exemplo.com');
do $$
begin
  perform check_(t_erro($q$select transferir_item('F4ITM00008',
    'f2000007-0000-4000-8000-000000000007')$q$),
    'jogadora não transfere item de PC alheio');
  perform check_(t_erro($q$select retirar_item('F4ITM00008')$q$),
    'jogadora não retira item');
end $$;

-- Mestre retira item de ficha para o armazém.
select as_('f2.mestre@exemplo.com');
do $$
declare v uuid;
begin
  perform retirar_item('F4ITM00008');
  select personagem_id into v from itens where id = 'F4ITM00008';
  perform check_(v is null, 'mestre retira item para o armazém');
end $$;

-- Entrega: armazém e NPC vão para PC ativo; PC não entra por entregar_item.
select como_postgres();
update itens set visivel_ao_jogador = true where id = 'F4ITM00011';
select as_('f2.mestre@exemplo.com');
do $$
declare v record;
begin
  perform entregar_item('F4ITM00010', 'f2000001-0000-4000-8000-000000000001');
  select personagem_id, visivel_ao_jogador into v from itens where id = 'F4ITM00010';
  perform check_(v.personagem_id = 'f2000001-0000-4000-8000-000000000001',
    'mestre entrega item do armazém para PC');
  perform entregar_item('F4ITM00011', 'f2000007-0000-4000-8000-000000000007');
  select personagem_id, visivel_ao_jogador into v from itens where id = 'F4ITM00011';
  perform check_(v.personagem_id = 'f2000007-0000-4000-8000-000000000007'
    and not v.visivel_ao_jogador,
    'item de NPC entregue vira item de PC (visibilidade desligada)');
  -- Entrega também vale para NPC como destino (loot, ajuste do dono).
  perform entregar_item('F4ITM00004', 'f2000004-0000-4000-8000-000000000004');
  select personagem_id, visivel_ao_jogador into v from itens where id = 'F4ITM00004';
  perform check_(v.personagem_id = 'f2000004-0000-4000-8000-000000000004'
    and not v.visivel_ao_jogador,
    'mestre entrega item do armazém para NPC (loot)');
  perform check_(t_erro($q$select entregar_item('F4ITM00010',
    'f2000007-0000-4000-8000-000000000007')$q$),
    'entregar_item recusa item que já está em PC');
  perform check_(t_erro($q$select entregar_item('F4ITM00009',
    'f2000001-0000-4000-8000-000000000001')$q$),
    'entregar_item recusa item de PC arquivado');
  perform check_(t_erro($q$select entregar_item('F4ITM00008',
    'f2000008-0000-4000-8000-000000000008')$q$),
    'entregar_item recusa PC arquivado como destino');
end $$;

select as_('f2.dona@exemplo.com');
do $$
begin
  perform check_(t_erro($q$select entregar_item('F4ITM00008',
    'f2000001-0000-4000-8000-000000000001')$q$),
    'jogadora não entrega itens');
end $$;

select como_postgres();

-- ---------- PENDÊNCIA DE ITENS DE PC ARQUIVADO (F4.5) ----------
-- f2000008 está arquivado com F4ITM00009; abre a pendência como na morte.
insert into pendencias_mestre (tipo, personagem_id) values
  ('itens_pc_arquivado', 'f2000008-0000-4000-8000-000000000008')
on conflict do nothing;

select as_('f2.outra@exemplo.com');
do $$
declare v uuid;
begin
  select id into v from pendencias_mestre
  where personagem_id = 'f2000008-0000-4000-8000-000000000008' and resolvido_em is null;
  perform check_(v is null, 'jogadora não vê a pendência do mestre');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v_pend uuid; v_item uuid; n int;
begin
  select id into v_pend from pendencias_mestre
  where personagem_id = 'f2000008-0000-4000-8000-000000000008' and resolvido_em is null;
  perform check_(v_pend is not null, 'mestre vê a pendência aberta');
  -- Fica aberta até a decisão: nada acontece sem decidir_pendencia_itens.
  perform check_(exists (select 1 from itens where id = 'F4ITM00009'
    and personagem_id = 'f2000008-0000-4000-8000-000000000008'),
    'sem decisão, o item continua na ficha arquivada');
  perform decidir_pendencia_itens(v_pend, 'retirar');
  select personagem_id into v_item from itens where id = 'F4ITM00009';
  perform check_(v_item is null, 'decisão retirar devolve o item ao armazém');
  perform check_(exists (select 1 from pendencias_mestre
    where id = v_pend and resolvido_em is not null and decisao = 'retirar'),
    'pendência fica resolvida com a decisão');
  perform check_(t_erro($q$select decidir_pendencia_itens(
    '00000000-0000-4000-8000-000000000000', 'deixar')$q$),
    'decidir pendência inexistente falha');
end $$;

-- Caso "deixar": outra pendência em PC arquivado com item.
select como_postgres();
insert into personagens (id, tipo, nome, dono_email, ativo) values
  ('f2000009-0000-4000-8000-000000000009', 'PC', 'PC Arquivado 2', 'f2.morto@exemplo.com', false)
on conflict (id) do nothing;
insert into itens (id, nome, personagem_id) values
  ('F4ITM00012', 'Item que fica', 'f2000009-0000-4000-8000-000000000009')
on conflict (id) do update set personagem_id = excluded.personagem_id;
insert into pendencias_mestre (tipo, personagem_id) values
  ('itens_pc_arquivado', 'f2000009-0000-4000-8000-000000000009')
on conflict do nothing;

select as_('f2.mestre@exemplo.com');
do $$
declare v_pend uuid; v_item uuid;
begin
  select id into v_pend from pendencias_mestre
  where personagem_id = 'f2000009-0000-4000-8000-000000000009' and resolvido_em is null;
  perform decidir_pendencia_itens(v_pend, 'deixar');
  select personagem_id into v_item from itens where id = 'F4ITM00012';
  perform check_(v_item = 'f2000009-0000-4000-8000-000000000009',
    'decisão deixar mantém o item na ficha arquivada');
end $$;

select como_postgres();

-- ---------- ATIVAR/DESATIVAR E VISIBILIDADE DE ITEM (F4.6) ----------
select como_postgres();
insert into itens (id, nome, personagem_id) values
  ('F4ITM00013', 'Item do armazém p/ toggle', null),
  ('F4ITM00014', 'Item de PC p/ flag', 'f2000007-0000-4000-8000-000000000007'),
  ('F4ITM00016', 'Item de NPC p/ flag', 'f2000004-0000-4000-8000-000000000004')
on conflict (id) do update set personagem_id = excluded.personagem_id,
  ativo = true, visivel_ao_jogador = false;

select as_('f2.dona@exemplo.com');
do $$
declare v boolean;
begin
  -- Dona ativa/desativa o próprio item.
  update itens set ativo = false where id = 'F4ITM00001';
  select ativo into v from itens where id = 'F4ITM00001';
  perform check_(v = false, 'dona desativa item da própria ficha');
  update itens set ativo = true where id = 'F4ITM00001';
  select ativo into v from itens where id = 'F4ITM00001';
  perform check_(v = true, 'dona reativa item da própria ficha');
  -- Não mexe no armazém nem em item de NPC (nem enxerga o do NPC).
  update itens set ativo = false where id = 'F4ITM00013';
  update itens set ativo = false where id = 'F4ITM00016';
  -- A flag de visibilidade é recusada em item de PC.
  perform check_(t_erro($q$update itens set visivel_ao_jogador = true
    where id = 'F4ITM00001'$q$),
    'flag visível recusada em item de PC');
end $$;

select como_postgres();
do $$
declare v boolean;
begin
  select ativo into v from itens where id = 'F4ITM00013';
  perform check_(v = true, 'dona não desativa item do armazém');
  select ativo into v from itens where id = 'F4ITM00016';
  perform check_(v = true, 'dona não desativa item de NPC');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare n int;
begin
  -- Antes da flag, a jogadora não vê o item do NPC livre.
  select count(*) into n from itens where id = 'F4ITM00016';
  perform check_(n = 0, 'item de NPC oculto não aparece para o jogador');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare n int; v boolean;
begin
  -- Mestre liga a flag no item de NPC e o jogador passa a ver.
  update itens set visivel_ao_jogador = true where id = 'F4ITM00016';
  perform check_(t_erro($q$update itens set visivel_ao_jogador = true
    where id = 'F4ITM00014'$q$),
    'flag visível recusada em item de PC mesmo para o mestre');
  perform check_(t_erro($q$insert into itens (id, nome, visivel_ao_jogador)
    values ('F4ITM00015', 'Flag no armazém', true)$q$),
    'flag visível recusada em item do armazém');
  update itens set ativo = false where id = 'F4ITM00013';
  select ativo into v from itens where id = 'F4ITM00013';
  perform check_(v = false, 'mestre desativa item do armazém');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare n int;
begin
  select count(*) into n from itens where id = 'F4ITM00016';
  perform check_(n = 1, 'item de NPC visível aparece para o jogador');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
begin
  update itens set visivel_ao_jogador = false where id = 'F4ITM00016';
end $$;

select como_postgres();

-- ---------- PERMISSÃO DE ITENS (F4.7) ----------
-- Consolida: armazém invisível ao jogador, ativo/inativo, NPC (flag) e
-- PC arquivado (só leitura para o dono, decisão só do mestre).
select como_postgres();
insert into itens (id, nome, personagem_id, ativo) values
  ('F4ITM00017', 'Item inativo da dona', 'f2000001-0000-4000-8000-000000000001', false),
  ('F4ITM00018', 'Item do PC arquivado 2', 'f2000008-0000-4000-8000-000000000008', true),
  ('F4ITM00019', 'Item do armazém p/ apagar', null, true)
on conflict (id) do update set personagem_id = excluded.personagem_id,
  ativo = excluded.ativo, visivel_ao_jogador = false;

select as_('f2.dona@exemplo.com');
do $$
declare n int;
begin
  -- Armazém: nem leitura, nem update, nem delete.
  select count(*) into n from itens where personagem_id is null;
  perform check_(n = 0, 'jogadora não lista itens do armazém');
  update itens set ativo = false where id = 'F4ITM00019';
  delete from itens where id = 'F4ITM00019';
  -- Item inativo próprio aparece e pode ser reativado.
  update itens set ativo = true where id = 'F4ITM00017';
end $$;

select como_postgres();
do $$
declare v boolean; n int;
begin
  select ativo into v from itens where id = 'F4ITM00019';
  perform check_(v = true, 'jogadora não altera nem apaga item do armazém');
  select count(*) into n from itens where id = 'F4ITM00019';
  perform check_(n = 1, 'item do armazém continua existindo');
end $$;

select as_('f2.morto@exemplo.com');
do $$
declare n int;
begin
  -- Dono de PC arquivado: lê os itens (ficha arquivada é pública),
  -- mas não edita nem reivindica para ela.
  select count(*) into n from itens where id = 'F4ITM00018';
  perform check_(n = 1, 'dono lê item da própria ficha arquivada');
  update itens set ativo = false where id = 'F4ITM00018';
  perform check_(t_erro($q$select reivindicar_item('F4ITM00019',
    'f2000008-0000-4000-8000-000000000008')$q$),
    'reivindicação para PC arquivado é recusada');
  perform check_(t_erro($q$select transferir_item('F4ITM00018',
    'f2000001-0000-4000-8000-000000000001')$q$),
    'item de PC arquivado não transfere');
end $$;

select como_postgres();
do $$
declare v boolean;
begin
  select ativo into v from itens where id = 'F4ITM00018';
  perform check_(v = true, 'dono não edita item da ficha arquivada');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v boolean;
begin
  -- Mestre gerencia tudo: desativa item próprio de PC ativo, retira o
  -- inativo e o do PC arquivado (a ficha arquivada segue editável por ele).
  update itens set ativo = false where id = 'F4ITM00017';
  select ativo into v from itens where id = 'F4ITM00017';
  perform check_(v = false, 'mestre desativa item de PC ativo');
  perform retirar_item('F4ITM00017');
  perform retirar_item('F4ITM00018');
end $$;

select como_postgres();
do $$
declare v uuid; n int;
begin
  select personagem_id into v from itens where id = 'F4ITM00017';
  perform check_(v is null, 'mestre retira item inativo para o armazém');
  select personagem_id into v from itens where id = 'F4ITM00018';
  perform check_(v is null, 'mestre retira item de PC arquivado');
  select count(*) into n from itens where id = 'F4ITM00018';
  perform check_(n = 1, 'item retirado não é apagado');
end $$;

select como_postgres();

-- ---------- IMAGEM DO ITEM (F4.8) ----------
select como_postgres();
insert into midias (id, enviado_por, bucket_id, caminho_storage, largura, altura, bytes, nome, etiquetas, tipo, pixel_art_compartilhada, hash_conteudo) values
  ('f4a00000-0000-4000-8000-000000000001', 'f2.mestre@exemplo.com', 'midias',
   'midias/f4-item-a.png', 32, 32, 100, 'Ícone A', array['teste'], 'ilustracao', false, 'hash-f4-item-a'),
  ('f4a00000-0000-4000-8000-000000000002', 'f2.mestre@exemplo.com', 'midias',
   'midias/f4-item-b.png', 32, 32, 100, 'Ícone B', array['teste'], 'ilustracao', false, 'hash-f4-item-b')
on conflict (id) do update set tipo = 'ilustracao', pixel_art_compartilhada = false;

select as_('f2.mestre@exemplo.com');
do $$
declare n int;
begin
  -- Imagem em item de NPC oculto: o jogador não acessa a mídia.
  update itens set midia_id = 'f4a00000-0000-4000-8000-000000000001'
  where id = 'F4ITM00016';
  perform check_(exists (select 1 from midia_referencias
    where origem_tipo = 'item' and origem_id = 'F4ITM00016'
      and midia_id = 'f4a00000-0000-4000-8000-000000000001'),
    'trigger registra a imagem do item em midia_referencias');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare n int;
begin
  select count(*) into n from midias where id = 'f4a00000-0000-4000-8000-000000000001';
  perform check_(n = 0, 'imagem de item de NPC oculto não aparece para o jogador');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
begin
  update itens set visivel_ao_jogador = true where id = 'F4ITM00016';
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare n int;
begin
  select count(*) into n from midias where id = 'f4a00000-0000-4000-8000-000000000001';
  perform check_(n = 1, 'imagem de item de NPC visível aparece para o jogador');
end $$;

select as_('f2.dona@exemplo.com');
do $$
declare n int;
begin
  -- Jogadora não troca imagem de item que não é dela.
  update itens set midia_id = 'f4a00000-0000-4000-8000-000000000002'
  where id = 'F4ITM00016';
end $$;

select como_postgres();
do $$
declare v uuid;
begin
  select midia_id into v from itens where id = 'F4ITM00016';
  perform check_(v = 'f4a00000-0000-4000-8000-000000000001',
    'jogadora não troca imagem de item de NPC');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare n int;
begin
  -- Troca de imagem: a referência antiga sai, a mídia fica na biblioteca.
  update itens set midia_id = 'f4a00000-0000-4000-8000-000000000002'
  where id = 'F4ITM00016';
  perform check_(not exists (select 1 from midia_referencias
    where origem_tipo = 'item' and origem_id = 'F4ITM00016'
      and midia_id = 'f4a00000-0000-4000-8000-000000000001'),
    'troca de imagem remove a referência antiga');
  perform check_(exists (select 1 from midias
    where id = 'f4a00000-0000-4000-8000-000000000001'),
    'mídia anterior permanece na biblioteca');
  -- Remover a imagem apaga a referência.
  update itens set midia_id = null where id = 'F4ITM00016';
  perform check_(not exists (select 1 from midia_referencias
    where origem_tipo = 'item' and origem_id = 'F4ITM00016'),
    'remover imagem limpa a referência do item');
  update itens set visivel_ao_jogador = false where id = 'F4ITM00016';
end $$;

select como_postgres();

-- ---------- AVISOS DE AFINIDADE (F5.3) ----------
-- O envio é via realtime.send() (RPC enviar_aviso_realtime); a RLS de
-- realtime.messages decide quem publica e quem lê cada tópico.
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'afinidade:f2000001-0000-4000-8000-000000000001';
  perform check_(v >= 0, 'canal afinidade existe para contagem');
end $$;

select as_('f2.dona@exemplo.com');
do $$
begin
  -- Dona do PC envia aviso no próprio canal de afinidade.
  perform enviar_aviso_realtime(
    'afinidade:f2000001-0000-4000-8000-000000000001',
    'aviso',
    '{"mensagem":"PC da Dona aumentou em 1 coração com Alvo."}'::jsonb);
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'afinidade:f2000001-0000-4000-8000-000000000001'
    and event = 'aviso' and private and extension = 'broadcast';
  perform check_(v >= 1, 'dona publica aviso de afinidade no canal privado');
end $$;

select as_('f2.outra@exemplo.com');
do $$
begin
  -- Outra jogadora não é dona do PC: o insert é recusado pela RLS
  -- (realtime.send engole o erro, então a recusa é silenciosa).
  perform enviar_aviso_realtime(
    'afinidade:f2000001-0000-4000-8000-000000000001',
    'aviso',
    '{"mensagem":"invasão"}'::jsonb);
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'afinidade:f2000001-0000-4000-8000-000000000001'
    and payload ->> 'mensagem' = 'invasão';
  perform check_(v = 0, 'jogadora sem vínculo não publica no canal de afinidade');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
begin
  -- O mestre também não publica: o canal de afinidade é só do dono do PC.
  perform enviar_aviso_realtime(
    'afinidade:f2000001-0000-4000-8000-000000000001',
    'aviso',
    '{"mensagem":"aviso do mestre"}'::jsonb);
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'afinidade:f2000001-0000-4000-8000-000000000001'
    and payload ->> 'mensagem' = 'aviso do mestre';
  perform check_(v = 0, 'mestre não publica no canal de afinidade do PC');
end $$;

select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  -- Jogador não lê o canal de afinidade (só o mestre lê). O GUC
  -- realtime.topic simula o que o Realtime define ao autorizar o canal.
  perform set_config('realtime.topic',
    'afinidade:f2000001-0000-4000-8000-000000000001', false);
  select count(*) into v from realtime.messages
  where topic like 'afinidade:%';
  perform check_(v = 0, 'jogador não lê mensagens dos canais de afinidade');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  perform set_config('realtime.topic',
    'afinidade:f2000001-0000-4000-8000-000000000001', false);
  select count(*) into v from realtime.messages
  where topic = 'afinidade:f2000001-0000-4000-8000-000000000001'
    and event = 'aviso';
  perform check_(v >= 1, 'mestre lê os avisos de afinidade');
end $$;

select como_postgres();

-- ---------- AVISOS DE TRANSFERÊNCIA (F5.4) ----------
-- Canal privado `transferencia:<origem>:<destino>`: o mestre lê todos os
-- pares e cada jogador lê/publica só nos pares do próprio PC.
do $$
begin
  -- Fixture: garante um item no PC da Dona para a transferência
  -- (devolve ao PC da Dona em reexecuções, pois a transferência o move).
  insert into itens (id, nome, personagem_id, ativo) values
    ('F5AVIS0001', 'Item do aviso F5.4', 'f2000001-0000-4000-8000-000000000001', true)
  on conflict (id) do update set personagem_id = excluded.personagem_id;
end $$;

-- Dona transfere para o PC da Outra (f2000007).
select as_('f2.dona@exemplo.com');
do $$
begin
  perform transferir_item('F5AVIS0001', 'f2000007-0000-4000-8000-000000000007');
  perform check_(true, 'dona transfere item para outro PC');
end $$;

select as_('f2.dona@exemplo.com');
do $$
begin
  perform enviar_aviso_realtime(
    'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007',
    'aviso',
    '{"mensagem":"PC da Dona mandou algo para PC da Outra."}'::jsonb);
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007'
    and event = 'aviso' and private and extension = 'broadcast';
  perform check_(v >= 1, 'dona publica aviso de transferência no canal do par');
end $$;

-- A dona do PC de destino também publica no mesmo canal (é parte do par).
select as_('f2.outra@exemplo.com');
do $$
begin
  perform enviar_aviso_realtime(
    'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007',
    'aviso',
    '{"mensagem":"PC da Outra mandou algo para PC da Dona."}'::jsonb);
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007'
    and payload ->> 'mensagem' = 'PC da Outra mandou algo para PC da Dona.';
  perform check_(v >= 1, 'dona do PC de destino publica no canal do par');
end $$;

-- Jogadora sem vínculo com o par não publica nele.
select as_('f2.morto@exemplo.com');
do $$
begin
  perform enviar_aviso_realtime(
    'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007',
    'aviso',
    '{"mensagem":"invasão"}'::jsonb);
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007'
    and payload ->> 'mensagem' = 'invasão';
  perform check_(v = 0, 'jogadora sem vínculo com o par não publica no canal');
end $$;

-- Leitura: o mestre lê qualquer par; a jogadora lê só os pares do próprio PC.
select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  perform set_config('realtime.topic',
    'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007', false);
  select count(*) into v from realtime.messages
  where topic = 'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007'
    and event = 'aviso';
  perform check_(v >= 1, 'mestre lê avisos de transferência de qualquer par');
end $$;

-- Canal único do mestre ('avisos:mestre'): a política por par não escala
-- (N² canais), então o app usa este tópico só para o mestre.
select as_('f2.dona@exemplo.com');
do $$
begin
  -- Dona de um dos PCs do payload publica no canal do mestre.
  perform enviar_aviso_realtime(
    'avisos:mestre',
    'aviso',
    jsonb_build_object('mensagem', 'PC da Dona mandou algo para PC da Outra.',
      'origem', 'f2000001-0000-4000-8000-000000000001',
      'destino', 'f2000007-0000-4000-8000-000000000007'));
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'avisos:mestre' and event = 'aviso'
    and payload ->> 'mensagem' = 'PC da Dona mandou algo para PC da Outra.';
  perform check_(v >= 1, 'dona publica aviso de mestre com origem/destino no payload');
end $$;

-- Jogadora sem vínculo com os PCs do payload não publica no canal do mestre.
select as_('f2.morto@exemplo.com');
do $$
begin
  perform enviar_aviso_realtime(
    'avisos:mestre',
    'aviso',
    jsonb_build_object('mensagem', 'invasão',
      'origem', 'f2000001-0000-4000-8000-000000000001',
      'destino', 'f2000007-0000-4000-8000-000000000007'));
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'avisos:mestre' and payload ->> 'mensagem' = 'invasão';
  perform check_(v = 0, 'jogadora sem vínculo não publica no canal do mestre');
  -- Payload sem origem/destino também é recusado para jogador.
end $$;

select as_('f2.morto@exemplo.com');
do $$
begin
  perform enviar_aviso_realtime(
    'avisos:mestre',
    'aviso',
    '{"mensagem":"sem ids"}'::jsonb);
end $$;

select como_postgres();
do $$
declare v int;
begin
  select count(*) into v from realtime.messages
  where topic = 'avisos:mestre' and payload ->> 'mensagem' = 'sem ids';
  perform check_(v = 0, 'payload sem origem/destino não publica no canal do mestre');
end $$;

-- Leitura do canal do mestre: só o mestre lê; a jogadora não.
select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  perform set_config('realtime.topic', 'avisos:mestre', false);
  select count(*) into v from realtime.messages where topic = 'avisos:mestre';
  perform check_(v = 0, 'jogadora não lê o canal de avisos do mestre');
end $$;

select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  perform set_config('realtime.topic', 'avisos:mestre', false);
  select count(*) into v from realtime.messages where topic = 'avisos:mestre' and event = 'aviso';
  perform check_(v >= 1, 'mestre lê o canal único de avisos');
end $$;

select como_postgres();

select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  -- Par do próprio PC: lê.
  perform set_config('realtime.topic',
    'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007', false);
  select count(*) into v from realtime.messages
  where topic = 'transferencia:f2000001-0000-4000-8000-000000000001:f2000007-0000-4000-8000-000000000007';
  perform check_(v >= 1, 'dona lê canal de transferência do próprio PC');
  -- Par sem o próprio PC: não lê.
  perform set_config('realtime.topic',
    'transferencia:f2000003-0000-4000-8000-000000000003:f2000004-0000-4000-8000-000000000004', false);
  select count(*) into v from realtime.messages
  where topic = 'transferencia:f2000003-0000-4000-8000-000000000003:f2000004-0000-4000-8000-000000000004';
  perform check_(v = 0, 'jogadora não lê canal de transferência de PCs alheios');
end $$;

select como_postgres();

-- ---------- VERSÕES COM DADOS NOVOS (F2R.7) ----------
select como_postgres();
-- Estado conhecido antes de salvar.
delete from bonus_ficha where personagem_id = 'f2000001-0000-4000-8000-000000000001';
insert into bonus_ficha (personagem_id, campo, valor, nota) values
  ('f2000001-0000-4000-8000-000000000001', 'hp', 77, 'anel da versão');
update ficha_sistema set nivel = 9, classe_tipo = 'magico', resets = 3,
  hp_base = 500, bonus_sorte = 2
where personagem_id = 'f2000001-0000-4000-8000-000000000001';
update atributos_personagem set valor = 40, dado = 'D6', principal = true
where personagem_id = 'f2000001-0000-4000-8000-000000000001' and codigo = 'FOR';
update atributos_personagem set valor = 30, dado = '', principal = false
where personagem_id = 'f2000001-0000-4000-8000-000000000001' and codigo = 'DES';
insert into caminhos_personagem (personagem_id, caminho, nivel_dominio)
values ('f2000001-0000-4000-8000-000000000001', 'vitalidade', 3)
on conflict (personagem_id, caminho) do update set nivel_dominio = 3;

select as_('f2.dona@exemplo.com');
do $$
declare v1 uuid;
begin
  v1 := salvar_versao('f2000001-0000-4000-8000-000000000001', 'roundtrip F2R7');
  perform check_(v1 is not null, 'dona salva versão com dados novos');

  -- Mutila tudo e restaura.
  update ficha_sistema set nivel = 1, classe_tipo = 'fisico', resets = 0, bonus_sorte = 0
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  delete from bonus_ficha where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  delete from maestrias_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  delete from pericias_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  delete from caminhos_personagem where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  update atributos_personagem set valor = 999
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and codigo = 'FOR';

  perform restaurar_versao(v1);
  perform check_(true, 'dona restaura a versão sem erro');
end $$;

select como_postgres();
do $$
declare
  p uuid := 'f2000001-0000-4000-8000-000000000001';
  v int; t text; b boolean;
begin
  select nivel into v from ficha_sistema where personagem_id = p;
  perform check_(v = 9, 'restaurar devolve nível do sistema');
  select classe_tipo into t from ficha_sistema where personagem_id = p;
  perform check_(t = 'magico', 'restaurar devolve classe do sistema');
  select resets into v from ficha_sistema where personagem_id = p;
  perform check_(v = 3, 'restaurar devolve resets do sistema');
  select count(*) into v from bonus_ficha where personagem_id = p;
  perform check_(v = 1, 'restaurar devolve bônus');
  select count(*) into v from maestrias_personagem where personagem_id = p;
  perform check_(v = 7, 'restaurar devolve maestrias');
  select count(*) into v from pericias_personagem where personagem_id = p;
  perform check_(v = 1, 'restaurar devolve perícias');
  select nivel_dominio into v from caminhos_personagem
  where personagem_id = p and caminho = 'vitalidade';
  perform check_(v = 3, 'restaurar devolve caminhos');
  select valor into v from atributos_personagem where personagem_id = p and codigo = 'FOR';
  perform check_(v = 40, 'restaurar devolve valor do atributo');
  select dado into t from atributos_personagem where personagem_id = p and codigo = 'FOR';
  perform check_(t = 'D6', 'restaurar devolve dado do atributo');
  select principal into b from atributos_personagem where personagem_id = p and codigo = 'FOR';
  perform check_(b, 'restaurar devolve principal do atributo');
end $$;

-- Versão antiga: sem as chaves novas, atributos com ENE e 'destaque', dado inválido.
insert into fichas_versoes (id, personagem_id, nome, conteudo)
select 'f2aa0001-0000-4000-8000-000000000001', f.personagem_id, 'versao antiga F2R7',
  jsonb_set(f.conteudo - 'sistema' - 'bonus' - 'lista_maestrias' - 'lista_pericias' - 'caminhos',
    '{atributos}',
    (select jsonb_agg(jsonb_build_object(
        'codigo', case when a->>'codigo' = 'FOR' then 'ENE' else a->>'codigo' end,
        'valor', a->>'valor',
        'dado', case when a->>'codigo' = 'DES' then 'D7' else a->>'dado' end,
        'destaque', (a->>'codigo' = 'INT')) order by t.ord)
     from jsonb_array_elements(f.conteudo->'atributos') with ordinality as t(a, ord)))
from fichas_versoes f
where f.personagem_id = 'f2000001-0000-4000-8000-000000000001' and f.nome = 'roundtrip F2R7'
order by f.criado_em desc limit 1
on conflict (id) do update set conteudo = excluded.conteudo, nome = excluded.nome;

-- Mutila o estado atual: as listas novas não podem ser tocadas pela versão antiga.
update atributos_personagem set valor = 999
where personagem_id = 'f2000001-0000-4000-8000-000000000001' and codigo = 'FOR';
insert into bonus_ficha (personagem_id, campo, valor, nota) values
  ('f2000001-0000-4000-8000-000000000001', 'carga', 5, 'bônus pós-versão');
delete from maestrias_personagem
where personagem_id = 'f2000001-0000-4000-8000-000000000001'
  and nome = 'M1 FOR';
update caminhos_personagem set nivel_dominio = 9
where personagem_id = 'f2000001-0000-4000-8000-000000000001' and caminho = 'vitalidade';

select as_('f2.dona@exemplo.com');
do $$
begin
  perform restaurar_versao('f2aa0001-0000-4000-8000-000000000001');
  perform check_(true, 'versão antiga (ENE e destaque) restaura sem erro');
end $$;

select como_postgres();
do $$
declare
  p uuid := 'f2000001-0000-4000-8000-000000000001';
  v int; t text; b boolean;
begin
  select valor into v from atributos_personagem where personagem_id = p and codigo = 'FOR';
  perform check_(v = 999, 'ENE da versão antiga é ignorado (FOR não muda)');
  select dado into t from atributos_personagem where personagem_id = p and codigo = 'DES';
  perform check_(t = '', 'dado inválido da versão antiga vira vazio');
  select principal into b from atributos_personagem where personagem_id = p and codigo = 'INT';
  perform check_(b, 'destaque da versão antiga vira principal');
  select count(*) into v from bonus_ficha where personagem_id = p;
  perform check_(v = 2, 'versão antiga não toca nos bônus atuais');
  select count(*) into v from maestrias_personagem where personagem_id = p;
  perform check_(v = 6, 'versão antiga não toca nas maestrias atuais');
  select nivel_dominio into v from caminhos_personagem
  where personagem_id = p and caminho = 'vitalidade';
  perform check_(v = 9, 'versão antiga não toca nos caminhos atuais');
end $$;

-- ---------- CRIAÇÃO E APAGAR NPC (F2.19) ----------
select como_postgres();

-- Jogador não cria NPC nem PC em nome de outra pessoa.
select as_('f2.dona@exemplo.com');
do $$
begin
  perform check_(
    t_erro($q$insert into personagens (tipo, nome, dono_email)
      values ('NPC', 'NPC do jogador', null)$q$),
    'jogadora não cria NPC');
  perform check_(
    t_erro($q$insert into personagens (tipo, nome, dono_email, ativo)
      values ('PC', 'PC alheio', 'f2.outra@exemplo.com', true)$q$),
    'jogadora não cria PC em nome de outra jogadora');
end $$;

-- Mestre cria NPC (nasce sem liberação nenhuma).
select as_('f2.mestre@exemplo.com');
do $$
declare v uuid;
begin
  insert into personagens (tipo, nome, liberado_ao_jogador, atributos_liberados_ao_jogador)
  values ('NPC', 'NPC criado pelo mestre E2E', false, false)
  returning id into v;
  perform check_(v is not null, 'mestre cria NPC');
  perform check_(
    (select not liberado_ao_jogador and not atributos_liberados_ao_jogador
     from personagens where id = v),
    'NPC criado pelo mestre nasce sem liberação');
end $$;

-- Jogador não apaga NPC (delete bloqueado pelo RLS: some 0 linhas).
select as_('f2.dona@exemplo.com');
do $$
declare v int;
begin
  delete from personagens where nome = 'NPC criado pelo mestre E2E';
  get diagnostics v = row_count;
  perform check_(v = 0, 'jogadora não apaga NPC');
end $$;

-- Mestre apaga o NPC de teste.
select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  delete from personagens where nome = 'NPC criado pelo mestre E2E';
  get diagnostics v = row_count;
  perform check_(v = 1, 'mestre apaga NPC');
end $$;

select como_postgres();

-- ---------- RELAÇÕES (F5.1) ----------
select como_postgres();
select check_(
  t_erro($q$insert into relacoes (personagem_id, alvo_id, afinidade)
    values ('f2000001-0000-4000-8000-000000000001', 'f2000004-0000-4000-8000-000000000004', 0)$q$),
  'afinidade 0 é recusada');
select check_(
  t_erro($q$insert into relacoes (personagem_id, alvo_id, afinidade)
    values ('f2000001-0000-4000-8000-000000000001', 'f2000004-0000-4000-8000-000000000004', 11)$q$),
  'afinidade 11 é recusada');
select check_(
  t_erro($q$insert into relacoes (personagem_id, alvo_id, afinidade)
    values ('f2000001-0000-4000-8000-000000000001', 'f2000001-0000-4000-8000-000000000001', 5)$q$),
  'relação consigo mesmo é recusada');
insert into relacoes (personagem_id, alvo_id, afinidade, nota_curta) values
  ('f2000001-0000-4000-8000-000000000001', 'f2000004-0000-4000-8000-000000000004', 7, 'deve a vida');
select check_(
  t_erro($q$insert into relacoes (personagem_id, alvo_id, afinidade)
    values ('f2000001-0000-4000-8000-000000000001', 'f2000004-0000-4000-8000-000000000004', 3)$q$),
  'relação duplicada é recusada');
select check_(
  not t_erro($q$insert into relacoes (personagem_id, alvo_id, afinidade)
    values ('f2000001-0000-4000-8000-000000000001', 'f2000005-0000-4000-8000-000000000005', 10)$q$),
  'afinidade 10 passa');
delete from relacoes
where personagem_id = 'f2000001-0000-4000-8000-000000000001'
and alvo_id in ('f2000004-0000-4000-8000-000000000004', 'f2000005-0000-4000-8000-000000000005');

-- ---------- RELAÇÕES — PERMISSÃO (F5.5) ----------
-- Fixtures como postgres (ignora RLS): uma relação da Dona para NPC
-- liberado, uma da Outra para o mesmo NPC e uma da Dona para NPC oculto
-- (simula alvo que ficou oculto depois de relacionado).
select como_postgres();
insert into relacoes (personagem_id, alvo_id, afinidade, nota_curta) values
  ('f2000001-0000-4000-8000-000000000001', 'f2000004-0000-4000-8000-000000000004', 5, 'r1'),
  ('f2000007-0000-4000-8000-000000000007', 'f2000004-0000-4000-8000-000000000004', 3, 'r2'),
  ('f2000001-0000-4000-8000-000000000001', 'f2000005-0000-4000-8000-000000000005', 2, 'r3')
on conflict (personagem_id, alvo_id) do update
  set afinidade = excluded.afinidade, nota_curta = excluded.nota_curta;

-- Dona: vê as próprias relações com alvo visível; a do NPC oculto some.
select as_('f2.dona@exemplo.com');
do $$
declare v int; t text;
begin
  select count(*) into v from relacoes
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 1, 'dona vê só a relação com alvo visível do próprio PC');
  select count(*) into v from relacoes;
  perform check_(v = 1, 'dona não vê relações de PCs alheios');
  select nota_curta into t from relacoes
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(t = 'r1', 'relação visível é a do NPC liberado');
end $$;

-- Dona: não cria relação em ficha alheia nem com alvo invisível; cria com PC.
select check_(
  t_erro($q$insert into relacoes (personagem_id, alvo_id, afinidade)
    values ('f2000007-0000-4000-8000-000000000007', 'f2000004-0000-4000-8000-000000000004', 5)$q$),
  'jogadora não cria relação na ficha de PC alheio');
select check_(
  t_erro($q$insert into relacoes (personagem_id, alvo_id, afinidade)
    values ('f2000001-0000-4000-8000-000000000001', 'f2000005-0000-4000-8000-000000000005', 5)$q$),
  'jogadora não cria relação com NPC não liberado');
select check_(
  not t_erro($q$insert into relacoes (personagem_id, alvo_id, afinidade)
    values ('f2000001-0000-4000-8000-000000000001', 'f2000007-0000-4000-8000-000000000007', 4)$q$),
  'jogadora cria relação com outro PC');
delete from relacoes
where personagem_id = 'f2000001-0000-4000-8000-000000000001'
  and alvo_id = 'f2000007-0000-4000-8000-000000000007';

-- Dona: edita a própria relação; update/delete em relação alheia some 0 linhas.
do $$
declare v int;
begin
  update relacoes set afinidade = 6
  where personagem_id = 'f2000001-0000-4000-8000-000000000001'
    and alvo_id = 'f2000004-0000-4000-8000-000000000004';
  get diagnostics v = row_count;
  perform check_(v = 1, 'dona edita a própria relação');
  update relacoes set afinidade = 9
  where personagem_id = 'f2000007-0000-4000-8000-000000000007';
  get diagnostics v = row_count;
  perform check_(v = 0, 'dona não edita relação de PC alheio');
  delete from relacoes
  where personagem_id = 'f2000007-0000-4000-8000-000000000007';
  get diagnostics v = row_count;
  perform check_(v = 0, 'dona não apaga relação de PC alheio');
end $$;

-- Outra jogadora: vê só a própria relação; a da Dona (mesmo com alvo
-- liberado) continua invisível.
select as_('f2.outra@exemplo.com');
do $$
declare v int; t text;
begin
  select count(*) into v from relacoes;
  perform check_(v = 1, 'outra jogadora vê só as próprias relações');
  select nota_curta into t from relacoes;
  perform check_(t = 'r2', 'relação visível para a outra é a do próprio PC');
end $$;

-- Mestre: vê todas, inclusive a de alvo oculto.
select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from relacoes
  where personagem_id in ('f2000001-0000-4000-8000-000000000001',
                          'f2000007-0000-4000-8000-000000000007');
  perform check_(v = 3, 'mestre vê todas as relações, inclusive alvo oculto');
end $$;

select como_postgres();
delete from relacoes
where (personagem_id, alvo_id) in (
  ('f2000001-0000-4000-8000-000000000001', 'f2000004-0000-4000-8000-000000000004'),
  ('f2000007-0000-4000-8000-000000000007', 'f2000004-0000-4000-8000-000000000004'),
  ('f2000001-0000-4000-8000-000000000001', 'f2000005-0000-4000-8000-000000000005'));

-- ---------- LIBERAÇÃO DE FICHA DE PC (F2.20) ----------
-- Dona libera partes do próprio PC para outra jogadora, por parte.
select como_postgres();

-- Fixtures extras do PC da Dona: uma seção com entrada e um item.
select as_('f2.dona@exemplo.com');
insert into secoes (id, personagem_id, nome, ordem, visivel_ao_jogador) values
  ('f2e00002-0000-4000-8000-000000000002', 'f2000001-0000-4000-8000-000000000001', 'Seção do PC', 1, false)
on conflict (id) do nothing;
insert into itens (id, nome, personagem_id, ativo) values
  ('F2PCLIB001', 'Adaga do PC', 'f2000001-0000-4000-8000-000000000001', true)
on conflict (id) do nothing;

-- Sem liberação: outra jogadora não lê nada da ficha de PC alheio.
select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from atributos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'sem liberação, jogadora não lê atributos de PC alheio');
  select count(*) into v from ficha_sistema
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'sem liberação, jogadora não lê ficha_sistema de PC alheio');
  select count(*) into v from textos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and tipo = 'anotacoes';
  perform check_(v = 0, 'sem liberação, jogadora não lê anotações de PC alheio');
  select count(*) into v from secoes
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'sem liberação, jogadora não lê seções de PC alheio');
  select count(*) into v from itens where id = 'F2PCLIB001';
  perform check_(v = 0, 'sem liberação, jogadora não lê itens de PC alheio');
  perform check_(poder_total('f2000001-0000-4000-8000-000000000001') is null,
    'sem liberação, poder_total do PC alheio é nulo');
end $$;

-- Jogadora não cria liberação para ficha alheia nem para si mesma em PC alheio.
select check_(
  t_erro($q$insert into liberacoes_pc (personagem_id, jogador_email, anotacoes)
    values ('f2000001-0000-4000-8000-000000000001', 'f2.outra@exemplo.com', true)$q$),
  'jogadora não cria liberação na ficha de PC alheio');

-- Dona libera só anotações para outra.
select as_('f2.dona@exemplo.com');
insert into liberacoes_pc (personagem_id, jogador_email, anotacoes)
values ('f2000001-0000-4000-8000-000000000001', 'f2.outra@exemplo.com', true);

select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from textos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and tipo = 'anotacoes';
  perform check_(v = 1, 'com parte anotações, jogadora lê anotações do PC');
  select count(*) into v from textos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001' and tipo = 'maestrias';
  perform check_(v = 0, 'parte anotações não libera texto antigo de maestrias');
  select count(*) into v from atributos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'parte anotações não libera atributos');
  select count(*) into v from secoes
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'parte anotações não libera seções');
  perform check_(poder_total('f2000001-0000-4000-8000-000000000001') is null,
    'sem parte atributos, poder_total continua nulo');
end $$;

-- Dona adiciona atributos, seções e itens.
select as_('f2.dona@exemplo.com');
update liberacoes_pc set atributos = true, secoes = true, itens = true
where personagem_id = 'f2000001-0000-4000-8000-000000000001'
  and jogador_email = 'f2.outra@exemplo.com';

select as_('f2.outra@exemplo.com');
do $$
declare v int; t text;
begin
  select count(*) into v from atributos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 8, 'com parte atributos, jogadora lê os 8 atributos do PC');
  select count(*) into v from ficha_sistema
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 1, 'parte atributos libera recursos/passivos (ficha_sistema)');
  select count(*) into v from bonus_ficha
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v >= 1, 'parte atributos libera bônus');
  perform check_(poder_total('f2000001-0000-4000-8000-000000000001') is not null,
    'com parte atributos, poder_total do PC é visível');
  select count(*) into v from secoes
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 1, 'com parte seções, jogadora lê seções do PC');
  select count(*) into v from itens where id = 'F2PCLIB001';
  perform check_(v = 1, 'com parte itens, jogadora lê itens do PC');
  select count(*) into v from maestrias_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'sem parte maestrias, jogadora não lê maestrias do PC');
  select count(*) into v from pericias_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'sem parte pericias, jogadora não lê perícias do PC');
  select count(*) into v from imagens_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'sem parte imagens, jogadora não lê imagens do PC');
end $$;

-- Jogadora não edita a liberação alheia (update some 0 linhas).
do $$
declare v int;
begin
  update liberacoes_pc set atributos = false
  where personagem_id = 'f2000001-0000-4000-8000-000000000001'
    and jogador_email = 'f2.outra@exemplo.com';
  get diagnostics v = row_count;
  perform check_(v = 0, 'jogadora não edita liberação alheia');
  delete from liberacoes_pc
  where personagem_id = 'f2000001-0000-4000-8000-000000000001'
    and jogador_email = 'f2.outra@exemplo.com';
  get diagnostics v = row_count;
  perform check_(v = 0, 'jogadora não revoga liberação alheia');
end $$;

-- Dona revoga a liberação e a jogadora volta a não ver nada.
select as_('f2.dona@exemplo.com');
delete from liberacoes_pc
where personagem_id = 'f2000001-0000-4000-8000-000000000001'
  and jogador_email = 'f2.outra@exemplo.com';

select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from atributos_personagem
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'após revogar, jogadora não lê mais atributos do PC');
  select count(*) into v from liberacoes_pc
  where personagem_id = 'f2000001-0000-4000-8000-000000000001';
  perform check_(v = 0, 'liberação revogada some até para o próprio jogador');
end $$;

-- Dono não gerencia liberação de PC arquivado (spec 5.10: só enquanto ativa).
select as_('f2.mestre@exemplo.com');
update personagens set ativo = false
where id = 'f2000003-0000-4000-8000-000000000003';
select as_('f2.morto@exemplo.com');
select check_(
  t_erro($q$insert into liberacoes_pc (personagem_id, jogador_email, nome)
    values ('f2000003-0000-4000-8000-000000000003', 'f2.dona@exemplo.com', true)$q$),
  'dono de PC arquivado não cria liberação');
select as_('f2.mestre@exemplo.com');
update personagens set ativo = true
where id = 'f2000003-0000-4000-8000-000000000003';
delete from liberacoes_pc
where personagem_id = 'f2000003-0000-4000-8000-000000000003';

-- Limpeza das fixtures desta seção.
select as_('f2.dona@exemplo.com');
delete from itens where id = 'F2PCLIB001';
delete from secoes where id = 'f2e00002-0000-4000-8000-000000000002';

-- ---------- FICHA ARQUIVADA VISÍVEL A TODOS (F2.21) ----------
-- PC arquivado (ativo = falso) fica inteiro e só leitura para qualquer jogador.
select como_postgres();

-- Fixtures do PC do Morto: texto, seção e campo de cabeçalho.
insert into textos_personagem (personagem_id, tipo, texto_md, visivel_ao_jogador) values
  ('f2000003-0000-4000-8000-000000000003', 'anotacoes', 'anotação do morto', false),
  ('f2000003-0000-4000-8000-000000000003', 'maestrias',  'texto antigo do morto', false)
on conflict (personagem_id, tipo) do nothing;
insert into secoes (id, personagem_id, nome, ordem, visivel_ao_jogador) values
  ('f2e00003-0000-4000-8000-000000000003', 'f2000003-0000-4000-8000-000000000003', 'Seção do morto', 1, false)
on conflict (id) do nothing;
insert into campos_cabecalho (id, personagem_id, chave, valor, ordem, visivel_ao_jogador) values
  ('f2c00008-0000-4000-8000-000000000008', 'f2000003-0000-4000-8000-000000000003', 'Causa', 'Morte', 1, false)
on conflict (id) do nothing;

-- Arquiva o PC do Morto como mestre.
select as_('f2.mestre@exemplo.com');
update personagens set ativo = false
where id = 'f2000003-0000-4000-8000-000000000003';

-- Jogadora sem relação e sem liberação lê a ficha arquivada inteira.
select as_('f2.outra@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from atributos_personagem
  where personagem_id = 'f2000003-0000-4000-8000-000000000003';
  perform check_(v = 8, 'ficha arquivada: jogadora lê os atributos');
  select count(*) into v from ficha_sistema
  where personagem_id = 'f2000003-0000-4000-8000-000000000003';
  perform check_(v = 1, 'ficha arquivada: jogadora lê ficha_sistema');
  select count(*) into v from textos_personagem
  where personagem_id = 'f2000003-0000-4000-8000-000000000003';
  perform check_(v = 2, 'ficha arquivada: jogadora lê todos os textos, inclusive o antigo');
  select count(*) into v from secoes
  where personagem_id = 'f2000003-0000-4000-8000-000000000003';
  perform check_(v = 1, 'ficha arquivada: jogadora lê seções');
  select count(*) into v from campos_cabecalho
  where personagem_id = 'f2000003-0000-4000-8000-000000000003';
  perform check_(v = 1, 'ficha arquivada: jogadora lê cabeçalho');
  select count(*) into v from itens where id = 'F2MORTO001';
  perform check_(v = 1, 'ficha arquivada: jogadora lê itens');
  select count(*) into v from notas_mestre
  where personagem_id = 'f2000003-0000-4000-8000-000000000003';
  perform check_(v = 0, 'ficha arquivada: notas do mestre continuam fora');
  perform check_(poder_total('f2000003-0000-4000-8000-000000000003') is not null,
    'ficha arquivada: poder_total visível');
end $$;

-- Só leitura: a jogadora não altera nada da ficha arquivada.
do $$
declare v int;
begin
  update atributos_personagem set valor = 999
  where personagem_id = 'f2000003-0000-4000-8000-000000000003' and codigo = 'FOR';
  get diagnostics v = row_count;
  perform check_(v = 0, 'ficha arquivada: jogadora não edita atributos');
  update textos_personagem set texto_md = 'invasão'
  where personagem_id = 'f2000003-0000-4000-8000-000000000003' and tipo = 'anotacoes';
  get diagnostics v = row_count;
  perform check_(v = 0, 'ficha arquivada: jogadora não edita textos');
end $$;

-- Reativa o PC do Morto para não quebrar o estado das fixtures.
select as_('f2.mestre@exemplo.com');
update personagens set ativo = true
where id = 'f2000003-0000-4000-8000-000000000003';

-- ---------- NÓS DA LORE (F6.1) ----------
-- Tipos e estrutura já existiam no schema v1.26; aqui ficam as verificações
-- reexecutáveis: ciclo bloqueado pela trigger, regras de pasta/documento e
-- escrita só do mestre.
select como_postgres();
delete from liberacoes_lore where no_id::text like 'f60000%';
delete from nos_lore where id::text like 'f60000%';

select as_('f2.mestre@exemplo.com');
do $$
declare v uuid;
begin
  insert into nos_lore (id, tipo, titulo) values
    ('f6000001-0000-4000-8000-000000000001', 'pasta', 'Reino F6.1');
  insert into nos_lore (id, tipo, titulo, pai_id) values
    ('f6000002-0000-4000-8000-000000000002', 'pasta', 'Província',
     'f6000001-0000-4000-8000-000000000001');
  insert into nos_lore (id, tipo, titulo, pai_id) values
    ('f6000003-0000-4000-8000-000000000003', 'documento', 'Crônica',
     'f6000002-0000-4000-8000-000000000002');
  perform check_(true, 'mestre cria pasta e documento na lore');

  -- Documento sempre dentro de pasta (check do schema).
  perform check_(
    t_erro($q$insert into nos_lore (tipo, titulo) values ('documento', 'Solto')$q$),
    'documento sem pasta é recusado');
  -- Documento não pode ter filhos (trigger).
  perform check_(
    t_erro($q$insert into nos_lore (tipo, titulo, pai_id)
      values ('pasta', 'Pasta filha de documento', 'f6000003-0000-4000-8000-000000000003')$q$),
    'pasta dentro de documento é recusada');
  -- Ciclo: pasta não entra nela mesma nem em descendente (trigger).
  perform check_(
    t_erro($q$update nos_lore set pai_id = 'f6000001-0000-4000-8000-000000000001'
      where id = 'f6000001-0000-4000-8000-000000000001'$q$),
    'mover pasta para dentro dela mesma é recusado');
  perform check_(
    t_erro($q$update nos_lore set pai_id = 'f6000003-0000-4000-8000-000000000003'
      where id = 'f6000001-0000-4000-8000-000000000001'$q$),
    'mover pasta para dentro de descendente é recusado');
  -- Pasta pode mudar de lugar normalmente.
  update nos_lore set pai_id = null
  where id = 'f6000002-0000-4000-8000-000000000002';
  perform check_(true, 'mover pasta para a raiz é permitido');
end $$;

-- Jogadora não escreve na lore.
select as_('f2.dona@exemplo.com');
select check_(
  t_erro($q$insert into nos_lore (tipo, titulo) values ('pasta', 'Invasão')$q$),
  'jogadora não cria nó de lore');
do $$
declare v int;
begin
  update nos_lore set titulo = 'invasão'
  where id = 'f6000001-0000-4000-8000-000000000001';
  get diagnostics v = row_count;
  perform check_(v = 0, 'jogadora não edita nó de lore');
  delete from nos_lore where id = 'f6000001-0000-4000-8000-000000000001';
  get diagnostics v = row_count;
  perform check_(v = 0, 'jogadora não apaga nó de lore');
end $$;

-- ---------- LORE: CRUD E APAGAR PASTA (F6.2) ----------
-- A árvore e o CRUD são exercitados na interface; aqui ficam as regras do
-- banco: data opcional em qualquer nó e o apagar_pasta com/sem destino.
select as_('f2.mestre@exemplo.com');
do $$
declare v int;
begin
  insert into nos_lore (id, tipo, titulo, ano_mundo, texto_data) values
    ('f6000010-0000-4000-8000-000000000010', 'pasta', 'Era das Cinzas', -120, 'Inverno eterno');
  insert into nos_lore (id, tipo, titulo, pai_id) values
    ('f6000011-0000-4000-8000-000000000011', 'documento', 'Crônica da guerra',
     'f6000010-0000-4000-8000-000000000010');
  insert into nos_lore (id, tipo, titulo) values
    ('f6000012-0000-4000-8000-000000000012', 'pasta', 'Destino F6.2');
  perform check_(true, 'pasta aceita ano do mundo negativo e texto de data');

  -- Apagar pasta COM destino: documentos mudam de pasta e a subárvore some.
  v := apagar_pasta('f6000010-0000-4000-8000-000000000010',
                    'f6000012-0000-4000-8000-000000000012');
  perform check_(v = 1, 'apagar_pasta com destino devolve 1 documento movido');
  perform check_(
    (select pai_id from nos_lore where id = 'f6000011-0000-4000-8000-000000000011')
      = 'f6000012-0000-4000-8000-000000000012',
    'documento foi movido para a pasta de destino');
  perform check_(
    not exists (select 1 from nos_lore where id = 'f6000010-0000-4000-8000-000000000010'),
    'pasta apagada some da árvore');

  -- Apagar pasta SEM destino: documentos e subárvore somem juntos.
  insert into nos_lore (id, tipo, titulo) values
    ('f6000013-0000-4000-8000-000000000013', 'pasta', 'Pasta solitária');
  insert into nos_lore (id, tipo, titulo, pai_id) values
    ('f6000014-0000-4000-8000-000000000014', 'documento', 'Doc solitário',
     'f6000013-0000-4000-8000-000000000013');
  v := apagar_pasta('f6000013-0000-4000-8000-000000000013');
  perform check_(v = 1, 'apagar_pasta sem destino devolve 1 documento apagado');
  perform check_(
    not exists (select 1 from nos_lore where id::text like 'f600001%' and id <> 'f6000011-0000-4000-8000-000000000011' and id <> 'f6000012-0000-4000-8000-000000000012'),
    'árvore apagada por completo');
end $$;

-- Limpeza dos fixtures da lore.
select as_('f2.mestre@exemplo.com');
delete from nos_lore where id::text like 'f60000%';

-- ---------- LIBERAÇÃO DE LORE POR FICHA (F6.3) ----------
-- Allowlist em liberacoes_lore: recursivo cobre descendentes (inclusive os
-- criados depois), so_no vale só para o nó; só PC recebe liberação.
select como_postgres();
delete from liberacoes_lore where no_id::text like 'f63000%';
delete from nos_lore where id::text like 'f63000%';

select as_('f2.mestre@exemplo.com');
insert into nos_lore (id, tipo, titulo) values
  ('f6300001-0000-4000-8000-000000000001', 'pasta', 'Mundo F6.3');
insert into nos_lore (id, tipo, titulo, pai_id) values
  ('f6300002-0000-4000-8000-000000000002', 'pasta', 'Reino',
   'f6300001-0000-4000-8000-000000000001');
insert into nos_lore (id, tipo, titulo, pai_id) values
  ('f6300003-0000-4000-8000-000000000003', 'documento', 'Crônica',
   'f6300002-0000-4000-8000-000000000002');
insert into nos_lore (id, tipo, titulo, pai_id) values
  ('f6300004-0000-4000-8000-000000000004', 'documento', 'Mapa',
   'f6300001-0000-4000-8000-000000000001');

-- Liberar pasta inteira (recursivo) para o PC da Dona.
insert into liberacoes_lore (no_id, personagem_id, modo) values
  ('f6300001-0000-4000-8000-000000000001',
   'f2000001-0000-4000-8000-000000000001', 'recursivo');
select check_(true, 'mestre libera pasta de forma recursiva');

-- Conteúdo criado DEPOIS da liberação também aparece (recursivo cobre o futuro).
insert into nos_lore (id, tipo, titulo, pai_id) values
  ('f6300005-0000-4000-8000-000000000005', 'documento', 'Capítulo novo',
   'f6300002-0000-4000-8000-000000000002');

-- A dona vê a árvore inteira (5 nós), inclusive o criado depois.
select as_('f2.dona@exemplo.com');
select check_(
  (select count(*) from nos_lore
   where id::text like 'f63000%'
     and id in ('f6300001-0000-4000-8000-000000000001','f6300002-0000-4000-8000-000000000002',
                'f6300003-0000-4000-8000-000000000003','f6300004-0000-4000-8000-000000000004',
                'f6300005-0000-4000-8000-000000000005')) = 5,
  'liberação recursiva cobre toda a subárvore e o conteúdo futuro');

-- Jogadora não escreve na allowlist.
select as_('f2.dona@exemplo.com');
select check_(
  t_erro($q$insert into liberacoes_lore (no_id, personagem_id, modo) values
    ('f6300004-0000-4000-8000-000000000004',
     'f2000001-0000-4000-8000-000000000001', 'so_no')$q$),
  'jogadora não cria liberação de lore');

-- so_no para o PC do Morto: ele vê só o documento, sem os ancestrais.
select as_('f2.mestre@exemplo.com');
insert into liberacoes_lore (no_id, personagem_id, modo) values
  ('f6300003-0000-4000-8000-000000000003',
   'f2000003-0000-4000-8000-000000000003', 'so_no');
select as_('f2.morto@exemplo.com');
select check_(
  (select count(*) from nos_lore where id::text like 'f63000%') = 1
    and exists (select 1 from nos_lore where id = 'f6300003-0000-4000-8000-000000000003'),
  'liberação so_no mostra só o nó, sem os ancestrais');

-- NPC não recebe liberação (trigger validar_liberacao).
select as_('f2.mestre@exemplo.com');
select check_(
  t_erro($q$insert into liberacoes_lore (no_id, personagem_id, modo) values
    ('f6300001-0000-4000-8000-000000000001',
     'f2000004-0000-4000-8000-000000000004', 'recursivo')$q$),
  'liberação para NPC é recusada');

-- Trocar recursivo por so_no reduz a visão aos nós com liberação própria.
update liberacoes_lore set modo = 'so_no'
where no_id = 'f6300001-0000-4000-8000-000000000001'
  and personagem_id = 'f2000001-0000-4000-8000-000000000001';
select as_('f2.dona@exemplo.com');
select check_(
  (select count(*) from nos_lore where id::text like 'f63000%') = 1
    and exists (select 1 from nos_lore where id = 'f6300001-0000-4000-8000-000000000001'),
  'recursivo trocado por so_no esconde os descendentes');

-- Revogar a liberação: o nó some para a ficha.
select as_('f2.mestre@exemplo.com');
delete from liberacoes_lore
where no_id = 'f6300001-0000-4000-8000-000000000001'
  and personagem_id = 'f2000001-0000-4000-8000-000000000001';
select as_('f2.dona@exemplo.com');
select check_(
  (select count(*) from nos_lore where id::text like 'f63000%') = 0,
  'revogar liberação esconde o nó da ficha');

-- Limpeza dos fixtures da lore (F6.3).
select as_('f2.mestre@exemplo.com');
delete from liberacoes_lore where no_id::text like 'f63000%';
delete from nos_lore where id::text like 'f63000%';
select como_postgres();

-- ---------- LINKS DO COMANDO / (F6.4) ----------
-- A tabela links é derivada do markdown; aqui ficam as regras de escrita:
-- origem 'no' só do mestre, origem 'maestria' aponta para
-- maestrias_personagem.id, e um link nunca libera o destino.
select como_postgres();
delete from links where origem_id::text like 'f64000%'
  or origem_id = 'f2a00001-0000-4000-8000-000000000001';
delete from nos_lore where id::text like 'f64000%';
delete from itens where id = 'F6LNKITM01';

select as_('f2.mestre@exemplo.com');
insert into nos_lore (id, tipo, titulo) values
  ('f6400001-0000-4000-8000-000000000001', 'pasta', 'Reino dos Links');
insert into nos_lore (id, tipo, titulo, pai_id) values
  ('f6400002-0000-4000-8000-000000000002', 'documento', 'Crônica linkada',
   'f6400001-0000-4000-8000-000000000001'),
  ('f6400003-0000-4000-8000-000000000003', 'documento', 'Segredo linkado',
   'f6400001-0000-4000-8000-000000000001');
insert into itens (id, nome, personagem_id) values
  ('F6LNKITM01', 'Pingente', 'f2000001-0000-4000-8000-000000000001');

-- Mestre linka de um documento para pasta, PC e item.
insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
  ('no', 'f6400002-0000-4000-8000-000000000002', 'no',
   'f6400001-0000-4000-8000-000000000001'),
  ('no', 'f6400002-0000-4000-8000-000000000002', 'personagem',
   'f2000001-0000-4000-8000-000000000001'),
  ('no', 'f6400002-0000-4000-8000-000000000002', 'item', 'F6LNKITM01');
select check_(
  (select count(*) from links where origem_id = 'f6400002-0000-4000-8000-000000000002') = 3,
  'mestre grava links de lore para nó, personagem e item');

-- Jogadora não escreve link com origem 'no' (só mestre edita lore).
select as_('f2.dona@exemplo.com');
select check_(
  t_erro($q$insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
    ('no', 'f6400002-0000-4000-8000-000000000002', 'no',
     'f6400001-0000-4000-8000-000000000001')$q$),
  'jogadora não cria link em documento de lore');

-- Origem 'maestria' resolve a ficha por maestrias_personagem.id: a dona
-- linka da própria maestria; um id de maestria alheia é recusado.
insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
  ('maestria', 'f2a00001-0000-4000-8000-000000000001', 'item', 'F6LNKITM01');
select check_(
  exists (select 1 from links where origem_tipo = 'maestria'
          and origem_id = 'f2a00001-0000-4000-8000-000000000001'),
  'jogadora linka da própria maestria (origem = maestrias_personagem.id)');
select check_(
  t_erro($q$insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
    ('maestria', 'f2a00006-0000-4000-8000-000000000006', 'item', 'F6LNKITM01')$q$),
  'jogadora não linka da maestria de NPC alheio');

-- Um link não libera nada: liberar o documento que cita o segredo não
-- mostra o segredo para a jogadora.
select as_('f2.mestre@exemplo.com');
insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
  ('no', 'f6400002-0000-4000-8000-000000000002', 'no',
   'f6400003-0000-4000-8000-000000000003');
insert into liberacoes_lore (no_id, personagem_id, modo) values
  ('f6400002-0000-4000-8000-000000000002',
   'f2000001-0000-4000-8000-000000000001', 'so_no');
select as_('f2.dona@exemplo.com');
select check_(
  exists (select 1 from nos_lore where id = 'f6400002-0000-4000-8000-000000000002')
    and not exists (select 1 from nos_lore where id = 'f6400003-0000-4000-8000-000000000003'),
  'link não libera o destino: segredo continua oculto');
select check_(
  (select count(*) from links
   where origem_tipo = 'no' and origem_id = 'f6400002-0000-4000-8000-000000000002') >= 1,
  'jogadora vê os links do documento liberado');

-- Limpeza dos fixtures de links (F6.4).
select as_('f2.mestre@exemplo.com');
delete from links where origem_id::text like 'f64000%'
  or origem_id = 'f2a00001-0000-4000-8000-000000000001';
delete from liberacoes_lore where no_id::text like 'f64000%';
delete from nos_lore where id::text like 'f64000%';
delete from itens where id = 'F6LNKITM01';
select como_postgres();

-- ---------- RESOLUÇÃO DE LINKS PARA EXIBIÇÃO (F6.5) ----------
-- resolver_link devolve nome só quando o destino é visível ao usuário;
-- "oculto" nunca traz o título (segredo não vaza) e "removido" cobre
-- destino apagado.
select as_('f2.mestre@exemplo.com');
insert into nos_lore (id, tipo, titulo, pai_id, conteudo_md) values
  ('f6500000-0000-4000-8000-000000000000', 'pasta', 'Mundo F6.5', null, ''),
  ('f6500001-0000-4000-8000-000000000001', 'documento', 'Segredo F6.5',
   'f6500000-0000-4000-8000-000000000000', 'x'),
  ('f6500002-0000-4000-8000-000000000002', 'documento', 'Revelado F6.5',
   'f6500000-0000-4000-8000-000000000000', 'x');
insert into liberacoes_lore (no_id, personagem_id, modo) values
  ('f6500002-0000-4000-8000-000000000002',
   'f2000001-0000-4000-8000-000000000001', 'so_no');
insert into itens (id, nome, personagem_id, visivel_ao_jogador) values
  ('F6LKITM001', 'Item do PC', 'f2000001-0000-4000-8000-000000000001', false),
  ('F6LKITM002', 'Item oculto do NPC', 'f2000005-0000-4000-8000-000000000005', false),
  ('F6LKITM003', 'Item do armazem', null, false);

select as_('f2.dona@exemplo.com');
select check_(
  (resolver_link('no', 'f6500001-0000-4000-8000-000000000001')->>'status') = 'oculto'
    and resolver_link('no', 'f6500001-0000-4000-8000-000000000001')->>'nome' is null,
  'jogadora: lore oculta vira "conteúdo não liberado" sem vazar o título');
select check_(
  (resolver_link('no', 'f6500002-0000-4000-8000-000000000002')->>'status') = 'visivel'
    and resolver_link('no', 'f6500002-0000-4000-8000-000000000002')->>'nome' = 'Revelado F6.5',
  'jogadora: lore liberada resolve nome atual');
select check_(
  resolver_link('no', 'f65000ff-0000-4000-8000-0000000000ff')->>'status' = 'removido',
  'jogadora: nó inexistente vira "conteúdo removido"');
select check_(
  (resolver_link('personagem', 'f2000005-0000-4000-8000-000000000005')->>'status') = 'oculto'
    and resolver_link('personagem', 'f2000005-0000-4000-8000-000000000005')->>'nome' is null,
  'jogadora: NPC não liberado vira "conteúdo não liberado"');
select check_(
  (resolver_link('personagem', 'f2000004-0000-4000-8000-000000000004')->>'status') = 'visivel'
    and resolver_link('personagem', 'f2000003-0000-4000-8000-000000000003')->>'status' = 'visivel',
  'jogadora: PC e NPC liberado resolvem o nome');
select check_(
  (resolver_link('item', 'F6LKITM001')->>'status') = 'visivel'
    and (resolver_link('item', 'F6LKITM002')->>'status') = 'oculto'
    and (resolver_link('item', 'F6LKITM003')->>'status') = 'oculto',
  'jogadora: item próprio visível; item de NPC oculto e armazém viram "não liberado"');

select as_('f2.mestre@exemplo.com');
select check_(
  (resolver_link('no', 'f6500001-0000-4000-8000-000000000001')->>'status') = 'visivel'
    and resolver_link('no', 'f6500001-0000-4000-8000-000000000001')->>'nome' = 'Segredo F6.5'
    and (resolver_link('item', 'F6LKITM002')->>'status') = 'visivel'
    and (resolver_link('item', 'F6LKITM003')->>'status') = 'visivel',
  'mestre resolve nome de tudo, inclusive oculto e armazém');

-- Limpeza (F6.5).
delete from links where destino_id::text like 'f65000%' or destino_id like 'F6LKITM%';
delete from liberacoes_lore where no_id::text like 'f65000%';
delete from nos_lore where id::text like 'f65000%';
delete from itens where id like 'F6LKITM%';
select como_postgres();

-- ---------- IMAGEM DO NÓ DA LORE (F6.6) ----------
-- Ícone de pasta e capa de documento usam nos_lore.midia_id; o trigger
-- registra em midia_referencias (origem 'no_lore') para que a mídia siga a
-- visibilidade do nó — imagem de documento secreto não vaza.
select como_postgres();
insert into midias (id, enviado_por, bucket_id, caminho_storage, largura, altura, bytes, nome, etiquetas, tipo, pixel_art_compartilhada, hash_conteudo) values
  ('f6a00000-0000-4000-8000-000000000001', 'f2.mestre@exemplo.com', 'midias',
   'midias/f6-no-a.png', 32, 32, 100, 'Ícone F6', array['teste'], 'pixel_art', true, 'hash-f6-no-a')
on conflict (id) do nothing;

insert into nos_lore (id, tipo, titulo, pai_id, midia_id) values
  ('f6600000-0000-4000-8000-000000000000', 'pasta', 'Mundo F6.6', null,
   'f6a00000-0000-4000-8000-000000000001'),
  ('f6600001-0000-4000-8000-000000000001', 'documento', 'Doc F6.6',
   'f6600000-0000-4000-8000-000000000000', null);

select check_(
  exists (select 1 from midia_referencias
    where origem_tipo = 'no_lore' and origem_id = 'f6600000-0000-4000-8000-000000000000'
      and midia_id = 'f6a00000-0000-4000-8000-000000000001'),
  'trigger registra a imagem do nó em midia_referencias');

-- Trocar a imagem move a referência; remover limpa.
update nos_lore set midia_id = null where id = 'f6600000-0000-4000-8000-000000000000';
select check_(
  not exists (select 1 from midia_referencias
    where origem_tipo = 'no_lore' and origem_id = 'f6600000-0000-4000-8000-000000000000'),
  'remover imagem do nó limpa a referência');
update nos_lore set midia_id = 'f6a00000-0000-4000-8000-000000000001'
where id = 'f6600000-0000-4000-8000-000000000000';

-- Jogadora não escreve em nos_lore (a imagem segue a regra do mestre).
select as_('f2.dona@exemplo.com');
update nos_lore set midia_id = null
where id = 'f6600000-0000-4000-8000-000000000000';
select como_postgres();
select check_(
  exists (select 1 from nos_lore
    where id = 'f6600000-0000-4000-8000-000000000000'
      and midia_id = 'f6a00000-0000-4000-8000-000000000001'),
  'jogadora não altera a imagem do nó');

-- Limpeza (F6.6).
select como_postgres();
delete from midia_referencias
where origem_tipo = 'no_lore' and origem_id::text like 'f66000%';
delete from nos_lore where id::text like 'f66000%';
delete from midias where id = 'f6a00000-0000-4000-8000-000000000001';
select como_postgres();

-- ---------- LINHA DO TEMPO (F6.7/F6.8) ----------
-- Ano negativo e posição fracionária são válidos; posição sem ano é recusada
-- pelo check do schema; o mestre define a data de documento "sem data".
select como_postgres();
insert into nos_lore (id, tipo, titulo, pai_id, ano_mundo, texto_data, posicao_ano) values
  ('f6700000-0000-4000-8000-000000000000', 'pasta', 'Mundo F6.7', null, null, null, null),
  ('f6700001-0000-4000-8000-000000000001', 'documento', 'Evento A F6.7',
   'f6700000-0000-4000-8000-000000000000', -120, '120 a.C.', 1.5),
  ('f6700002-0000-4000-8000-000000000002', 'documento', 'Evento B F6.7',
   'f6700000-0000-4000-8000-000000000000', 300, '300 d.C.', 1),
  ('f6700003-0000-4000-8000-000000000003', 'documento', 'Sem data F6.7',
   'f6700000-0000-4000-8000-000000000000', null, null, null);
select check_(
  (select count(*) from nos_lore where id::text like 'f67000%') = 4,
  'ano negativo e posição fracionária são aceitos');
select check_(
  t_erro($q$insert into nos_lore (tipo, titulo, pai_id, posicao_ano) values
    ('documento', 'Pos sem ano', 'f6700000-0000-4000-8000-000000000000', 1)$q$),
  'posição fracionária sem ano é recusada');

-- O mestre preenche o ano de um documento "sem data" e ele entra na linha.
update nos_lore set ano_mundo = 300, posicao_ano = 2, texto_data = 'Fim da era'
where id = 'f6700003-0000-4000-8000-000000000003';
select check_(
  exists (select 1 from nos_lore
    where id = 'f6700003-0000-4000-8000-000000000003'
      and ano_mundo = 300 and posicao_ano = 2),
  'mestre preenche ano e posição do documento sem data');

-- Jogadora não edita a linha do tempo.
select as_('f2.dona@exemplo.com');
update nos_lore set posicao_ano = 9 where id = 'f6700002-0000-4000-8000-000000000002';
select como_postgres();
select check_(
  (select posicao_ano from nos_lore where id = 'f6700002-0000-4000-8000-000000000002') = 1,
  'jogadora não move evento na linha do tempo');

-- Limpeza (F6.7).
delete from nos_lore where id::text like 'f67000%';
select como_postgres();

-- ---------- PERMISSÃO DE LORE (F6.9) ----------
-- Consolida o que as seções F6.1–F6.8 cobrem em separado: leitura de
-- liberações só da própria ficha, escrita de links por origem/destino,
-- links de origem oculta invisíveis e escrita de lore/linha do tempo
-- exclusiva do mestre.
select como_postgres();
insert into nos_lore (id, tipo, titulo, pai_id) values
  ('f6900000-0000-4000-8000-000000000000', 'pasta', 'Mundo F6.9', null),
  ('f6900001-0000-4000-8000-000000000001', 'documento', 'Doc F6.9',
   'f6900000-0000-4000-8000-000000000000');
insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
  ('no', 'f6900001-0000-4000-8000-000000000001', 'no',
   'f6900001-0000-4000-8000-000000000001');
insert into itens (id, nome, personagem_id, visivel_ao_jogador) values
  ('F69ITM0001', 'Item proprio F6.9', 'f2000001-0000-4000-8000-000000000001', false),
  ('F69ITM0002', 'Item alheio F6.9', 'f2000007-0000-4000-8000-000000000007', false);
insert into liberacoes_lore (no_id, personagem_id, modo) values
  ('f6900001-0000-4000-8000-000000000001',
   'f2000007-0000-4000-8000-000000000007', 'so_no');

select as_('f2.dona@exemplo.com');
select check_(
  not exists (select 1 from liberacoes_lore
    where personagem_id = 'f2000007-0000-4000-8000-000000000007'),
  'jogadora não lê liberações de lore de ficha alheia');
select check_(
  not exists (select 1 from links
    where origem_id = 'f6900001-0000-4000-8000-000000000001'),
  'jogadora não vê link cuja origem é nó não liberado');
select check_(
  t_erro($q$insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
    ('no', 'f6900001-0000-4000-8000-000000000001', 'item', 'F69ITM0001')$q$),
  'jogadora não escreve link com origem no (só o mestre)');
select check_(
  t_erro($q$insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
    ('anotacao', 'f2000001-0000-4000-8000-000000000001', 'item', 'F69ITM0002')$q$),
  'jogadora não linka item de ficha alheia');
insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
  ('anotacao', 'f2000001-0000-4000-8000-000000000001', 'item', 'F69ITM0001');
select check_(
  exists (select 1 from links
    where origem_tipo = 'anotacao'
      and origem_id = 'f2000001-0000-4000-8000-000000000001'
      and destino_id = 'F69ITM0001'),
  'jogadora linka item da própria ficha pela anotação');
delete from links
where origem_tipo = 'anotacao'
  and origem_id = 'f2000001-0000-4000-8000-000000000001';

-- Escrita em liberações e nós segue exclusiva do mestre.
update liberacoes_lore set modo = 'recursivo'
where no_id = 'f6900001-0000-4000-8000-000000000001';
delete from nos_lore where id = 'f6900001-0000-4000-8000-000000000001';
select como_postgres();
select check_(
  (select modo from liberacoes_lore
    where no_id = 'f6900001-0000-4000-8000-000000000001'
      and personagem_id = 'f2000007-0000-4000-8000-000000000007') = 'so_no',
  'jogadora não edita liberação de lore');
select check_(
  exists (select 1 from nos_lore where id = 'f6900001-0000-4000-8000-000000000001'),
  'jogadora não apaga nó da lore');

-- Limpeza (F6.9).
delete from links where origem_id = 'f6900001-0000-4000-8000-000000000001';
delete from liberacoes_lore where no_id = 'f6900001-0000-4000-8000-000000000001';
delete from nos_lore where id::text like 'f69000%';
delete from itens where id in ('F69ITM0001', 'F69ITM0002');
select como_postgres();

-- ---------- CONHECIMENTOS DO JOGADOR (F7.1) ----------
-- O dono cria/edita/apaga os próprios conhecimentos com imagens embutidas
-- (midia:ID → midia_referencias origem 'conhecimento'); o mestre lê.
-- A visibilidade da imagem segue a linha de conhecimentos: dona e mestre
-- veem, outra jogadora não.
select como_postgres();
insert into midias (id, enviado_por, bucket_id, caminho_storage, largura, altura, bytes, nome, etiquetas, tipo, pixel_art_compartilhada, hash_conteudo) values
  ('f7a00000-0000-4000-8000-000000000001', 'f2.dona@exemplo.com', 'midias',
   'midias/f7-conhecimento.png', 64, 64, 100, 'Imagem Conhecimento', array['teste'], 'ilustracao', false, 'hash-f7-conhecimento')
on conflict (id) do nothing;

select as_('f2.dona@exemplo.com');
insert into conhecimentos (id, personagem_id, titulo, conteudo_md) values
  ('f7100000-0000-4000-8000-000000000001', 'f2000001-0000-4000-8000-000000000001',
   'Diário F7.1', 'Anotações ![mapa](midia:f7a00000-0000-4000-8000-000000000001)')
on conflict (id) do update set titulo = excluded.titulo, conteudo_md = excluded.conteudo_md;

-- Dona registra a referência de mídia do próprio conhecimento.
select sincronizar_referencias_midia('conhecimento',
  'f7100000-0000-4000-8000-000000000001',
  array['f7a00000-0000-4000-8000-000000000001']::uuid[]);
select check_(
  exists (select 1 from midia_referencias
    where origem_tipo = 'conhecimento'
      and origem_id = 'f7100000-0000-4000-8000-000000000001'
      and midia_id = 'f7a00000-0000-4000-8000-000000000001'),
  'dona registra imagem do conhecimento em midia_referencias');
select check_(midia_visivel('f7a00000-0000-4000-8000-000000000001'),
  'dona vê a imagem do próprio conhecimento');

-- Dona edita e apaga o próprio conhecimento.
update conhecimentos set titulo = 'Diário F7.1 (editado)'
where id = 'f7100000-0000-4000-8000-000000000001';
select check_(
  (select titulo from conhecimentos where id = 'f7100000-0000-4000-8000-000000000001')
    = 'Diário F7.1 (editado)',
  'dona edita o próprio conhecimento');

-- Outra jogadora não lê, não escreve e não registra referência alheia.
select as_('f2.outra@exemplo.com');
select check_(
  not exists (select 1 from conhecimentos
    where id = 'f7100000-0000-4000-8000-000000000001'),
  'outra jogadora não lê conhecimento alheio');
select check_(not midia_visivel('f7a00000-0000-4000-8000-000000000001'),
  'outra jogadora não vê a imagem do conhecimento alheio');
-- Escrita alheia falha em silêncio pelo RLS (0 linhas); confere como postgres.
update conhecimentos set titulo = 'invadido'
where id = 'f7100000-0000-4000-8000-000000000001';
delete from conhecimentos
where id = 'f7100000-0000-4000-8000-000000000001';
select como_postgres();
select check_(
  (select titulo from conhecimentos
    where id = 'f7100000-0000-4000-8000-000000000001') <> 'invadido',
  'outra jogadora não edita conhecimento alheio');
select check_(
  exists (select 1 from conhecimentos
    where id = 'f7100000-0000-4000-8000-000000000001'),
  'outra jogadora não apaga conhecimento alheio');
select as_('f2.outra@exemplo.com');
select check_(t_erro($q$select sincronizar_referencias_midia('conhecimento',
  'f7100000-0000-4000-8000-000000000001', '{}'::uuid[])$q$),
  'outra jogadora não registra referência em conhecimento alheio');
select check_(t_erro($q$insert into conhecimentos (personagem_id, titulo)
  values ('f2000001-0000-4000-8000-000000000001', 'invasão')$q$),
  'outra jogadora não cria conhecimento na ficha alheia');

-- O mestre lê o conhecimento e a imagem.
select as_('f2.mestre@exemplo.com');
select check_(
  exists (select 1 from conhecimentos
    where id = 'f7100000-0000-4000-8000-000000000001'),
  'mestre lê conhecimento do jogador');
select check_(midia_visivel('f7a00000-0000-4000-8000-000000000001'),
  'mestre vê a imagem do conhecimento');
select sincronizar_referencias_midia('conhecimento',
  'f7100000-0000-4000-8000-000000000001', '{}'::uuid[]);
select check_(
  not exists (select 1 from midia_referencias
    where origem_tipo = 'conhecimento'
      and origem_id = 'f7100000-0000-4000-8000-000000000001'),
  'sync sem imagens remove a referência do conhecimento');

-- Apagar o conhecimento limpa as referências de mídia (trigger).
select como_postgres();
insert into midia_referencias (midia_id, origem_tipo, origem_id) values
  ('f7a00000-0000-4000-8000-000000000001', 'conhecimento',
   'f7100000-0000-4000-8000-000000000001')
on conflict do nothing;
delete from conhecimentos where id = 'f7100000-0000-4000-8000-000000000001';
select check_(
  not exists (select 1 from midia_referencias
    where origem_tipo = 'conhecimento'
      and origem_id = 'f7100000-0000-4000-8000-000000000001'),
  'apagar conhecimento limpa midia_referencias');
select check_(not midia_visivel('f7a00000-0000-4000-8000-000000000001'),
  'imagem sem referência visível some para o jogador');

-- Limpeza (F7.1).
delete from midias where id = 'f7a00000-0000-4000-8000-000000000001';
select como_postgres();

-- ---------- GUIA DA AVENTURA (F8.1) ----------
-- Um guia por sessão (título + data) com seções de tipo fixo e checklist
-- marcável. Só o mestre lê e escreve; o jogador não vê nada.
select como_postgres();
insert into guias_sessao (id, titulo, data) values
  ('f8100000-0000-4000-8000-000000000001', 'Sessão F8.1', '2026-12-22')
on conflict (id) do nothing;
insert into guia_secoes (id, guia_id, tipo, conteudo_md, ordem) values
  ('f8100000-0000-4000-8000-0000000000a1', 'f8100000-0000-4000-8000-000000000001',
   'sinopse', 'O grupo chega à cidade.', 0),
  ('f8100000-0000-4000-8000-0000000000a7', 'f8100000-0000-4000-8000-000000000001',
   'checklist', '', 6)
on conflict (id) do nothing;
insert into guia_itens (id, secao_id, texto, feito, ordem) values
  ('f8100000-0000-4000-8000-0000000000b1', 'f8100000-0000-4000-8000-0000000000a7',
   'Preparar tokens', false, 0)
on conflict (id) do nothing;

-- Mestre edita guia, seção e checklist.
select as_('f2.mestre@exemplo.com');
update guias_sessao set titulo = 'Sessão F8.1 (editada)'
where id = 'f8100000-0000-4000-8000-000000000001';
update guia_secoes set conteudo_md = 'Sinopse revisada.'
where id = 'f8100000-0000-4000-8000-0000000000a1';
update guia_itens set feito = true
where id = 'f8100000-0000-4000-8000-0000000000b1';
insert into guia_itens (secao_id, texto, ordem) values
  ('f8100000-0000-4000-8000-0000000000a7', 'Conferir dados', 1);
select check_(
  (select titulo from guias_sessao where id = 'f8100000-0000-4000-8000-000000000001')
    = 'Sessão F8.1 (editada)',
  'mestre edita o guia');
select check_(
  (select conteudo_md from guia_secoes where id = 'f8100000-0000-4000-8000-0000000000a1')
    = 'Sinopse revisada.',
  'mestre edita a seção');
select check_(
  (select feito from guia_itens where id = 'f8100000-0000-4000-8000-0000000000b1'),
  'mestre marca item do checklist');

-- Jogadora não lê nem escreve nada do guia.
select as_('f2.dona@exemplo.com');
select check_(
  not exists (select 1 from guias_sessao
    where id = 'f8100000-0000-4000-8000-000000000001'),
  'jogadora não lê guia');
select check_(
  not exists (select 1 from guia_secoes
    where guia_id = 'f8100000-0000-4000-8000-000000000001'),
  'jogadora não lê seções do guia');
select check_(
  not exists (select 1 from guia_itens
    where secao_id = 'f8100000-0000-4000-8000-0000000000a7'),
  'jogadora não lê itens do checklist');
update guias_sessao set titulo = 'invadido'
where id = 'f8100000-0000-4000-8000-000000000001';
select check_(
  t_erro($q$insert into guia_secoes (guia_id, tipo, ordem) values
    ('f8100000-0000-4000-8000-000000000001', 'cenas', 7)$q$),
  'jogadora não cria seção no guia');
select como_postgres();
select check_(
  (select titulo from guias_sessao where id = 'f8100000-0000-4000-8000-000000000001')
    <> 'invadido'
  and (select count(*) from guia_secoes
    where guia_id = 'f8100000-0000-4000-8000-000000000001') = 2,
  'jogadora não escreve no guia nem cria seções');

-- Apagar o guia remove seções e itens em cascata.
select as_('f2.mestre@exemplo.com');
delete from guias_sessao where id = 'f8100000-0000-4000-8000-000000000001';
select check_(
  not exists (select 1 from guia_secoes
    where guia_id = 'f8100000-0000-4000-8000-000000000001')
  and not exists (select 1 from guia_itens
    where secao_id in ('f8100000-0000-4000-8000-0000000000a1',
                       'f8100000-0000-4000-8000-0000000000a7')),
  'apagar guia remove seções e itens do checklist');
select como_postgres();

-- ---------- SISTEMA DE JOGO (F8.3) ----------
-- PDFs (bucket 'sistema', caminho 'sistema/...', até 15 MB) e atalhos com
-- nome/link/texto/ordem. Todos os autenticados leem; só o mestre escreve.
select como_postgres();
insert into pdfs_sistema (id, nome, caminho_storage, bytes, bucket_id) values
  ('f8300000-0000-4000-8000-000000000001', 'Regras F8.3',
   'sistema/f8-teste.pdf', 1024, 'sistema')
on conflict (id) do nothing;
insert into atalhos_sistema (id, nome, link, texto_referencia, ordem) values
  ('f8300000-0000-4000-8000-0000000000a1', 'Tabela de erros',
   'https://exemplo.com', 'Consultar em jogo', 0)
on conflict (id) do nothing;

-- Jogadora lê os dois, mas não escreve.
select as_('f2.dona@exemplo.com');
select check_(
  exists (select 1 from pdfs_sistema where id = 'f8300000-0000-4000-8000-000000000001')
  and exists (select 1 from atalhos_sistema where id = 'f8300000-0000-4000-8000-0000000000a1'),
  'jogadora lê PDFs e atalhos do sistema');
update pdfs_sistema set nome = 'invadido'
where id = 'f8300000-0000-4000-8000-000000000001';
delete from atalhos_sistema where id = 'f8300000-0000-4000-8000-0000000000a1';
select check_(t_erro($q$insert into pdfs_sistema (nome, caminho_storage, bytes)
  values ('invasão', 'sistema/invasao.pdf', 10)$q$),
  'jogadora não insere PDF do sistema');
select check_(t_erro($q$insert into atalhos_sistema (nome) values ('invasão')$q$),
  'jogadora não insere atalho');
select como_postgres();
select check_(
  (select nome from pdfs_sistema where id = 'f8300000-0000-4000-8000-000000000001') <> 'invadido'
  and exists (select 1 from atalhos_sistema where id = 'f8300000-0000-4000-8000-0000000000a1'),
  'jogadora não edita nem apaga PDF/atalho do sistema');

-- Mestre escreve, reordena e apaga.
select as_('f2.mestre@exemplo.com');
insert into atalhos_sistema (nome, ordem) values ('Segundo atalho F8.3', 1);
update atalhos_sistema set ordem = 2 where id = 'f8300000-0000-4000-8000-0000000000a1';
select check_(
  exists (select 1 from atalhos_sistema where nome = 'Segundo atalho F8.3' and ordem = 1)
  and (select ordem from atalhos_sistema where id = 'f8300000-0000-4000-8000-0000000000a1') = 2,
  'mestre cria e reordena atalhos');
delete from atalhos_sistema where nome = 'Segundo atalho F8.3';
delete from pdfs_sistema where id = 'f8300000-0000-4000-8000-000000000001';
delete from atalhos_sistema where id = 'f8300000-0000-4000-8000-0000000000a1';
select check_(
  not exists (select 1 from pdfs_sistema where id = 'f8300000-0000-4000-8000-000000000001')
  and not exists (select 1 from atalhos_sistema where id = 'f8300000-0000-4000-8000-0000000000a1'),
  'mestre apaga PDF e atalho do sistema');
select como_postgres();
