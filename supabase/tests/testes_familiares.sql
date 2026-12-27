-- Suíte dos familiares (F17.3, spec 5.14): vínculo, leitura da ficha, atalho de
-- Vida, Estamina e PM, afinidade e links.
-- Rodar como postgres no Supabase local. Reexecutável: fixtures com ids fixos
-- e limpeza no início e no fim.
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

-- Devolve a mensagem do erro, ou nulo se não houve erro.
create or replace function msg_erro_(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return null;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return sqlerrm;
end $$;

-- Quantas linhas o comando mudou (a RLS tira as linhas sem dar erro).
create or replace function linhas_(p_sql text) returns integer language plpgsql as $$
declare v integer;
begin
  execute p_sql;
  get diagnostics v = row_count;
  return v;
end $$;

-- Id curto das fixtures: f_(1) = a1730001-...
create or replace function f_(n integer) returns uuid language sql immutable as $$
  select ('a173' || lpad(n::text, 4, '0') || '-0000-4000-8000-000000000000')::uuid
$$;

-- ---------- cenário ----------
-- 1 Trafal (PC da dona)   2 Lyra (PC da outra)   3 Kael (PC do ligado)
-- 4 Brasa e 5 Fagulha (NPCs não liberados)       6 Mirela (NPC não liberada)
-- 7 Olmo (NPC liberado)   8 Antigo (PC morto da outra)
select como_postgres();
delete from itens where id like 'F173ITM%';
delete from personagens where id::text like 'a173%' or nome like '%F173%';
insert into usuarios_autorizados (email, papel) values
  ('f173.mestre@exemplo.com', 'mestre'),
  ('f173.dona@exemplo.com', 'jogador'),
  ('f173.outra@exemplo.com', 'jogador'),
  ('f173.ligado@exemplo.com', 'jogador')
on conflict (email) do nothing;

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador, ativo) values
  (f_(1), 'PC',  'Trafal F173',  'f173.dona@exemplo.com',   false, true),
  (f_(2), 'PC',  'Lyra F173',    'f173.outra@exemplo.com',  false, true),
  (f_(3), 'PC',  'Kael F173',    'f173.ligado@exemplo.com', false, true),
  (f_(4), 'NPC', 'Brasa F173',   null, false, true),
  (f_(5), 'NPC', 'Fagulha F173', null, false, true),
  (f_(6), 'NPC', 'Mirela F173',  null, false, true),
  (f_(7), 'NPC', 'Olmo F173',    null, true,  true),
  (f_(8), 'PC',  'Antigo F173',  'f173.outra@exemplo.com',  false, false);

-- A ficha de Brasa e a de Kael, com tudo oculto ao jogador.
do $$
declare p uuid; v_secao uuid;
begin
  foreach p in array array[f_(4), f_(3)] loop
    update atributos_personagem set valor = 10 where personagem_id = p;
    update ficha_sistema set nivel = 6, hp_atual = 540, estamina_atual = 310, pm_atual = 120 where personagem_id = p;
    insert into bonus_ficha (personagem_id, campo, valor, nota) values (p, 'hp', 5, 'F173');
    insert into caminhos_personagem (personagem_id, caminho)
      select p, substring(pg_get_constraintdef(oid) from '''([^'']+)''')
      from pg_constraint where conrelid = 'caminhos_personagem'::regclass and contype = 'c'
        and pg_get_constraintdef(oid) like '%caminho %' limit 1;
    insert into maestrias_personagem (personagem_id, nome, atributo) values (p, 'Garra F173', 'FOR');
    insert into pericias_personagem (personagem_id, nome) values (p, 'Farejar F173');
    insert into campos_cabecalho (personagem_id, chave, valor) values (p, 'Idade', '3');
    insert into textos_personagem (personagem_id, tipo, texto_md) values (p, 'anotacoes', 'Não gosta de chuva')
      on conflict (personagem_id, tipo) do update set texto_md = excluded.texto_md;
    insert into secoes (personagem_id, nome) values (p, 'Segredos F173') returning id into v_secao;
    insert into entradas (secao_id, titulo) values (v_secao, 'Origem');
    insert into notas_mestre (personagem_id, texto_md) values (p, 'Vai trair')
      on conflict (personagem_id) do update set texto_md = excluded.texto_md;
    insert into fichas_versoes (personagem_id, conteudo) values (p, '{}');
  end loop;
end $$;
insert into itens (id, nome, personagem_id, categoria, ativo) values
  ('F173ITM001', 'Amuleto F173', f_(4), 'equipamento', true),
  ('F173ITM002', 'Lâmina F173',  f_(3), 'equipamento', true);

-- Quantas partes da ficha quem chama consegue ler (12 = todas).
create or replace function partes_lidas_(p uuid) returns integer language sql as $$
  select (exists (select 1 from personagens where id = p))::int
       + (exists (select 1 from atributos_personagem where personagem_id = p))::int
       + (exists (select 1 from ficha_sistema where personagem_id = p))::int
       + (exists (select 1 from bonus_ficha where personagem_id = p))::int
       + (exists (select 1 from caminhos_personagem where personagem_id = p))::int
       + (exists (select 1 from maestrias_personagem where personagem_id = p))::int
       + (exists (select 1 from pericias_personagem where personagem_id = p))::int
       + (exists (select 1 from campos_cabecalho where personagem_id = p))::int
       + (exists (select 1 from textos_personagem where personagem_id = p))::int
       + (exists (select 1 from secoes s join entradas e on e.secao_id = s.id where s.personagem_id = p))::int
       + (exists (select 1 from itens where personagem_id = p))::int
       + (poder_total(p) is not null)::int
$$;

-- ---------- só o mestre liga ----------
select as_('f173.dona@exemplo.com');
select check_(msg_erro_($q$select ligar_familiar(f_(4), f_(1), 5, 'x')$q$) like 'Só o mestre%', 'jogadora não liga');
select check_(msg_erro_($q$select criar_familiar('Novo F173', f_(1), 5)$q$) like 'Só o mestre%', 'jogadora não cria familiar');
select check_(msg_erro_($q$update personagens set vinculado_a_id = f_(2) where id = f_(1)$q$) like 'Só o mestre%',
  'jogadora não liga o próprio PC direto na tabela');
select check_(partes_lidas_(f_(4)) = 0, 'antes do vínculo, a jogadora não lê nada do NPC');
select check_(
  not has_function_privilege('anon', 'vinculos_visiveis()', 'execute')
  and not has_function_privilege('anon', 'ligar_familiar(uuid, uuid, integer, text)', 'execute')
  and not has_function_privilege('anon', 'criar_familiar(text, uuid, integer, text)', 'execute')
  and not has_function_privilege('anon', 'desfazer_vinculo(uuid)', 'execute')
  and not has_function_privilege('anon', 'ajustar_recurso_familiar(uuid, text, integer)', 'execute'),
  'quem não entrou não chama as funções');

-- ---------- ligar ----------
select as_('f173.mestre@exemplo.com');
select check_(msg_erro_($q$select ligar_familiar(f_(4), f_(4), 5)$q$) like '%ele mesmo%', 'ninguém é ligado a si mesmo');
select check_(msg_erro_($q$select ligar_familiar(f_(4), f_(1), 11)$q$) like 'A afinidade%', 'afinidade fora de 1 a 10 é recusada');
select check_(msg_erro_($q$select ligar_familiar(f_(4), f_(8), 5)$q$) like 'Só personagens vivos%', 'não liga a um PC morto');
select check_(msg_erro_($q$select ligar_familiar(f_(8), f_(1), 5)$q$) like 'Só personagens vivos%', 'não liga um PC morto');
select check_(msg_erro_($q$select criar_familiar('  ', f_(1), 5)$q$) like 'Escreva o nome%', 'familiar novo precisa de nome');
select check_(msg_erro_($q$select criar_familiar('Solto F173', f_(8), 5)$q$) is not null
  and not exists (select 1 from personagens where nome = 'Solto F173'), 'vínculo recusado não deixa NPC solto');

select ligar_familiar(f_(4), f_(1), 8, ' Pacto de fogo ');
select ligar_familiar(f_(5), f_(4), 10, 'Filhote');
select check_((select afinidade = 8 and nota_curta = 'Pacto de fogo' from relacoes
               where personagem_id = f_(1) and alvo_id = f_(4)), 'ligar cria a relação com nota e afinidade');
select check_((select count(*) from vinculos_visiveis() where personagem_id in (f_(4), f_(5))) = 2,
  'um familiar pode ter familiares');
select check_(msg_erro_($q$select ligar_familiar(f_(4), f_(5), 5)$q$) like '%círculo%', 'círculo direto é recusado');
select ligar_familiar(f_(7), f_(5), 3);
select check_(msg_erro_($q$select ligar_familiar(f_(4), f_(7), 5)$q$) like '%círculo%', 'círculo por outros é recusado');
select check_(msg_erro_($q$select ligar_familiar(f_(1), f_(7), 5)$q$) like '%círculo%', 'PC também não fecha círculo');
select check_(msg_erro_($q$update personagens set vinculado_a_id = f_(5) where id = f_(4)$q$) like '%círculo%',
  'nem direto na tabela');
select desfazer_vinculo(f_(7));

-- ---------- a jogadora do PC ligado lê tudo ----------
select as_('f173.dona@exemplo.com');
select check_(partes_lidas_(f_(4)) = 12, 'jogadora lê a ficha inteira do familiar não liberado');
select check_(not exists (select 1 from notas_mestre where personagem_id = f_(4)), 'menos as Notas do mestre');
select check_(not exists (select 1 from fichas_versoes where personagem_id = f_(4)), 'e menos as Versões');
select check_(partes_lidas_(f_(5)) = 0, 'o familiar de um familiar ela não lê');
select check_((select count(*) from vinculos_visiveis()) = 1, 'ela conhece só o vínculo do familiar direto');
select check_(resolver_link('personagem', f_(4)::text) ->> 'nome' = 'Brasa F173', 'o link mostra o nome do familiar');
select check_(resolver_link('item', 'F173ITM001') ->> 'status' = 'visivel', 'e o do item dele');
select check_(resolver_link('personagem', f_(5)::text) ->> 'status' = 'oculto', 'o do familiar de um familiar, não');
select check_(exists (select 1 from relacoes where personagem_id = f_(1) and alvo_id = f_(4)),
  'a relação aparece mesmo com o NPC não liberado');

-- ---------- e não altera nada ----------
select check_(linhas_($q$update personagens set nome = 'x' where id = f_(4)$q$) = 0, 'não muda o nome');
select check_(linhas_($q$update atributos_personagem set valor = 99 where personagem_id = f_(4)$q$) = 0, 'nem atributos');
select check_(linhas_($q$update ficha_sistema set nivel = 99 where personagem_id = f_(4)$q$) = 0, 'nem o nível');
select check_(linhas_($q$update ficha_sistema set hp_atual = 1 where personagem_id = f_(4)$q$) = 0, 'nem a Vida direto na tabela');
select check_(linhas_($q$update maestrias_personagem set nome = 'x' where personagem_id = f_(4)$q$) = 0
  and linhas_($q$update pericias_personagem set nome = 'x' where personagem_id = f_(4)$q$) = 0
  and linhas_($q$update bonus_ficha set valor = 1 where personagem_id = f_(4)$q$) = 0
  and linhas_($q$update textos_personagem set texto_md = 'x' where personagem_id = f_(4)$q$) = 0
  and linhas_($q$update secoes set nome = 'x' where personagem_id = f_(4)$q$) = 0
  and linhas_($q$update campos_cabecalho set valor = 'x' where personagem_id = f_(4)$q$) = 0,
  'nem maestrias, perícias, bônus, anotações, seções e cabeçalho');
select check_(linhas_($q$update itens set ativo = false where id = 'F173ITM001'$q$) = 0
  and linhas_($q$delete from itens where id = 'F173ITM001'$q$) = 0
  and msg_erro_($q$select transferir_item('F173ITM001', f_(1))$q$) is not null
  and msg_erro_($q$select reivindicar_item('F173ITM001', f_(1))$q$) is not null
  and msg_erro_($q$select devolver_item('F173ITM001')$q$) is not null, 'nem os itens');
select check_(msg_erro_($q$insert into itens (id, nome, personagem_id) values ('F173ITM009', 'x', f_(4))$q$) is not null,
  'nem cria item nele');
select check_(msg_erro_($q$select desfazer_vinculo(f_(4))$q$) like 'Só o mestre%', 'nem desfaz o vínculo');

-- ---------- atalho ----------
select ajustar_recurso_familiar(f_(4), 'hp', 500);
select ajustar_recurso_familiar(f_(4), 'estamina', -20);
select ajustar_recurso_familiar(f_(4), 'pm', -5);
select check_((select hp_atual = 500 and estamina_atual = -20 and pm_atual = 0 and nivel = 6
               from ficha_sistema where personagem_id = f_(4)),
  'o atalho muda só os três valores; PM para em zero e Estamina pode ficar negativa');
select ajustar_recurso_familiar(f_(4), 'hp', -1);
select check_((select hp_atual = 0 from ficha_sistema where personagem_id = f_(4)), 'Vida para em zero');
select check_(msg_erro_($q$select ajustar_recurso_familiar(f_(4), 'nivel', 9)$q$) = 'Recurso inválido', 'outro campo é recusado');
select check_(msg_erro_($q$select ajustar_recurso_familiar(f_(5), 'hp', 1)$q$) like 'Você não pode%',
  'no familiar de um familiar o atalho recusa');
select check_(msg_erro_($q$select ajustar_recurso_familiar(f_(6), 'hp', 1)$q$) like 'Você não pode%', 'em NPC sem vínculo também');

select as_('f173.outra@exemplo.com');
select check_(partes_lidas_(f_(4)) = 0, 'outra jogadora não lê o familiar não liberado');
select check_(msg_erro_($q$select ajustar_recurso_familiar(f_(4), 'hp', 1)$q$) like 'Você não pode%', 'nem usa o atalho');
select check_((select count(*) from vinculos_visiveis()) = 0, 'nem conhece o vínculo');
select check_(msg_erro_($q$select vinculado_a_id from personagens$q$) like 'permission denied%',
  'a coluna do vínculo não sai pela tabela');
select as_('f173.mestre@exemplo.com');
update personagens set liberado_ao_jogador = true where id = f_(4);
select as_('f173.outra@exemplo.com');
select check_(partes_lidas_(f_(4)) = 1, 'com o NPC liberado, ela vê só o que o mestre liberou');
select as_('f173.mestre@exemplo.com');
update personagens set liberado_ao_jogador = false where id = f_(4);
select ajustar_recurso_familiar(f_(5), 'hp', 7);
select check_((select hp_atual = 7 from ficha_sistema where personagem_id = f_(5)), 'o mestre usa o atalho em familiar de NPC');

-- ---------- afinidade ----------
select as_('f173.dona@exemplo.com');
select check_(msg_erro_($q$update relacoes set afinidade = 10 where personagem_id = f_(1) and alvo_id = f_(4)$q$)
  like 'Só o mestre muda a afinidade%', 'jogadora não muda a afinidade com o familiar');
select check_(linhas_($q$delete from relacoes where personagem_id = f_(1) and alvo_id = f_(4)$q$) = 0, 'nem apaga a relação');
select check_(linhas_($q$update relacoes set nota_curta = 'Amigos' where personagem_id = f_(1) and alvo_id = f_(4)$q$) = 1,
  'mas muda a nota');
insert into relacoes (personagem_id, alvo_id, afinidade) values (f_(1), f_(2), 10);
select check_(linhas_($q$update relacoes set afinidade = 9 where personagem_id = f_(1) and alvo_id = f_(2)$q$) = 1,
  'nas outras relações continua mudando');
select as_('f173.mestre@exemplo.com');
delete from relacoes where personagem_id = f_(1) and alvo_id = f_(4);
select as_('f173.dona@exemplo.com');
select check_(msg_erro_($q$insert into relacoes (personagem_id, alvo_id, afinidade) values (f_(1), f_(4), 10)$q$) is not null,
  'sem a relação, a jogadora não a recria com a afinidade que quiser');
select check_(msg_erro_($q$update relacoes set alvo_id = f_(4) where personagem_id = f_(1) and alvo_id = f_(2)$q$)
  like 'Só o mestre%', 'nem aponta outra relação para o familiar');
select as_('f173.mestre@exemplo.com');
select ligar_familiar(f_(4), f_(1), 2, 'Herança');
select check_((select afinidade = 2 and nota_curta = 'Herança' from relacoes where personagem_id = f_(1) and alvo_id = f_(4)),
  'o mestre muda a afinidade');

-- ---------- passar e desfazer ----------
select ligar_familiar(f_(4), f_(2), 6, 'Nova guarda');
select check_((select count(*) from relacoes where alvo_id = f_(4)) = 2, 'passar mantém a relação anterior');
select check_((select vinculado_a_id = f_(4) from vinculos_visiveis() where personagem_id = f_(5)),
  'e não mexe em quem está ligado ao familiar');
select as_('f173.dona@exemplo.com');
select check_(partes_lidas_(f_(4)) = 0, 'quem perdeu o vínculo deixa de ler');
select as_('f173.outra@exemplo.com');
select check_(partes_lidas_(f_(4)) = 12, 'quem recebeu passa a ler');
select as_('f173.mestre@exemplo.com');
update personagens set liberado_ao_jogador = true where id = f_(4);
select desfazer_vinculo(f_(4));
select check_(msg_erro_($q$select desfazer_vinculo(f_(4))$q$) like '%não está ligado%', 'desfazer sem vínculo avisa');
select as_('f173.outra@exemplo.com');
select check_(linhas_($q$update relacoes set afinidade = 7 where personagem_id = f_(2) and alvo_id = f_(4)$q$) = 1,
  'sem o vínculo, a jogadora volta a mudar a afinidade');

-- ---------- PC ligado ----------
select as_('f173.mestre@exemplo.com');
select ligar_familiar(f_(3), f_(1), 3, 'Controle forçado');
select as_('f173.dona@exemplo.com');
select check_(partes_lidas_(f_(3)) = 12, 'a jogadora lê a ficha inteira do PC ligado');
select ajustar_recurso_familiar(f_(3), 'hp', 100);
select check_((select hp_atual = 100 from ficha_sistema where personagem_id = f_(3)), 'e usa o atalho nele');
select check_(linhas_($q$update ficha_sistema set nivel = 99 where personagem_id = f_(3)$q$) = 0
  and linhas_($q$update textos_personagem set texto_md = 'x' where personagem_id = f_(3)$q$) = 0
  and linhas_($q$update personagens set nome = 'x' where id = f_(3)$q$) = 0, 'e não altera mais nada');
select as_('f173.ligado@exemplo.com');
select check_(linhas_($q$update ficha_sistema set nivel = 7 where personagem_id = f_(3)$q$) = 1
  and linhas_($q$update personagens set nome = 'Kael II F173' where id = f_(3)$q$) = 1, 'o jogador do PC ligado continua editando');
select check_(msg_erro_($q$update personagens set vinculado_a_id = null where id = f_(3)$q$) like 'Só o mestre%',
  'mas não se solta sozinho');
select check_((select vinculado_a_id = f_(1) from vinculos_visiveis() where personagem_id = f_(3)), 'e sabe a quem está ligado');
select check_(not exists (select 1 from relacoes where personagem_id = f_(1)), 'sem ver a afinidade e a nota');
select check_(partes_lidas_(f_(1)) = 1, 'nem a ficha do outro');
select as_('f173.mestre@exemplo.com');
select ligar_familiar(f_(3), f_(6), 3);
select as_('f173.ligado@exemplo.com');
select check_((select count(*) from vinculos_visiveis()) = 0, 'ligado a um NPC não liberado, ele não fica sabendo');

-- ---------- morte ----------
select as_('f173.mestre@exemplo.com');
select ligar_familiar(f_(3), f_(1), 3);
select marcar_morte_pc_com_itens(f_(3), 'deixar');
select as_('f173.dona@exemplo.com');
select check_(msg_erro_($q$select ajustar_recurso_familiar(f_(3), 'hp', 1)$q$) like 'Você não pode%',
  'PC ligado morto: o atalho recusa para a jogadora');
select as_('f173.mestre@exemplo.com');
select ajustar_recurso_familiar(f_(3), 'hp', 1);
select desfazer_vinculo(f_(3));
select ligar_familiar(f_(4), f_(1), 8);
update personagens set liberado_ao_jogador = false where id = f_(4);
select marcar_morte_pc_com_itens(f_(1));
select as_('f173.dona@exemplo.com');
select check_(partes_lidas_(f_(4)) = 12, 'com o PC morto, a jogadora continua lendo o familiar');
select check_(msg_erro_($q$select ajustar_recurso_familiar(f_(4), 'hp', 1)$q$) like 'Você não pode%', 'e o atalho recusa');

-- ---------- apagar ----------
select as_('f173.mestre@exemplo.com');
select apagar_pc(f_(1));
select check_(exists (select 1 from personagens where id = f_(4))
  and not exists (select 1 from vinculos_visiveis() where personagem_id = f_(4)),
  'apagar o PC devolve o familiar aos NPCs');
delete from itens where id = 'F173ITM001';
delete from personagens where id = f_(4);
select check_(exists (select 1 from personagens where id = f_(5))
  and not exists (select 1 from vinculos_visiveis() where personagem_id = f_(5)),
  'apagar um familiar solta quem estava ligado a ele');
select criar_familiar('Novo F173', f_(2), 5, null);
select check_((select tipo = 'NPC' and not liberado_ao_jogador from personagens where nome = 'Novo F173')
  and exists (select 1 from vinculos_visiveis() v join personagens p on p.id = v.personagem_id
              where p.nome = 'Novo F173' and v.vinculado_a_id = f_(2)), 'criar familiar cria o NPC já ligado');

-- ---------- limpeza ----------
select como_postgres();
delete from itens where id like 'F173ITM%';
delete from personagens where id::text like 'a173%' or nome like '%F173%';
delete from usuarios_autorizados where email like 'f173.%@exemplo.com';
drop function partes_lidas_(uuid);
drop function f_(integer);
drop function linhas_(text);
drop function msg_erro_(text);
