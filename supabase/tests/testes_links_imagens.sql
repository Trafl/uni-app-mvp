-- Testes de permissão de links de imagem (F3.11). Rodar como postgres.
-- Garante que storage.objects só devolve a mídia visível ao usuário —
-- é o mesmo RLS que o createSignedUrl respeita ao gerar o link temporário.
create or replace function as_(p_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('email', p_email)::text, false);
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, false);
  execute 'set role authenticated';
end $$;

create or replace function como_postgres() returns void language plpgsql as $$
begin
  execute 'reset role';
end $$;

create or replace function check_(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS: %', p_msg;
  else raise exception 'FAIL: %', p_msg; end if;
end $$;

-- Fixtures
insert into usuarios_autorizados (email, papel) values
  ('teste.mestre@exemplo.com', 'mestre'),
  ('teste.jogador@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador) values
  ('11111111-1111-4111-8111-111111111111', 'PC',  'PC Teste',    'teste.jogador@exemplo.com', false),
  ('22222222-2222-4222-8222-222222222222', 'NPC', 'NPC Liberado', null, true),
  ('33333333-3333-4333-8333-333333333333', 'NPC', 'NPC Oculto',   null, false)
on conflict (id) do nothing;

insert into textos_personagem (personagem_id, tipo, texto_md, visivel_ao_jogador) values
  ('11111111-1111-4111-8111-111111111111', 'anotacoes', 'x', false),
  ('22222222-2222-4222-8222-222222222222', 'anotacoes', 'x', true),
  ('33333333-3333-4333-8333-333333333333', 'anotacoes', 'x', false)
on conflict (personagem_id, tipo) do nothing;

insert into midias (id, enviado_por, bucket_id, caminho_storage, caminho_miniatura, largura, altura, bytes, nome, etiquetas, tipo, pixel_art_compartilhada, hash_conteudo)
select ('44444444-4444-4444-8444-44444444444' || lpad(n::text, 1, '0'))::uuid,
       'teste.mestre@exemplo.com', 'midias',
       'midias/teste-link-' || n || '.png', null, 10, 10, 100,
       'Teste link ' || n, array['teste'], 'ilustracao', false, 'hash-teste-' || n
from generate_series(1, 3) n
on conflict (id) do nothing;

insert into storage.objects (bucket_id, name)
select 'midias', 'midias/teste-link-' || n || '.png' from generate_series(1, 3) n
on conflict do nothing;

insert into midia_referencias (midia_id, origem_tipo, origem_id) values
  ('44444444-4444-4444-8444-444444444441', 'anotacao', '11111111-1111-4111-8111-111111111111'),
  ('44444444-4444-4444-8444-444444444442', 'anotacao', '22222222-2222-4222-8222-222222222222'),
  ('44444444-4444-4444-8444-444444444443', 'anotacao', '33333333-3333-4333-8333-333333333333')
on conflict do nothing;

-- mestre: vê as 3
select as_('teste.mestre@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from storage.objects where bucket_id = 'midias' and name like 'midias/teste-link-%';
  perform check_(v = 3, 'mestre acessa as 3 imagens de teste');
end $$;

-- jogador: vê PC próprio e NPC liberado; NÃO vê NPC não liberado
select as_('teste.jogador@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from storage.objects where bucket_id = 'midias' and name = 'midias/teste-link-1.png';
  perform check_(v = 1, 'jogador acessa imagem do próprio PC');
  select count(*) into v from storage.objects where bucket_id = 'midias' and name = 'midias/teste-link-2.png';
  perform check_(v = 1, 'jogador acessa imagem de NPC liberado');
  select count(*) into v from storage.objects where bucket_id = 'midias' and name = 'midias/teste-link-3.png';
  perform check_(v = 0, 'jogador NÃO acessa imagem de NPC não liberado');
end $$;

select como_postgres();

-- F3.14: espaco_usado_storage é restrito ao mestre
select as_('teste.mestre@exemplo.com');
do $$
declare v bigint;
begin
  select espaco_usado_storage() into v;
  perform check_(v >= 0, 'mestre consulta o espaço usado do storage');
end $$;

select as_('teste.jogador@exemplo.com');
do $$
begin
  perform espaco_usado_storage();
  raise exception 'FAIL: jogador conseguiu consultar o espaço usado';
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: jogador bloqueado em espaco_usado_storage';
end $$;

select como_postgres();

-- F2.9: notas_mestre só o mestre lê e grava
select as_('teste.mestre@exemplo.com');
do $$
declare v text;
begin
  insert into notas_mestre (personagem_id, texto_md)
  values ('11111111-1111-4111-8111-111111111111', 'nota secreta')
  on conflict (personagem_id) do update set texto_md = 'nota secreta';
  select texto_md into v from notas_mestre where personagem_id = '11111111-1111-4111-8111-111111111111';
  perform check_(v = 'nota secreta', 'mestre grava e lê notas_mestre');
end $$;

select as_('teste.jogador@exemplo.com');
do $$
declare v int;
begin
  select count(*) into v from notas_mestre;
  perform check_(v = 0, 'jogador não lê notas_mestre');
exception when others then
  raise notice 'PASS: jogador bloqueado na leitura de notas_mestre';
end $$;

do $$
begin
  insert into notas_mestre (personagem_id, texto_md)
  values ('11111111-1111-4111-8111-111111111111', 'hack');
  raise exception 'FAIL: jogador conseguiu gravar notas_mestre';
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: jogador bloqueado na escrita de notas_mestre';
end $$;

select como_postgres();

-- F2.11: morte de PC — arquiva, vira somente leitura e abre pendência de itens
insert into personagens (id, tipo, nome, dono_email) values
  ('55555555-5555-4555-8555-555555555555', 'PC', 'PC Sem Itens', 'teste.mestre@exemplo.com')
on conflict (id) do nothing;
insert into itens (id, nome, personagem_id) values
  ('ITEMTEST10', 'Espada teste', '11111111-1111-4111-8111-111111111111')
on conflict (id) do nothing;

select as_('teste.mestre@exemplo.com');

-- reexecutável: reativa os PCs e limpa pendências de execuções anteriores
update personagens set ativo = true
where id in ('11111111-1111-4111-8111-111111111111', '55555555-5555-4555-8555-555555555555');
delete from pendencias_mestre
where personagem_id = '11111111-1111-4111-8111-111111111111';

do $$
declare v_pend uuid;
begin
  v_pend := marcar_morte_pc('11111111-1111-4111-8111-111111111111');
  perform check_(v_pend is not null, 'morte de PC com itens abre pendência');
  perform check_(exists (select 1 from pendencias_mestre where id = v_pend and tipo='itens_pc_arquivado' and resolvido_em is null),
    'pendência de itens registrada e aberta');
  perform check_(not (select ativo from personagens where id='11111111-1111-4111-8111-111111111111'),
    'PC marcado como inativo (arquivado)');
  perform check_(marcar_morte_pc('55555555-5555-4555-8555-555555555555') is null,
    'PC sem itens não gera pendência');
end $$;

select as_('teste.jogador@exemplo.com');
do $$
begin
  perform check_(not pode_editar_ficha('11111111-1111-4111-8111-111111111111'),
    'ficha arquivada vira somente leitura para o dono');
  perform marcar_morte_pc('55555555-5555-4555-8555-555555555555');
  raise exception 'FAIL: jogador marcou morte de PC';
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: jogador bloqueado em marcar_morte_pc';
end $$;

select como_postgres();

-- F2.10: versões — limite de 5, restauração com "Antes de restaurar", NPC só mestre
select as_('teste.mestre@exemplo.com');
do $$
declare v uuid; i int;
begin
  -- now() é o timestamp da transação; insere direto com datas escalonadas
  -- para tornar determinística a escolha da versão mais antiga.
  for i in 1..6 loop
    insert into fichas_versoes (personagem_id, nome, criado_em, conteudo)
    values ('11111111-1111-4111-8111-111111111111', 'v' || i,
            clock_timestamp() - ((7 - i) || ' seconds')::interval, '{}'::jsonb);
  end loop;
  perform check_((select count(*) from fichas_versoes where personagem_id='11111111-1111-4111-8111-111111111111') = 5,
    'sexta versão apaga a mais antiga (limite 5)');
  perform check_(not exists (select 1 from fichas_versoes where personagem_id='11111111-1111-4111-8111-111111111111' and nome='v1'),
    'a versão mais antiga (v1) foi removida');
end $$;

do $$
declare v_versao uuid;
begin
  select id into v_versao from fichas_versoes
   where personagem_id='11111111-1111-4111-8111-111111111111' order by criado_em limit 1;
  perform restaurar_versao(v_versao);
  perform check_(exists (select 1 from fichas_versoes
    where personagem_id='11111111-1111-4111-8111-111111111111' and nome='Antes de restaurar'),
    'restauração cria a versão "Antes de restaurar"');
end $$;

-- jogador não pode salvar versão de NPC (pode_editar_ficha bloqueia)
select as_('teste.jogador@exemplo.com');
do $$
begin
  perform salvar_versao('22222222-2222-4222-8222-222222222222', 'invasao');
  raise exception 'FAIL: jogador salvou versão de NPC';
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: jogador bloqueado em versão de NPC';
end $$;

select como_postgres();
