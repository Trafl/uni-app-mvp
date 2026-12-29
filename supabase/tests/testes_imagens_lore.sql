-- Suíte das imagens dentro do texto da lore. Rodar como postgres no Supabase local.
-- Reexecutável: tudo numa transação desfeita no fim. Casos: o jogador lê a imagem do texto
-- só enquanto o documento está liberado e a cita; a capa e o texto não se atrapalham;
-- imagem de documento não liberado nunca aparece.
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
-- Ids previsíveis: l_(1) é a imagem ou a linha 1 do teste.
create or replace function l_(n int) returns uuid language sql immutable as $$
  select ('f1920000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
-- As imagens do teste, por número, que quem está logado lê (tabela e arquivo).
create or replace function lidas_() returns text language sql stable as $$
  select concat_ws(' / ',
    (select coalesce(string_agg(right(m.nome, 1), '' order by m.nome), '-') from midias m where m.nome like 'F192 %'),
    (select coalesce(string_agg(substr(o.name, 13, 1), '' order by o.name), '-')
     from storage.objects o where o.name like 'midias/f192-%'))
$$;
create or replace function img_(n int) returns text language sql immutable as $$
  select format('![x](midia:%s)', l_(n))
$$;

begin;

insert into usuarios_autorizados (email, papel) values
  ('f192.mestre@exemplo.com', 'mestre'), ('f192.jogador@exemplo.com', 'jogador'), ('f192.outra@exemplo.com', 'jogador');
insert into personagens (id, tipo, nome, dono_email) values
  (l_(1), 'PC', 'Lia', 'f192.jogador@exemplo.com'), (l_(2), 'PC', 'Bia', 'f192.outra@exemplo.com');
insert into midias (id, enviado_por, bucket_id, caminho_storage, largura, altura, bytes, nome, etiquetas, tipo, hash_conteudo)
select l_(n), 'f192.mestre@exemplo.com', 'midias', 'midias/f192-' || n || '.png', 10, 10, 100,
       'F192 ' || n, array['teste'], 'ilustracao', 'f192-' || n
from generate_series(1, 4) n;
insert into storage.objects (bucket_id, name)
select 'midias', 'midias/f192-' || n || '.png' from generate_series(1, 4) n;

-- Tudo como o mestre faz no app. Documento 11: capa 1, texto 2. Documento 12, secreto: texto 3.
select as_('f192.mestre@exemplo.com');
insert into nos_lore (id, tipo, titulo) values (l_(10), 'pasta', 'Reinos');
insert into nos_lore (id, pai_id, tipo, titulo, midia_id, conteudo_md) values
  (l_(11), l_(10), 'documento', 'Solares', l_(1), 'a ' || img_(2) || ' b ' || upper(img_(2)) ||
    ' midia:f1920000-0000-4000-8000-999999999999 midia:torto'),
  (l_(12), l_(10), 'documento', 'Segredo', null, img_(3));

select as_('f192.jogador@exemplo.com');
select check_(lidas_() = '- / -', 'sem liberação, nenhuma imagem');

select as_('f192.mestre@exemplo.com');
insert into liberacoes_lore (no_id, personagem_id, modo) values (l_(11), l_(1), 'so_no');
select as_('f192.jogador@exemplo.com');
select check_(lidas_() = '12 / 12', 'liberado: lê a capa e a imagem do texto, e não a do documento secreto');
select as_('f192.outra@exemplo.com');
select check_(lidas_() = '- / -', 'outra jogadora não lê nenhuma');

select as_('f192.mestre@exemplo.com');
update nos_lore set conteudo_md = img_(4) where id = l_(11);
select as_('f192.jogador@exemplo.com');
select check_(lidas_() = '14 / 14', 'trocar a imagem do texto troca o que ele lê, e a capa fica');

select as_('f192.mestre@exemplo.com');
update nos_lore set midia_id = l_(2) where id = l_(11);
select as_('f192.jogador@exemplo.com');
select check_(lidas_() = '24 / 24', 'trocar a capa não derruba a imagem do texto');

select as_('f192.mestre@exemplo.com');
update nos_lore set midia_id = null, conteudo_md = img_(2) where id = l_(11);
select as_('f192.jogador@exemplo.com');
select check_(lidas_() = '2 / 2', 'a mesma imagem sai da capa e fica no texto');

select as_('f192.mestre@exemplo.com');
update nos_lore set titulo = 'Solares II' where id = l_(11);
delete from liberacoes_lore where no_id = l_(11);
select as_('f192.jogador@exemplo.com');
select check_(lidas_() = '- / -', 'revogar a liberação esconde a imagem do texto');

select as_('f192.mestre@exemplo.com');
insert into liberacoes_lore (no_id, personagem_id, modo) values (l_(10), l_(1), 'recursivo');
select as_('f192.jogador@exemplo.com');
select check_(lidas_() = '23 / 23', 'liberar a pasta inteira libera as imagens dos textos');

select as_('f192.mestre@exemplo.com');
select check_(apagar_midia(l_(2)) is not null, 'imagem citada no texto pode ser apagada');
update nos_lore set conteudo_md = conteudo_md || ' fim' where id = l_(11);
select check_((select conteudo_md like '% fim' from nos_lore where id = l_(11)), 'e o documento que a cita continua salvando');
delete from nos_lore where id = l_(12);
select check_(not exists (select 1 from midia_referencias where origem_id = l_(12)::text), 'apagar o documento tira as referências');
select como_postgres();
rollback;
-- As funções só desta suíte não ficam no banco.
drop function lidas_(), img_(int), l_(int);
