-- Suíte das facções (F20.1). Rodar como postgres no Supabase local.
-- Reexecutável: tudo numa transação desfeita no fim. Casos: o jogador só descobre a facção, a
-- contagem e o ícone pelo que já pode ver; ligação secreta e pasta; só o mestre escreve.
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
create or replace function f_(n int) returns uuid language sql immutable as $$
  select ('f2010000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
-- O que quem está logado descobre: "facção:ligações" e os ícones que lê.
create or replace function ve_() returns text language sql stable as $$
  select concat_ws(' / ',
    (select coalesce(string_agg(f.nome || ':' || (select count(*) from faccao_ligacoes l where l.faccao_id = f.id), ' ' order by f.nome), '-')
     from faccoes f where f.nome like 'F20%'),
    (select coalesce(string_agg(right(m.nome, 1), '' order by m.nome), '-') from midias m where m.nome like 'F201 %'))
$$;
-- Verdadeiro se o comando falha ou não muda nenhuma linha.
create or replace function recusa_(p_sql text) returns boolean language plpgsql as $$
declare v_linhas integer;
begin
  execute p_sql;
  get diagnostics v_linhas = row_count;
  return v_linhas = 0;
exception when others then return true;
end $$;

begin;

insert into usuarios_autorizados (email, papel) values
  ('f201.mestre@exemplo.com', 'mestre'), ('f201.jogador@exemplo.com', 'jogador'), ('f201.outra@exemplo.com', 'jogador');
insert into personagens (id, tipo, nome, dono_email, ativo) values
  (f_(1), 'PC', 'Lia', 'f201.jogador@exemplo.com', true),
  (f_(2), 'PC', 'Bia', 'f201.outra@exemplo.com', true),
  (f_(3), 'PC', 'Finada', 'f201.jogador@exemplo.com', false);
insert into personagens (id, tipo, nome, liberado_ao_jogador, vinculado_a_id) values
  (f_(4), 'NPC', 'Aster', false, null),
  (f_(5), 'NPC', 'Chama', false, f_(1));
insert into midias (id, enviado_por, bucket_id, caminho_storage, largura, altura, bytes, nome, etiquetas, tipo, hash_conteudo)
select f_(n), 'f201.mestre@exemplo.com', 'midias', 'midias/f201-' || n || '.png', 10, 10, 100,
       'F201 ' || n, array['teste'], 'ilustracao', 'f201-' || n
from generate_series(1, 2) n;

-- Tudo como o mestre faz no app.
select as_('f201.mestre@exemplo.com');
insert into nos_lore (id, pai_id, tipo, titulo) values (f_(10), null, 'pasta', 'Reinos');
insert into nos_lore (id, pai_id, tipo, titulo) values
  (f_(11), f_(10), 'documento', 'Pacto'), (f_(12), f_(10), 'documento', 'Traição');
insert into faccoes (id, nome, cor, midia_id) values
  (f_(20), 'F20 Conselho', '#f2c14e', f_(1)), (f_(21), 'F20 Mão', '#101010', f_(2));
insert into faccao_ligacoes (faccao_id, no_id) values (f_(20), f_(11)), (f_(20), f_(12));
insert into faccao_ligacoes (faccao_id, personagem_id) values (f_(20), f_(4)), (f_(21), f_(4));
select check_(ve_() = 'F20 Conselho:3 F20 Mão:1 / 12', 'o mestre vê tudo');
select check_(recusa_($q$insert into faccao_ligacoes (faccao_id, no_id) values (f_(20), f_(10))$q$), 'pasta não entra');
select check_(recusa_($q$insert into faccao_ligacoes (faccao_id, no_id) values (f_(20), f_(11))$q$), 'a mesma ligação não repete');
select check_(recusa_($q$insert into faccao_ligacoes (faccao_id) values (f_(20))$q$), 'ligação sem alvo é recusada');
select check_(recusa_($q$insert into faccoes (nome, cor) values ('  ', '#ffffff')$q$)
  and recusa_($q$insert into faccoes (nome, cor) values ('F20 x', 'azul')$q$), 'nome vazio e cor torta são recusados');
select check_((select usos->0->>'origem' = 'faccao' and usos->0->>'nome' = 'F20 Conselho'
  from usos_das_imagens() where midia_id = f_(1)), 'a Biblioteca mostra o uso como ícone');

select as_('f201.jogador@exemplo.com');
select check_(ve_() = '- / -', 'nada liberado: nenhuma facção, contagem nem ícone');
select check_(not exists (select 1 from midia_referencias where midia_id in (f_(1), f_(2))),
  'o ícone de uma facção escondida não deixa rastro nas referências');

-- Documento liberado para outra ficha, ou para a do PC morto, não conta.
select as_('f201.mestre@exemplo.com');
insert into liberacoes_lore (no_id, personagem_id, modo) values (f_(11), f_(2), 'so_no'), (f_(11), f_(3), 'so_no');
select as_('f201.jogador@exemplo.com');
select check_(ve_() = '- / -', 'liberado só ao PC arquivado: nada');
select as_('f201.outra@exemplo.com');
select check_(ve_() = 'F20 Conselho:1 / 1', 'liberado à outra jogadora: ela vê a facção, uma ligação e o ícone');

select as_('f201.mestre@exemplo.com');
insert into liberacoes_lore (no_id, personagem_id, modo) values (f_(10), f_(1), 'recursivo');
select as_('f201.jogador@exemplo.com');
select check_(ve_() = 'F20 Conselho:2 / 1', 'pasta liberada: os dois documentos, sem o NPC escondido');

select as_('f201.mestre@exemplo.com');
update faccao_ligacoes set secreta = true where faccao_id = f_(20) and no_id = f_(12);
select as_('f201.jogador@exemplo.com');
select check_(ve_() = 'F20 Conselho:1 / 1', 'a ligação secreta some da contagem');
select check_((select count(*) = 1 from nos_lore where id = f_(12)), 'e o documento continua visível');

select as_('f201.mestre@exemplo.com');
update personagens set liberado_ao_jogador = true where id = f_(4);
select as_('f201.jogador@exemplo.com');
select check_(ve_() = 'F20 Conselho:2 F20 Mão:1 / 12', 'NPC liberado aparece nas duas facções');

-- Só o NPC sustenta a Mão: em segredo, a facção inteira some.
select as_('f201.mestre@exemplo.com');
update faccao_ligacoes set secreta = true where faccao_id = f_(21);
insert into faccao_ligacoes (faccao_id, personagem_id) values (f_(21), f_(5));
select as_('f201.jogador@exemplo.com');
select check_(ve_() = 'F20 Conselho:2 / 1', 'ligação secreta e familiar não liberado escondem a facção');

select as_('f201.mestre@exemplo.com');
insert into faccao_ligacoes (faccao_id, personagem_id, secreta) values (f_(21), f_(1), true);
select as_('f201.jogador@exemplo.com');
select check_(ve_() = 'F20 Conselho:2 / 1', 'nem o dono do PC descobre a ligação secreta');
select as_('f201.mestre@exemplo.com');
update faccao_ligacoes set secreta = false where personagem_id = f_(1);
select as_('f201.outra@exemplo.com');
select check_(ve_() = 'F20 Conselho:2 F20 Mão:1 / 12', 'PC sem segredo mostra a facção a todos');

-- O jogador não escreve, nem no que vê.
select check_(recusa_($q$insert into faccoes (nome, cor) values ('F20 minha', '#ffffff')$q$)
  and recusa_($q$update faccoes set nome = 'F20 x'$q$) and recusa_($q$delete from faccoes$q$)
  and recusa_($q$insert into faccao_ligacoes (faccao_id, personagem_id) values (f_(20), f_(2))$q$)
  and recusa_($q$update faccao_ligacoes set secreta = false$q$) and recusa_($q$delete from faccao_ligacoes$q$),
  'jogador não cria, muda nem apaga');

select as_('f201.estranho@exemplo.com');
select check_(ve_() = '- / -', 'conta sem cadastro não vê nada, nem com PC ligado');
select como_postgres();
set local role anon;
select check_(recusa_('select 1 from faccoes') and recusa_('select 1 from faccao_ligacoes'), 'sem login, sem acesso');
reset role;

select as_('f201.mestre@exemplo.com');
select check_(apagar_midia(f_(1)) is not null, 'a imagem usada como ícone pode ser apagada');
select check_((select midia_id is null from faccoes where id = f_(20)), 'e a facção fica, sem ícone');
delete from faccoes where id = f_(20);
select check_((select count(*) = 2 from nos_lore where id in (f_(11), f_(12)))
  and exists (select 1 from personagens where id = f_(4))
  and not exists (select 1 from faccao_ligacoes where faccao_id = f_(20)), 'apagar a facção não apaga o que estava nela');
delete from personagens where id = f_(4);
select check_(not exists (select 1 from faccao_ligacoes where personagem_id = f_(4)), 'apagar o NPC tira as ligações dele');
select como_postgres();
rollback;
-- As funções só desta suíte não ficam no banco.
drop function ve_(), recusa_(text), f_(int);
