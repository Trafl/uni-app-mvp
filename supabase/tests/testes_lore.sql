-- Suíte de permissão da lore (F6.9): liberação, linha do tempo, links e a
-- regra de que um link não libera nada (spec 7). Rodar como postgres no
-- Supabase local. Reexecutável: fixtures com ids fixos e limpeza no início
-- e no fim.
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

-- Limpeza das fixtures desta suíte (ids com o prefixo f69).
create or replace function limpar_f69() returns void language plpgsql as $$
begin
  delete from links where origem_id::text like 'f6900%' or destino_id like 'f6900%';
  delete from liberacoes_lore where no_id::text like 'f6900%';
  delete from nos_lore where id::text like 'f6900%';
  delete from midias where id::text like 'f6900%';
  delete from personagens where id::text like 'f6900%';
end $$;

-- Ids das fixtures.
--   P1 "Reino F69" (pasta, raiz)          liberada em modo recursivo ao PC da dona
--     D1 "Capital F69" (doc, ano 100)
--     P2 "Província F69" (pasta)
--       D2 "Vila F69" (doc, ano -50)
--   P3 "Segredos F69" (pasta, raiz)        sem liberação
--     D3 "Evento secreto F69" (doc, ano 100)
--   P4 "Seleção F69" (pasta, raiz)         liberada em modo so_no
--     D4 "Doc não marcado F69" (doc)

-- ---------- cenário ----------
select como_postgres();
select limpar_f69();
insert into usuarios_autorizados (email, papel) values
  ('f69.mestre@exemplo.com', 'mestre'),
  ('f69.dona@exemplo.com', 'jogador'),
  ('f69.outra@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador) values
  ('f6900001-0000-4000-8000-000000000001', 'PC',  'PC da Dona F69',  'f69.dona@exemplo.com',  false),
  ('f6900001-0000-4000-8000-000000000002', 'PC',  'PC da Outra F69', 'f69.outra@exemplo.com', false),
  ('f6900001-0000-4000-8000-000000000003', 'NPC', 'NPC Oculto F69',  null,                    false);

insert into nos_lore (id, tipo, titulo, pai_id, ano_mundo, texto_data, posicao_ano) values
  ('f6900002-0000-4000-8000-0000000000a1', 'pasta',     'Reino F69',            null, null, null, null),
  ('f6900002-0000-4000-8000-0000000000d1', 'documento', 'Capital F69',          'f6900002-0000-4000-8000-0000000000a1', 100, 'Ano 100', 1),
  ('f6900002-0000-4000-8000-0000000000a2', 'pasta',     'Província F69',        'f6900002-0000-4000-8000-0000000000a1', null, null, null),
  ('f6900002-0000-4000-8000-0000000000d2', 'documento', 'Vila F69',             'f6900002-0000-4000-8000-0000000000a2', -50, '50 a.C.', 1),
  ('f6900002-0000-4000-8000-0000000000a3', 'pasta',     'Segredos F69',         null, null, null, null),
  ('f6900002-0000-4000-8000-0000000000d3', 'documento', 'Evento secreto F69',   'f6900002-0000-4000-8000-0000000000a3', 100, 'Ano 100', 2),
  ('f6900002-0000-4000-8000-0000000000a4', 'pasta',     'Seleção F69',          null, null, null, null),
  ('f6900002-0000-4000-8000-0000000000d4', 'documento', 'Doc não marcado F69',  'f6900002-0000-4000-8000-0000000000a4', null, null, null);

insert into liberacoes_lore (no_id, personagem_id, modo) values
  ('f6900002-0000-4000-8000-0000000000a1', 'f6900001-0000-4000-8000-000000000001', 'recursivo'),
  ('f6900002-0000-4000-8000-0000000000a4', 'f6900001-0000-4000-8000-000000000001', 'so_no');

-- Capas: uma no documento liberado, outra no segredo.
insert into midias (id, caminho_storage, hash_conteudo, largura, altura, bytes, nome, etiquetas, tipo) values
  ('f6900003-0000-4000-8000-000000000001', 'midias/f69-capa-liberada.webp', 'f69-hash-1', 100, 100, 1000, 'Capa liberada F69', array['f69'], 'ilustracao'),
  ('f6900003-0000-4000-8000-000000000002', 'midias/f69-capa-secreta.webp',  'f69-hash-2', 100, 100, 1000, 'Capa secreta F69',  array['f69'], 'ilustracao');
update nos_lore set midia_id = 'f6900003-0000-4000-8000-000000000001' where id = 'f6900002-0000-4000-8000-0000000000d1';
update nos_lore set midia_id = 'f6900003-0000-4000-8000-000000000002' where id = 'f6900002-0000-4000-8000-0000000000d3';

-- Links criados pelo mestre: do documento liberado para o segredo e do segredo para o liberado.
insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
  ('no', 'f6900002-0000-4000-8000-0000000000d1', 'no', 'f6900002-0000-4000-8000-0000000000d3'),
  ('no', 'f6900002-0000-4000-8000-0000000000d3', 'no', 'f6900002-0000-4000-8000-0000000000d1'),
  ('no', 'f6900002-0000-4000-8000-0000000000d1', 'personagem', 'f6900001-0000-4000-8000-000000000003');

-- ---------- liberação ----------
select as_('f69.dona@exemplo.com');
select check_(
  (select count(*) from nos_lore where id in (
    'f6900002-0000-4000-8000-0000000000a1', 'f6900002-0000-4000-8000-0000000000d1',
    'f6900002-0000-4000-8000-0000000000a2', 'f6900002-0000-4000-8000-0000000000d2')) = 4,
  'liberação recursiva mostra a pasta, os filhos e os netos');
select check_(
  (select count(*) from nos_lore where id in (
    'f6900002-0000-4000-8000-0000000000a3', 'f6900002-0000-4000-8000-0000000000d3')) = 0,
  'pasta sem liberação e o documento dela ficam ocultos');
select check_(
  exists (select 1 from nos_lore where id = 'f6900002-0000-4000-8000-0000000000a4')
  and not exists (select 1 from nos_lore where id = 'f6900002-0000-4000-8000-0000000000d4'),
  'liberação "só o nó" mostra a pasta e não os filhos');
select check_(
  (select count(*) from liberacoes_lore where no_id::text like 'f6900%') = 2,
  'a dona vê as liberações da própria ficha');

select como_postgres();
insert into nos_lore (id, tipo, titulo, pai_id) values
  ('f6900002-0000-4000-8000-0000000000d5', 'documento', 'Criado depois F69', 'f6900002-0000-4000-8000-0000000000a2');
select as_('f69.dona@exemplo.com');
select check_(
  exists (select 1 from nos_lore where id = 'f6900002-0000-4000-8000-0000000000d5'),
  'documento criado depois numa subpasta entra na liberação recursiva');

select as_('f69.outra@exemplo.com');
select check_(
  (select count(*) from nos_lore where id::text like 'f6900%') = 0,
  'outra jogadora não vê a lore liberada à ficha da dona');
select check_(
  (select count(*) from liberacoes_lore where no_id::text like 'f6900%') = 0,
  'outra jogadora não vê as liberações da dona');

-- ---------- escrita só do mestre ----------
select as_('f69.dona@exemplo.com');
select check_(
  t_erro($q$insert into liberacoes_lore (no_id, personagem_id, modo) values
    ('f6900002-0000-4000-8000-0000000000a3', 'f6900001-0000-4000-8000-000000000001', 'recursivo')$q$),
  'jogadora não cria liberação para a própria ficha');
select check_(
  t_erro($q$insert into nos_lore (tipo, titulo, pai_id) values
    ('documento', 'Intruso F69', 'f6900002-0000-4000-8000-0000000000a1')$q$),
  'jogadora não cria documento numa pasta liberada');
update nos_lore set titulo = 'Alterado F69' where id = 'f6900002-0000-4000-8000-0000000000d1';
update nos_lore set posicao_ano = 99 where id = 'f6900002-0000-4000-8000-0000000000d1';
delete from nos_lore where id = 'f6900002-0000-4000-8000-0000000000d2';
delete from liberacoes_lore where no_id = 'f6900002-0000-4000-8000-0000000000a1';
select como_postgres();
select check_(
  (select titulo = 'Capital F69' and posicao_ano = 1 from nos_lore where id = 'f6900002-0000-4000-8000-0000000000d1'),
  'jogadora não renomeia nem reposiciona documento liberado');
select check_(
  exists (select 1 from nos_lore where id = 'f6900002-0000-4000-8000-0000000000d2')
  and exists (select 1 from liberacoes_lore where no_id = 'f6900002-0000-4000-8000-0000000000a1'),
  'jogadora não apaga documento nem a própria liberação');

select as_('f69.mestre@exemplo.com');
select check_(
  t_erro($q$insert into liberacoes_lore (no_id, personagem_id, modo) values
    ('f6900002-0000-4000-8000-0000000000a3', 'f6900001-0000-4000-8000-000000000003', 'recursivo')$q$),
  'lore não é liberada para NPC');

-- ---------- linha do tempo ----------
select as_('f69.dona@exemplo.com');
select check_(
  (select count(*) from nos_lore where ano_mundo = 100 and id::text like 'f6900%') = 1,
  'no ano 100 a jogadora vê só o evento liberado, não o secreto');
select check_(
  exists (select 1 from nos_lore where ano_mundo = -50 and id = 'f6900002-0000-4000-8000-0000000000d2'),
  'evento com ano negativo liberado aparece na linha do tempo');
select as_('f69.mestre@exemplo.com');
select check_(
  (select count(*) from nos_lore where ano_mundo = 100 and id::text like 'f6900%') = 2,
  'o mestre vê os dois eventos do ano 100');

-- ---------- links: um link não libera nada ----------
select as_('f69.dona@exemplo.com');
select check_(
  exists (select 1 from links where origem_id = 'f6900002-0000-4000-8000-0000000000d1'
    and destino_id = 'f6900002-0000-4000-8000-0000000000d3'),
  'a jogadora lê o link de um documento liberado');
select check_(
  not exists (select 1 from nos_lore where id = 'f6900002-0000-4000-8000-0000000000d3'),
  'o destino secreto continua oculto mesmo com o link');
select check_(
  (select resolver_link('no', 'f6900002-0000-4000-8000-0000000000d3'))
    = jsonb_build_object('status', 'oculto', 'nome', null),
  'resolver_link de destino secreto diz "oculto" sem o título');
select check_(
  (select resolver_link('no', 'f6900002-0000-4000-8000-0000000000d1')) ->> 'nome' = 'Capital F69',
  'resolver_link de destino liberado traz o título');
select check_(
  (select resolver_link('no', 'f6900002-0000-4000-8000-0000000000ff')) ->> 'status' = 'removido',
  'resolver_link de nó inexistente diz "removido"');
select check_(
  (select resolver_link('personagem', 'f6900001-0000-4000-8000-000000000003'))
    = jsonb_build_object('status', 'oculto', 'nome', null),
  'link para NPC não liberado fica oculto, sem o nome');
select check_(
  (select resolver_link('personagem', 'f6900001-0000-4000-8000-000000000002')) ->> 'nome' = 'PC da Outra F69',
  'link para PC mostra o nome');
select check_(
  not exists (select 1 from personagens where id = 'f6900001-0000-4000-8000-000000000003'),
  'o NPC citado continua oculto mesmo com o link');
select check_(
  not exists (select 1 from links where origem_id = 'f6900002-0000-4000-8000-0000000000d3'),
  '"Referenciado por" não mostra o link que parte de um segredo');

select as_('f69.mestre@exemplo.com');
select check_(
  (select resolver_link('no', 'f6900002-0000-4000-8000-0000000000d3')) ->> 'nome' = 'Evento secreto F69',
  'o mestre resolve o destino secreto com o título');
select check_(
  (select count(*) from links where destino_id = 'f6900002-0000-4000-8000-0000000000d1') = 1,
  'o mestre vê o link que parte do segredo');

select as_('f69.dona@exemplo.com');
select check_(
  t_erro($q$insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
    ('no', 'f6900002-0000-4000-8000-0000000000d1', 'no', 'f6900002-0000-4000-8000-0000000000d2')$q$),
  'jogadora não cria link com origem num documento da lore');
select check_(
  t_erro($q$insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values
    ('anotacao', 'f6900001-0000-4000-8000-000000000001', 'no', 'f6900002-0000-4000-8000-0000000000d3')$q$),
  'jogadora não linka um nó da lore na própria anotação');

-- ---------- imagens dos nós ----------
select check_(midia_visivel('f6900003-0000-4000-8000-000000000001'),
  'a capa do documento liberado é visível à jogadora');
select check_(not midia_visivel('f6900003-0000-4000-8000-000000000002'),
  'a capa do documento secreto não vaza');
select as_('f69.outra@exemplo.com');
select check_(not midia_visivel('f6900003-0000-4000-8000-000000000001'),
  'a capa liberada à dona não aparece para a outra jogadora');

-- ---------- revogação ----------
select as_('f69.mestre@exemplo.com');
delete from liberacoes_lore
where no_id = 'f6900002-0000-4000-8000-0000000000a1' and personagem_id = 'f6900001-0000-4000-8000-000000000001';
select as_('f69.dona@exemplo.com');
select check_(
  (select count(*) from nos_lore where id::text like 'f6900002-0000-4000-8000-0000000000_1'
     or id::text like 'f6900002-0000-4000-8000-0000000000_2'
     or id = 'f6900002-0000-4000-8000-0000000000d5') = 0,
  'revogar a pasta tira a pasta e toda a subárvore na hora');
select check_(
  (select resolver_link('no', 'f6900002-0000-4000-8000-0000000000d1')) ->> 'status' = 'oculto',
  'depois da revogação, o link para o documento fica oculto');
select check_(not midia_visivel('f6900003-0000-4000-8000-000000000001'),
  'depois da revogação, a capa deixa de ser visível');

-- ---------- limpeza ----------
select como_postgres();
select limpar_f69();
delete from usuarios_autorizados where email like 'f69.%@exemplo.com';
drop function limpar_f69();
