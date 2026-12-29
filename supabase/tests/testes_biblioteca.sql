-- Suíte da aba Biblioteca (F19.1 e F19.2). Rodar como postgres no Supabase local. Reexecutável:
-- tudo numa transação desfeita no fim. Casos: quem está cadastrado lê o espaço dos dois
-- bancos; o jogador só vê as imagens liberadas para ele; só o mestre lê onde cada imagem é usada; o uso sai das colunas de imagem e dos textos, uma vez por
-- lugar; apagar uma imagem em uso tira a imagem dos lugares sem apagar os lugares.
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
  if p_cond is true then raise notice 'PASS: %', p_msg;
  else raise exception 'FAIL: %', p_msg; end if;
end $$;
create or replace function recusa_(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    raise notice 'PASS: % (%)', p_msg, sqlerrm;
    return;
  end;
  raise exception 'FAIL: %', p_msg;
end $$;
-- Ids previsíveis: b_(1) é a imagem ou a linha 1 do teste.
create or replace function b_(n int) returns uuid language sql immutable as $$
  select ('f1910000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
-- "origem:nome:dono" de cada lugar que usa a imagem.
create or replace function usos_(p uuid) returns text language sql stable as $$
  select string_agg(concat_ws(':', u->>'origem', u->>'nome', u->>'dono'), ' | ')
  from usos_das_imagens() x, jsonb_array_elements(x.usos) u where x.midia_id = p
$$;

begin;

insert into usuarios_autorizados (email, papel) values
  ('f191.mestre@exemplo.com', 'mestre'), ('f191.jogador@exemplo.com', 'jogador');
insert into personagens (id, tipo, nome, dono_email) values
  (b_(1), 'PC', 'Lia', 'f191.jogador@exemplo.com');
insert into midias (id, enviado_por, bucket_id, caminho_storage, largura, altura, bytes, nome, etiquetas, tipo, hash_conteudo)
select b_(n), 'f191.mestre@exemplo.com', 'midias', 'midias/f191-' || n || '.png', 10, 10, 100,
       'F191 ' || n, array['teste'], 'ilustracao', 'f191-' || n
from generate_series(1, 4) n;

-- Imagem 1: nas colunas. Imagem 2: só dentro de textos. Imagem 3: na capa e no texto do
-- mesmo documento. Imagem 4: sem uso.
insert into imagens_personagem (personagem_id, papel, midia_id) values
  (b_(1), 'icone', b_(1)), (b_(1), 'retrato', b_(1));
insert into itens (id, nome, midia_id) values ('F191ITEM01', 'Lança', b_(1));
insert into nos_lore (id, tipo, titulo, midia_id, conteudo_md) values
  (b_(10), 'pasta', 'Reinos', b_(1), ''),
  (b_(12), 'pasta', 'Mapas', b_(3), format('![m](midia:%s)', b_(3)));
insert into nos_lore (id, pai_id, tipo, titulo, conteudo_md) values
  (b_(11), b_(10), 'documento', 'Solares', format('a ![x](midia:%s) b ![x](midia:%s)', b_(2), upper(b_(2)::text)));
insert into guias_sessao (id, titulo) values (b_(20), 'Sessão 1');
insert into guia_secoes (guia_id, tipo, conteudo_md, ordem)
values (b_(20), 'sinopse', format('![x](midia:%s)', b_(2)), 0);
insert into conhecimentos (personagem_id, titulo, conteudo_md) values
  (b_(1), 'Runas', format('![x](midia:%s)', b_(2)));
insert into textos_personagem (personagem_id, tipo, texto_md) values
  (b_(1), 'anotacoes', format('![x](midia:%s)', b_(2)))
on conflict (personagem_id, tipo) do update set texto_md = excluded.texto_md;
-- Um id que não é de imagem nenhuma não atrapalha.
insert into notas_mestre (personagem_id, texto_md) values
  (b_(1), 'midia:f1910000-0000-4000-8000-999999999999 e midia:torto')
on conflict (personagem_id) do update set texto_md = excluded.texto_md;

insert into storage.objects (bucket_id, name, metadata) values
  ('midias', 'midias/f191-1.png', '{"size": 100}'),
  ('midias', 'midias/f191-1-mini.png', '{"size": 23}'),
  ('sistema', 'sistema/f191.pdf', '{"size": 1000}'),
  ('midias', 'midias/f191-sem-tamanho.png', null);

-- Para o jogador: 5 é pixel art compartilhada, 6 foi ele que enviou e 7 está na ficha dele.
insert into midias (id, enviado_por, bucket_id, caminho_storage, largura, altura, bytes, nome, etiquetas, tipo, hash_conteudo, pixel_art_compartilhada)
select b_(n), case n when 6 then 'f191.jogador@exemplo.com' else 'f191.mestre@exemplo.com' end, 'midias',
       'midias/f191-' || n || '.png', 10, 10, 100, 'F191 ' || n, array['teste'],
       case n when 5 then 'pixel_art' else 'ilustracao' end, 'f191-' || n, n = 5
from generate_series(5, 7) n;

-- ---------- o mestre ----------

select as_('f191.mestre@exemplo.com');
select check_(espaco_usado_banco() between 1000000 and pg_database_size(current_database()) + 100000000,
  'mestre lê o tamanho do banco de dados');
select como_postgres();
select check_(
  (select sum((metadata->>'size')::bigint) from storage.objects) >= 1123, 'fixtures do Storage no lugar');
select set_config('f191.total', (select sum((metadata->>'size')::bigint) from storage.objects)::text, false);
select as_('f191.mestre@exemplo.com');
select check_(espaco_usado_storage() = current_setting('f191.total')::bigint,
  'o banco de imagens soma imagens, miniaturas e PDFs');

select check_(usos_(b_(1)) = 'icone:Lia | item:Lança | lore:Reinos | retrato:Lia', 'uso nas fichas, itens e lore');
select check_(usos_(b_(2)) = 'anotacoes:Lia | conhecimento:Runas:Lia | guia:Sessão 1 | lore:Solares',
  'uso dentro dos textos, com o id em maiúsculas ou não, uma vez por lugar');
select check_(usos_(b_(3)) = 'lore:Mapas', 'na capa e no texto do mesmo documento conta uma vez');
select check_(usos_(b_(4)) is null, 'sem uso não aparece');

select check_(apagar_midia(b_(1)) = 'midias/f191-1.png', 'apaga uma imagem em uso e devolve o caminho');
select check_((select midia_id is null from itens where id = 'F191ITEM01'), 'o item fica, sem imagem');
select check_((select midia_id is null from nos_lore where id = b_(10)), 'a pasta da lore fica, sem imagem');
select check_(not exists (select 1 from imagens_personagem where personagem_id = b_(1))
  and exists (select 1 from personagens where id = b_(1)), 'a ficha fica, sem imagem');
select check_(not exists (select 1 from midia_referencias where midia_id = b_(1)), 'as referências somem');
select check_((select midia_id = b_(3) from nos_lore where id = b_(12)), 'as outras imagens não mudam');
select recusa_(format('select apagar_midia(%L)', b_(1)), 'apagar de novo avisa que não existe');

-- ---------- o jogador ----------

select como_postgres();
insert into imagens_personagem (personagem_id, papel, midia_id) values (b_(1), 'icone', b_(7));

select as_('f191.jogador@exemplo.com');
select check_(espaco_usado_storage() = current_setting('f191.total')::bigint, 'jogador lê o banco de imagens');
select check_(espaco_usado_banco() > 1000000, 'jogador lê o banco de dados');
select check_(
  (select string_agg(nome, ',' order by nome) from midias where nome like 'F191 %') = 'F191 5,F191 6,F191 7',
  'jogador vê a pixel art compartilhada, a que enviou e a da própria ficha, e não a da lore oculta nem a sem uso');
select recusa_('select * from usos_das_imagens()', 'jogador não lê onde as imagens são usadas');
select recusa_(format('select apagar_midia(%L)', b_(2)), 'jogador não apaga imagem');
-- Quem tem login mas não está cadastrado não lê nada.
select as_('f191.estranho@exemplo.com');
select recusa_('select espaco_usado_storage()', 'sem cadastro, não lê o banco de imagens');
select recusa_('select espaco_usado_banco()', 'sem cadastro, não lê o banco de dados');
select como_postgres();
set role anon;
select recusa_('select espaco_usado_banco()', 'sem login, nada');
select recusa_('select * from usos_das_imagens()', 'sem login, nada');
reset role;
rollback;
-- As funções só desta suíte não ficam no banco.
drop function usos_(uuid), b_(int);
