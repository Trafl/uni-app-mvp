-- Testes de permissão do schema v1.26 (acompanha spec v1.38). Rodar como postgres (superusuário), depois do schema.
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

-- Verdadeiro se o SQL dado dá erro (executado com o papel atual).
create or replace function t_erro(p_sql text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return true;
end $$;

create or replace function check_(p_nome text, p_ok boolean) returns void language plpgsql as $$
begin
  if p_ok is true then raise notice 'PASS: %', p_nome;
  else raise notice 'FAIL: %', p_nome; end if;
end $$;

-- ---------- cenário ----------
insert into usuarios_autorizados (email, papel) values
  ('mestre@x.com', 'mestre'), ('jog1@x.com', 'jogador'), ('jog2@x.com', 'jogador'),
  ('f21@x.com', 'jogador'), ('cor@x.com', 'jogador');

insert into personagens (id, tipo, nome, dono_email, liberado_ao_jogador) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'PC',  'Trafal', 'jog1@x.com', false),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'PC',  'Luca',   'jog2@x.com', false),
  ('cccccccc-0000-0000-0000-000000000003', 'NPC', 'Goblin', null, false),
  ('cccccccc-0000-0000-0000-000000000005', 'NPC', 'Rainha', null, true);

insert into personagens (id, tipo, nome, dono_email, ativo) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'PC', 'PC F2.1', 'f21@x.com', true),
  ('eeeeeeee-0000-0000-0000-000000000002', 'NPC', 'NPC F2.1', null, true),
  ('f2400001-0000-0000-0000-000000000001', 'PC', 'Referência de cor', 'cor@x.com', true),
  ('f2400002-0000-0000-0000-000000000002', 'PC', 'Alvo de cor', 'cor@x.com', false);

update personagens set nivel_ameaca_liberado = true
where id = 'cccccccc-0000-0000-0000-000000000003';

insert into campos_cabecalho (id, personagem_id, chave, valor, ordem, visivel_ao_jogador) values
  ('f1110001-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000001', 'Raça', 'Humana', 1, false),
  ('f1110002-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002', 'Classe', 'Mago', 1, false),
  ('f1110003-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000003', 'Segredo', 'Campo de NPC não liberado', 1, true),
  ('f1110004-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000005', 'Clã', 'Aurora', 1, true),
  ('f1110005-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000005', 'Identidade', 'Oculta', 2, false),
  ('f1110006-0000-0000-0000-000000000006', 'cccccccc-0000-0000-0000-000000000005', 'Segredo', 'Ainda oculto', 3, false);

insert into secoes (id, personagem_id, nome, ordem, visivel_ao_jogador) values
  ('f2600001-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Tatuagens', 1, false),
  ('f2600002-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'Livros', 2, false),
  ('f2600003-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000002', 'Segredos de Luca', 1, false),
  ('f2600004-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000005', 'Ritual', 1, true),
  ('f2600005-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000005', 'Segredo da Rainha', 2, false),
  ('f2600006-0000-0000-0000-000000000006', 'cccccccc-0000-0000-0000-000000000003', 'Goblin visível', 1, true);

insert into entradas (id, secao_id, titulo, ordem) values
  ('f2610001-0000-0000-0000-000000000001', 'f2600001-0000-0000-0000-000000000001', 'Marca antiga', 1),
  ('f2610002-0000-0000-0000-000000000002', 'f2600001-0000-0000-0000-000000000001', 'Marca nova', 2),
  ('f2610003-0000-0000-0000-000000000003', 'f2600003-0000-0000-0000-000000000003', 'Luca secreto', 1),
  ('f2610004-0000-0000-0000-000000000004', 'f2600004-0000-0000-0000-000000000004', 'Voto da Rainha', 1),
  ('f2610005-0000-0000-0000-000000000005', 'f2600005-0000-0000-0000-000000000005', 'Segredo da Rainha', 1),
  ('f2610006-0000-0000-0000-000000000006', 'f2600006-0000-0000-0000-000000000006', 'Ataque do Goblin', 1);

select check_('PC novo recebe exatamente os oito atributos base',
  (select array_agg(codigo::text order by codigo::text) from atributos_personagem
   where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001') =
  array['AGI', 'CAR', 'CON', 'DES', 'FOR', 'INT', 'PER', 'VON']::text[]);
select check_('NPC novo recebe exatamente os oito atributos base',
  (select array_agg(codigo::text order by codigo::text) from atributos_personagem
   where personagem_id = 'eeeeeeee-0000-0000-0000-000000000002') =
  array['AGI', 'CAR', 'CON', 'DES', 'FOR', 'INT', 'PER', 'VON']::text[]);
select check_('atributos novos começam em zero',
  (select count(*) = 16 and bool_and(valor = 0) from atributos_personagem
   where personagem_id in ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002')));
select check_('atributos novos nascem sem principal e sem sacrifício',
  (select count(*) = 16 and bool_and(not principal) and bool_and(sacrificio_percentual = 0)
   from atributos_personagem
   where personagem_id in ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002')));
update atributos_personagem set valor = -1
where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001' and codigo = 'FOR';
select check_('atributo aceita valor negativo sem remover os demais',
  (select count(*) = 8 and bool_or(codigo = 'FOR' and valor = -1)
   from atributos_personagem where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001'));
select check_('atributo aceita dado válido da lista',
  t_erro($q$update atributos_personagem set dado = 'D20'
    where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001' and codigo = 'FOR'$q$) = false);
select check_('dado válido fica gravado',
  (select dado = 'D20' from atributos_personagem
   where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001' and codigo = 'FOR'));
select check_('atributo recusa dado fora da lista',
  t_erro($q$update atributos_personagem set dado = repeat('D', 20)
    where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001' and codigo = 'FOR'$q$));
select check_('atributo recusa dado desconhecido',
  t_erro($q$update atributos_personagem set dado = 'D7'
    where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001' and codigo = 'FOR'$q$));
select check_('atributo aceita sacrifício percentual',
  t_erro($q$update atributos_personagem set sacrificio_percentual = 12.5
    where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001' and codigo = 'FOR'$q$) = false);
select check_('atributo recusa sacrifício negativo',
  t_erro($q$update atributos_personagem set sacrificio_percentual = -1
    where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001' and codigo = 'FOR'$q$));
select check_('atributo recusa valor não inteiro',
  t_erro($q$update atributos_personagem set valor = 'texto'
    where personagem_id = 'eeeeeeee-0000-0000-0000-000000000001' and codigo = 'FOR'$q$));

-- Atributos: Trafal soma 29262 (oito atributos, sem ENE), Luca soma 32000.
update atributos_personagem set valor = 4359 where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'FOR';
update atributos_personagem set valor = 5309 where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'CON';
update atributos_personagem set valor = 6200 where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'DES';
update atributos_personagem set valor = 6034 where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'AGI';
update atributos_personagem set valor = 1240 where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'INT';
update atributos_personagem set valor = 1810 where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'VON';
update atributos_personagem set valor = 3740 where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'PER';
update atributos_personagem set valor = 570  where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'CAR';
update atributos_personagem set valor = 4000 where personagem_id = 'bbbbbbbb-0000-0000-0000-000000000002';

update atributos_personagem set valor = 900 where personagem_id = 'cccccccc-0000-0000-0000-000000000003';
update atributos_personagem set valor = 10000
where personagem_id = 'f2400001-0000-0000-0000-000000000001' and codigo = 'FOR';

insert into itens (id, nome, personagem_id) values
  ('ABCDEFGHIJ', 'Terço', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('KLMNOPQRST', 'Bússola', null),
  ('UVWXYZabcd', 'Espada de Luca', 'bbbbbbbb-0000-0000-0000-000000000002');

insert into textos_personagem (personagem_id, tipo, texto_md, visivel_ao_jogador) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'maestrias', 'Mãos Relâmpago (DES, nível 1)', false),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'anotacoes', 'Anotação do Trafal', false),
  ('cccccccc-0000-0000-0000-000000000005', 'maestrias', 'Coroa (INT, nível 1)', true),
  ('cccccccc-0000-0000-0000-000000000003', 'maestrias', 'Garra (AGI, nível 1)', false),
  ('cccccccc-0000-0000-0000-000000000003', 'anotacoes', 'Segredo do Goblin', false),
  ('cccccccc-0000-0000-0000-000000000003', 'pericias', 'Furtividade (AGI)', false),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'pericias', 'Força: Escalada (FOR)', false);

insert into nos_lore (id, tipo, titulo, pai_id) values
  ('dddddddd-0000-0000-0000-00000000000a', 'pasta', 'Planeta', null),
  ('dddddddd-0000-0000-0000-00000000000d', 'documento', 'Cidade', 'dddddddd-0000-0000-0000-00000000000a'),
  ('dddddddd-0000-0000-0000-00000000000b', 'pasta', 'Reino', null),
  ('dddddddd-0000-0000-0000-00000000000c', 'pasta', 'Sub-reino', 'dddddddd-0000-0000-0000-00000000000b');
insert into liberacoes_lore (no_id, personagem_id, modo) values
  ('dddddddd-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 'recursivo');

-- ---------- cadastro de jogadores ----------
select as_('mestre@x.com');
select check_('mestre cadastra jogador com papel jogador',
  t_erro($q$insert into usuarios_autorizados (email, papel) values ('novo-jogador@x.com', 'jogador')$q$) = false);
select como_postgres();
select check_('e-mail cadastrado pelo mestre recebe papel jogador',
  (select papel from usuarios_autorizados where email = 'novo-jogador@x.com') = 'jogador');

select as_('jog1@x.com');
select check_('jogador não cadastra outro usuário',
  t_erro($q$insert into usuarios_autorizados (email, papel) values ('tentativa-jogador@x.com', 'jogador')$q$));
select check_('jogador lê o próprio cadastro',
  (select count(*) from usuarios_autorizados where email = 'jog1@x.com') = 1);
select check_('jogador não lê o cadastro de outro usuário',
  (select count(*) from usuarios_autorizados where email = 'jog2@x.com') = 0);
select como_postgres();

-- ---------- cabeçalho por campo ----------
select as_('mestre@x.com');
select check_('mestre lê campo oculto de NPC',
  (select count(*) from campos_cabecalho where id = 'f1110006-0000-0000-0000-000000000006') = 1);
select check_('mestre cria campo de cabeçalho em NPC',
  t_erro($q$insert into campos_cabecalho (id, personagem_id, chave, valor, ordem, visivel_ao_jogador)
    values ('f1110007-0000-0000-0000-000000000007', 'cccccccc-0000-0000-0000-000000000003', 'Fraqueza', 'Fogo', 2, true)$q$) = false);
select check_('mestre edita valor, ordem e visibilidade de campo de NPC',
  t_erro($q$update campos_cabecalho set valor = 'Revelada', ordem = 3, visivel_ao_jogador = true
    where id = 'f1110005-0000-0000-0000-000000000005'$q$) = false);
select como_postgres();
select check_('criação e edição de cabeçalho pelo mestre são persistidas',
  (select count(*) from campos_cabecalho
   where (id = 'f1110007-0000-0000-0000-000000000007' and chave = 'Fraqueza' and ordem = 2)
      or (id = 'f1110005-0000-0000-0000-000000000005' and valor = 'Revelada' and ordem = 3 and visivel_ao_jogador)) = 2);

select as_('f21@x.com');
select check_('jogador lê o cabeçalho do próprio PC mesmo com visibilidade desligada',
  (select count(*) from campos_cabecalho where id = 'f1110001-0000-0000-0000-000000000001') = 1);
select check_('jogador não lê o cabeçalho do PC de outra pessoa',
  (select count(*) from campos_cabecalho where id = 'f1110002-0000-0000-0000-000000000002') = 0);
select check_('jogador lê campos visíveis de NPC liberado',
  (select count(*) from campos_cabecalho where personagem_id = 'cccccccc-0000-0000-0000-000000000005'
   and visivel_ao_jogador) = 2);
select check_('campo oculto de NPC liberado não é enviado ao jogador',
  (select count(*) from campos_cabecalho where id = 'f1110006-0000-0000-0000-000000000006') = 0);
select check_('campos de NPC não liberado não são enviados, mesmo marcados visíveis',
  (select count(*) from campos_cabecalho where personagem_id = 'cccccccc-0000-0000-0000-000000000003') = 0);
select check_('jogador cria campo no cabeçalho do próprio PC',
  t_erro($q$insert into campos_cabecalho (id, personagem_id, chave, valor, ordem)
    values ('f1110008-0000-0000-0000-000000000008', 'eeeeeeee-0000-0000-0000-000000000001', 'Apelido', 'F21', 4)$q$) = false);
select check_('jogador edita e reordena campo do próprio PC',
  t_erro($q$update campos_cabecalho set chave = 'Origem', valor = 'Aldeia', ordem = 2
    where id = 'f1110001-0000-0000-0000-000000000001'$q$) = false);
select check_('jogador não cria campo no cabeçalho de NPC',
  t_erro($q$insert into campos_cabecalho (personagem_id, chave, valor, ordem, visivel_ao_jogador)
    values ('cccccccc-0000-0000-0000-000000000005', 'Invasão', 'X', 4, true)$q$));
select check_('jogador não consegue alterar campo oculto de NPC (zero linhas)',
  t_erro($q$update campos_cabecalho set visivel_ao_jogador = true, valor = 'Vazou'
    where id = 'f1110006-0000-0000-0000-000000000006'$q$) = false);
select como_postgres();
select check_('criação, edição e reordenação pelo dono persistem, sem alterar campo oculto de NPC',
  (select count(*) from campos_cabecalho
   where (id = 'f1110001-0000-0000-0000-000000000001' and chave = 'Origem' and valor = 'Aldeia' and ordem = 2)
      or (id = 'f1110008-0000-0000-0000-000000000008' and chave = 'Apelido' and ordem = 4)
      or (id = 'f1110006-0000-0000-0000-000000000006' and not visivel_ao_jogador and valor = 'Ainda oculto')) = 3);

-- ---------- permissões de leitura ----------
select as_('mestre@x.com');
select check_('mestre vê o poder total de qualquer ficha',
  poder_total('bbbbbbbb-0000-0000-0000-000000000002') = 32000);
select check_('mestre lê seções e entradas de qualquer ficha',
  (select count(*) from secoes) = 6 and (select count(*) from entradas) = 6);

select check_('mestre sem referência não recebe cor',
  cor_ameaca(
    'f2400002-0000-0000-0000-000000000002',
    null
  ) is null);
select check_('mestre não usa NPC como referência',
  cor_ameaca(
    'f2400002-0000-0000-0000-000000000002',
    'cccccccc-0000-0000-0000-000000000005'
  ) is null);
select check_('ficha inexistente não recebe cor',
  cor_ameaca(
    'ffffffff-0000-0000-0000-000000000001',
    'f2400001-0000-0000-0000-000000000001'
  ) is null);

do $teste_cor_ameaca$
declare
  v_ponto record;
begin
  for v_ponto in
    select * from (values
      ('um terço ou menos', 3333, -1.000::numeric),
      ('metade', 5000, -0.631::numeric),
      ('um sobre raiz de três', 5774, -0.500::numeric),
      ('um sobre 1,6', 6250, -0.428::numeric),
      ('um sobre 1,3', 7692, -0.239::numeric),
      ('equivalente', 10000, 0.000::numeric),
      ('1,3 vezes', 13000, 0.239::numeric),
      ('1,6 vezes', 16000, 0.428::numeric),
      ('raiz de três vezes', 17321, 0.500::numeric),
      ('duas vezes', 20000, 0.631::numeric),
      ('três vezes', 30000, 1.000::numeric),
      ('acima de três vezes', 40000, 1.000::numeric)
    ) as pontos(nome, poder_alvo, valor_esperado)
  loop
    update atributos_personagem set valor = 0
    where personagem_id = 'f2400002-0000-0000-0000-000000000002';
    update atributos_personagem set valor = v_ponto.poder_alvo
    where personagem_id = 'f2400002-0000-0000-0000-000000000002'
      and codigo = 'FOR';

    perform check_(
      'cor de ameaça: ' || v_ponto.nome,
      cor_ameaca(
        'f2400002-0000-0000-0000-000000000002',
        'f2400001-0000-0000-0000-000000000001'
      ) = v_ponto.valor_esperado
    );
  end loop;

  update configuracao_mesa set fator_extremo = 2 where id = 1;
  update atributos_personagem set valor = 20000
  where personagem_id = 'f2400002-0000-0000-0000-000000000002'
    and codigo = 'FOR';
  perform check_(
    'fator extremo é lido de configuracao_mesa',
    cor_ameaca(
      'f2400002-0000-0000-0000-000000000002',
      'f2400001-0000-0000-0000-000000000001'
    ) = 1.000
  );
  update configuracao_mesa set fator_extremo = 3 where id = 1;
end
$teste_cor_ameaca$;

update atributos_personagem set valor = 0
where personagem_id = 'f2400002-0000-0000-0000-000000000002';
select check_('alvo com poder zero recebe o extremo fraco',
  cor_ameaca(
    'f2400002-0000-0000-0000-000000000002',
    'f2400001-0000-0000-0000-000000000001'
  ) = -1.000);
update atributos_personagem set valor = -1
where personagem_id = 'f2400002-0000-0000-0000-000000000002' and codigo = 'FOR';
select check_('alvo com poder negativo recebe o extremo fraco',
  cor_ameaca(
    'f2400002-0000-0000-0000-000000000002',
    'f2400001-0000-0000-0000-000000000001'
  ) = -1.000);

update atributos_personagem set valor = 0
where personagem_id = 'f2400001-0000-0000-0000-000000000001';
select check_('referência com poder zero não recebe cor',
  cor_ameaca(
    'f2400002-0000-0000-0000-000000000002',
    'f2400001-0000-0000-0000-000000000001'
  ) is null);
update atributos_personagem set valor = -1
where personagem_id = 'f2400001-0000-0000-0000-000000000001' and codigo = 'FOR';
select check_('referência com poder negativo não recebe cor',
  cor_ameaca(
    'f2400002-0000-0000-0000-000000000002',
    'f2400001-0000-0000-0000-000000000001'
  ) is null);
update atributos_personagem set valor = 10000
where personagem_id = 'f2400001-0000-0000-0000-000000000001' and codigo = 'FOR';

select como_postgres();
select as_('f21@x.com');
select check_('jogador com referência de poder negativo não recebe cor',
  cor_ameaca('bbbbbbbb-0000-0000-0000-000000000002') is null);
select como_postgres();

select as_('mestre@x.com');
update personagens set ativo = false
where id = 'eeeeeeee-0000-0000-0000-000000000001';
select as_('f21@x.com');
select check_('jogador sem PC ativo não recebe cor, mesmo informando referência',
  cor_ameaca(
    'bbbbbbbb-0000-0000-0000-000000000002',
    'f2400001-0000-0000-0000-000000000001'
  ) is null);
select como_postgres();
select as_('mestre@x.com');
update personagens set ativo = true
where id = 'eeeeeeee-0000-0000-0000-000000000001';
select como_postgres();

select as_('jog1@x.com');
select check_('jogador vê NPC liberado (Rainha) e não vê Goblin',
  (select count(*) from personagens where tipo = 'NPC') = 1);
select check_('jogador lê seções do próprio PC e não de outro PC',
  (select count(*) from secoes where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001') = 2
  and (select count(*) from secoes where id = 'f2600003-0000-0000-0000-000000000003') = 0);
select check_('jogador lê só seção visível de NPC liberado',
  (select count(*) from secoes where personagem_id = 'cccccccc-0000-0000-0000-000000000005') = 1
  and (select count(*) from secoes where id = 'f2600004-0000-0000-0000-000000000004') = 1);
select check_('jogador não lê seção de NPC não liberado, mesmo marcada visível',
  (select count(*) from secoes where id = 'f2600006-0000-0000-0000-000000000006') = 0);
select check_('entrada herda visibilidade da seção e da liberação do NPC',
  (select count(*) from entradas where id = 'f2610004-0000-0000-0000-000000000004') = 1
  and (select count(*) from entradas where id in (
    'f2610003-0000-0000-0000-000000000003',
    'f2610005-0000-0000-0000-000000000005',
    'f2610006-0000-0000-0000-000000000006')) = 0);
select check_('jogador não lê atributos do Goblin (não liberado)',
  (select count(*) from atributos_personagem where personagem_id = 'cccccccc-0000-0000-0000-000000000003') = 0);
select check_('bloco de maestrias oculto de NPC não aparece para jogador',
  (select count(*) from textos_personagem where personagem_id = 'cccccccc-0000-0000-0000-000000000003' and tipo = 'maestrias') = 0);
select check_('bloco de perícias oculto de NPC não aparece para jogador',
  (select count(*) from textos_personagem where personagem_id = 'cccccccc-0000-0000-0000-000000000003' and tipo = 'pericias') = 0);
select check_('anotação oculta de NPC não aparece para jogador',
  (select count(*) from textos_personagem where personagem_id = 'cccccccc-0000-0000-0000-000000000003' and tipo = 'anotacoes') = 0);
select check_('bloco de maestrias visível de NPC liberado aparece para jogador',
  (select count(*) from textos_personagem where personagem_id = 'cccccccc-0000-0000-0000-000000000005' and tipo = 'maestrias') = 1);
select check_('jogador vê as três linhas de texto do próprio PC (anotações, maestrias e perícias)',
  (select count(*) from textos_personagem where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001') = 3);
select check_('jogador vê o próprio PC com poder total',
  poder_total('aaaaaaaa-0000-0000-0000-000000000001') = 29262);
select check_('jogador NÃO vê poder total de outro PC',
  poder_total('bbbbbbbb-0000-0000-0000-000000000002') is null);
select check_('jogador vê a cor de Luca em relação ao próprio PC (ratio 32000/29262 => 0.081)',
  cor_ameaca('bbbbbbbb-0000-0000-0000-000000000002') = 0.081);
select check_('jogador não pode escolher outra referência',
  cor_ameaca(
    'bbbbbbbb-0000-0000-0000-000000000002',
    'f2400001-0000-0000-0000-000000000001'
  ) = 0.081);
select check_('jogador não vê cor de NPC sem liberação da cor',
  cor_ameaca('cccccccc-0000-0000-0000-000000000005') is null);
select check_('jogador não vê cor de NPC não liberado, mesmo com cor liberada',
  cor_ameaca('cccccccc-0000-0000-0000-000000000003') is null);
select check_('jogador não vê itens do armazém',
  (select count(*) from itens where personagem_id is null) = 0);
select check_('jogador vê lore liberada recursivamente (pasta + documento filho)',
  (select count(*) from nos_lore where id in ('dddddddd-0000-0000-0000-00000000000a','dddddddd-0000-0000-0000-00000000000d')) = 2);
select check_('jogador não vê pasta não liberada (Reino)',
  (select count(*) from nos_lore where id = 'dddddddd-0000-0000-0000-00000000000b') = 0);

-- ---------- escrita do jogador ----------
select como_postgres();
update personagens set nivel_ameaca_liberado = true
where id = 'cccccccc-0000-0000-0000-000000000005';
select as_('jog1@x.com');
select check_('jogador vê cor de NPC liberado quando o mestre libera a cor',
  cor_ameaca('cccccccc-0000-0000-0000-000000000005') = -1.000);
select como_postgres();
select as_('jog1@x.com');
select check_('jogador cria seção no próprio PC',
  t_erro($q$insert into secoes (id, personagem_id, nome, ordem)
    values ('f2600007-0000-0000-0000-000000000007',
            'aaaaaaaa-0000-0000-0000-000000000001', 'Novas histórias', 3)$q$) = false);
select check_('jogador cria entrada na seção do próprio PC',
  t_erro($q$insert into entradas (id, secao_id, titulo, ordem)
    values ('f2610007-0000-0000-0000-000000000007',
            'f2600007-0000-0000-0000-000000000007', 'Primeiro registro', 1)$q$) = false);
select check_('jogador cria segunda entrada na própria seção',
  t_erro($q$insert into entradas (id, secao_id, titulo, ordem)
    values ('f2610008-0000-0000-0000-000000000008',
            'f2600007-0000-0000-0000-000000000007', 'Registro temporário', 2)$q$) = false);
select check_('jogador apaga entrada da própria ficha',
  t_erro($q$delete from entradas where id = 'f2610008-0000-0000-0000-000000000008'$q$) = false);
select check_('jogador renomeia e reordena seção do próprio PC',
  t_erro($q$update secoes set nome = 'Biblioteca', ordem = 1
    where id = 'f2600002-0000-0000-0000-000000000002'$q$) = false);
select check_('jogador reordena e edita entradas do próprio PC',
  t_erro($q$update entradas set titulo = 'Marca antiga', descricao_md = 'Descrição', ordem = 2
    where id = 'f2610001-0000-0000-0000-000000000001'$q$) = false
  and t_erro($q$update entradas set ordem = 1
    where id = 'f2610002-0000-0000-0000-000000000002'$q$) = false);
select check_('jogador não cria seção em NPC',
  t_erro($q$insert into secoes (personagem_id, nome, ordem)
    values ('cccccccc-0000-0000-0000-000000000005', 'Invasão', 3)$q$));
select check_('jogador não altera seção de outro PC',
  t_erro($q$update secoes set nome = 'Alteração indevida'
    where id = 'f2600003-0000-0000-0000-000000000003'$q$) = false);
select check_('jogador não altera seção visível de NPC',
  t_erro($q$update secoes set nome = 'Alteração indevida'
    where id = 'f2600004-0000-0000-0000-000000000004'$q$) = false);
select check_('jogador não altera entrada de outro PC',
  t_erro($q$update entradas set titulo = 'Alteração indevida'
    where id = 'f2610003-0000-0000-0000-000000000003'$q$) = false);
select check_('jogador confirma a contagem antes de apagar seção própria',
  (select count(*) = 2 from entradas where secao_id = 'f2600001-0000-0000-0000-000000000001'));
select check_('jogador não altera ativo do próprio PC',
  t_erro($q$update personagens set ativo = false where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$));
select check_('jogador não troca o dono do PC',
  t_erro($q$update personagens set dono_email = 'jog2@x.com' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$));
select check_('jogador não cria NPC',
  t_erro($q$insert into personagens (tipo, nome) values ('NPC', 'Intruso')$q$));
select check_('jogador não pode apagar PC (sem erro, mas nada é apagado)',
  t_erro($q$delete from personagens where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$) = false);
select check_('jogador não pode apagar PC (o PC continua existindo)',
  (select count(*) from personagens where id = 'aaaaaaaa-0000-0000-0000-000000000001') = 1);
select check_('jogador não cria bloco de maestrias em PC alheio (sem linha prévia)',
  t_erro($q$insert into textos_personagem (personagem_id, tipo, texto_md) values ('bbbbbbbb-0000-0000-0000-000000000002', 'maestrias', 'Invasão')$q$));
select check_('jogador edita o bloco de maestrias do próprio PC (sem erro)',
  t_erro($q$update textos_personagem set texto_md = 'Punhos de Ferro' where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and tipo = 'maestrias'$q$) = false);
select check_('jogador edita o bloco de maestrias do próprio PC (texto gravado)',
  (select texto_md from textos_personagem where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and tipo = 'maestrias') = 'Punhos de Ferro');
select check_('jogador marca principal de atributo do próprio PC (sem erro)',
  t_erro($q$update atributos_personagem set principal = true where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'DES'$q$) = false);
select check_('jogador marca principal de atributo do próprio PC (valor gravado)',
  (select principal from atributos_personagem where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000001' and codigo = 'DES') = true);
select check_('jogador não altera principal de atributo de PC alheio',
  t_erro($q$update atributos_personagem set principal = true where personagem_id = 'bbbbbbbb-0000-0000-0000-000000000002' and codigo = 'DES'$q$) = false);
select como_postgres();
select check_('alterações em seção e entrada próprias foram gravadas',
  (select count(*) from secoes where id = 'f2600002-0000-0000-0000-000000000002'
    and nome = 'Biblioteca' and ordem = 1) = 1
  and (select count(*) from entradas where id = 'f2610001-0000-0000-0000-000000000001'
    and titulo = 'Marca antiga' and descricao_md = 'Descrição' and ordem = 2) = 1);
select check_('jogador não alterou seções ou entradas alheias',
  (select count(*) from secoes where id = 'f2600003-0000-0000-0000-000000000003'
    and nome = 'Segredos de Luca') = 1
  and (select count(*) from secoes where id = 'f2600004-0000-0000-0000-000000000004'
    and nome = 'Ritual') = 1
  and (select count(*) from entradas where id = 'f2610003-0000-0000-0000-000000000003'
    and titulo = 'Luca secreto') = 1);
select check_('nova seção e entrada do PC foram criadas',
  (select count(*) from secoes where id = 'f2600007-0000-0000-0000-000000000007'
    and nome = 'Novas histórias') = 1
  and (select count(*) from entradas where id = 'f2610007-0000-0000-0000-000000000007'
    and titulo = 'Primeiro registro') = 1
  and (select count(*) from entradas where id = 'f2610008-0000-0000-0000-000000000008') = 0);
select as_('jog1@x.com');
select check_('jogador apaga seção própria',
  t_erro($q$delete from secoes where id = 'f2600001-0000-0000-0000-000000000001'$q$) = false);
select como_postgres();
select check_('seção apagada removeu todas as entradas em cascata',
  (select count(*) from secoes where id = 'f2600001-0000-0000-0000-000000000001') = 0
  and (select count(*) from entradas where secao_id = 'f2600001-0000-0000-0000-000000000001') = 0);
select check_('principal de PC alheio continua falso (conferido como mestre/postgres)',
  (select principal from atributos_personagem where personagem_id = 'bbbbbbbb-0000-0000-0000-000000000002' and codigo = 'DES') = false);

select as_('mestre@x.com');
select check_('mestre edita seção de qualquer ficha',
  t_erro($q$update secoes set nome = 'Segredos de Luca editados'
    where id = 'f2600003-0000-0000-0000-000000000003'$q$) = false);
select como_postgres();
select check_('edição do mestre foi gravada',
  (select count(*) from secoes where id = 'f2600003-0000-0000-0000-000000000003'
    and nome = 'Segredos de Luca editados') = 1);

-- Só o mestre pode marcar texto como visível em PC (trigger).
select check_('tipo de texto fora da lista é recusado (check de tipo)',
  t_erro($q$insert into textos_personagem (personagem_id, tipo, texto_md) values ('bbbbbbbb-0000-0000-0000-000000000002', 'pericia', 'X')$q$));
select check_('texto visível em PC é recusado (validar_texto_personagem)',
  t_erro($q$insert into textos_personagem (personagem_id, tipo, texto_md, visivel_ao_jogador) values ('bbbbbbbb-0000-0000-0000-000000000002', 'maestrias', 'X', true)$q$));

-- ---------- morte e itens ----------
select as_('jog1@x.com');
select check_('jogador não marca morte',
  t_erro($q$select marcar_morte_pc('aaaaaaaa-0000-0000-0000-000000000001')$q$));
select como_postgres();

select as_('mestre@x.com');
select check_('mestre marca morte e abre pendência (Trafal tem itens)',
  marcar_morte_pc('aaaaaaaa-0000-0000-0000-000000000001') is not null);
select check_('PC arquivado fica ativo = false',
  (select ativo from personagens where id = 'aaaaaaaa-0000-0000-0000-000000000001') = false);
select como_postgres();

select as_('jog1@x.com');
select check_('ficha arquivada: jogador não cria item nela',
  t_erro($q$insert into itens (id, nome, personagem_id) values ('TESTE00001', 'X', 'aaaaaaaa-0000-0000-0000-000000000001')$q$));
select check_('ficha arquivada: jogador não transfere item dela',
  t_erro($q$select transferir_item('ABCDEFGHIJ', 'bbbbbbbb-0000-0000-0000-000000000002')$q$));
select check_('ficha arquivada: jogador não altera nome (sem erro, zero linhas)',
  t_erro($q$update personagens set nome = 'Hacker' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$) = false);
select check_('ficha arquivada: jogador não altera nome (nome continua Trafal)',
  (select nome from personagens where id = 'aaaaaaaa-0000-0000-0000-000000000001') = 'Trafal');
select check_('ficha arquivada: jogador não salva versão',
  t_erro($q$select salvar_versao('aaaaaaaa-0000-0000-0000-000000000001', 'x')$q$));
select check_('jogador cria PC novo (Trafal 2) depois da morte',
  t_erro($q$insert into personagens (id, tipo, nome, dono_email) values ('aaaaaaaa-0000-0000-0000-000000000004', 'PC', 'Trafal 2', 'jog1@x.com')$q$) = false);
select check_('PC novo começa com atributos zerados',
  (select coalesce(sum(valor), -1) from atributos_personagem where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000004') = 0);
select check_('PC novo não herda liberação de lore (sem linhas em liberacoes_lore)',
  (select count(*) from liberacoes_lore where personagem_id = 'aaaaaaaa-0000-0000-0000-000000000004') = 0);
select como_postgres();

select as_('mestre@x.com');
select decidir_pendencia_itens((select id from pendencias_mestre where resolvido_em is null limit 1), 'retirar');
select check_('mestre decide retirar: Terço volta ao armazém',
  (select personagem_id from itens where id = 'ABCDEFGHIJ') is null);
select check_('pendência fica resolvida',
  (select count(*) from pendencias_mestre where resolvido_em is null) = 0);
select como_postgres();

-- ---------- links ----------
insert into itens (id, nome, personagem_id) values ('LINKITEM01', 'Amuleto', 'aaaaaaaa-0000-0000-0000-000000000004');
select as_('jog1@x.com');
select check_('jogador linka item da própria ficha em anotação',
  t_erro($q$insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values ('anotacao', 'aaaaaaaa-0000-0000-0000-000000000004', 'item', 'LINKITEM01')$q$) = false);
select check_('jogador NÃO linka item de outro jogador',
  t_erro($q$insert into links (origem_tipo, origem_id, destino_tipo, destino_id) values ('anotacao', 'aaaaaaaa-0000-0000-0000-000000000004', 'item', 'UVWXYZabcd')$q$));
select como_postgres();
select as_('jog2@x.com');
select check_('outro jogador não vê o link da anotação de Trafal 2',
  (select count(*) from links where origem_id = 'aaaaaaaa-0000-0000-0000-000000000004') = 0);
select como_postgres();

-- ---------- lore: ciclo e apagar pasta ----------
select as_('mestre@x.com');
insert into nos_lore (id, tipo, titulo, pai_id) values ('dddddddd-0000-0000-0000-0000000000e0', 'pasta', 'Filha de Planeta', 'dddddddd-0000-0000-0000-00000000000a');
select check_('ciclo na lore é recusado (pasta dentro dela mesma)',
  t_erro($q$update nos_lore set pai_id = 'dddddddd-0000-0000-0000-0000000000e0' where id = 'dddddddd-0000-0000-0000-00000000000a'$q$));
-- Reino (b) tem a filha Sub-reino (c). Sem destino: a árvore inteira some.
select check_('apagar pasta sem destino devolve 0 documentos',
  (select apagar_pasta('dddddddd-0000-0000-0000-00000000000b')) = 0);
select check_('mestre apaga pasta sem destino: Sub-reino some junto',
  (select count(*) from nos_lore where id in ('dddddddd-0000-0000-0000-00000000000b','dddddddd-0000-0000-0000-00000000000c')) = 0);
-- Planeta (a) tem o documento Cidade (d) e a filha Filha de Planeta (e0). Com destino G: move Cidade, apaga as pastas.
insert into nos_lore (id, tipo, titulo, pai_id) values ('dddddddd-0000-0000-0000-0000000000f0', 'pasta', 'Destino G', null);
select check_('apagar pasta com destino devolve 1 documento movido',
  (select apagar_pasta('dddddddd-0000-0000-0000-00000000000a', 'dddddddd-0000-0000-0000-0000000000f0')) = 1);
select check_('documento Cidade foi para a pasta de destino',
  (select pai_id from nos_lore where id = 'dddddddd-0000-0000-0000-00000000000d') = 'dddddddd-0000-0000-0000-0000000000f0');
select check_('pastas da árvore apagada (Planeta e Filha) sumiram',
  (select count(*) from nos_lore where id in ('dddddddd-0000-0000-0000-00000000000a','dddddddd-0000-0000-0000-0000000000e0')) = 0);
select como_postgres();

-- ---------- pixel art, PDF do sistema ----------
select como_postgres();
select check_('bucket de imagens limita arquivos a 2 MB',
  (select file_size_limit from storage.buckets where id = 'midias') = 2097152);
select check_('bucket do sistema preserva limite de 15 MB',
  (select file_size_limit from storage.buckets where id = 'sistema') = 15728640);
select check_('bucket legado preserva limite de 15 MB',
  (select file_size_limit from storage.buckets where id = 'campanha') = 15728640);
select check_('imagem de exatamente 2 MB pode ser registrada',
  t_erro($q$insert into midias (caminho_storage, hash_conteudo, largura, altura, bytes, nome, etiquetas, tipo)
    values ('midias/f3-2-limite-2mb.webp', 'hash-f3-2-2mb', 1600, 1600, 2097152,
            'Limite de 2 MB', array['teste'], 'ilustracao')$q$) = false);
select check_('imagem acima de 2 MB é recusada',
  t_erro($q$insert into midias (caminho_storage, hash_conteudo, largura, altura, bytes, nome, etiquetas, tipo)
    values ('midias/f3-2-acima-limite.webp', 'hash-f3-2-acima', 1600, 1600, 2097153,
            'Acima de 2 MB', array['teste'], 'ilustracao')$q$));
select check_('PDF de exatamente 15 MB pode ser registrado',
  t_erro($q$insert into pdfs_sistema (nome, caminho_storage, bytes)
    values ('PDF no limite', 'sistema/f3-2-limite.pdf', 15728640)$q$) = false);
delete from midias where hash_conteudo = 'hash-f3-2-2mb';
delete from pdfs_sistema where caminho_storage = 'sistema/f3-2-limite.pdf';

select as_('jog1@x.com');
select check_('jogador não grava mídia diretamente',
  t_erro($q$insert into midias (caminho_storage, hash_conteudo, largura, altura, bytes, nome, etiquetas, tipo, pixel_art_compartilhada, enviado_por)
  values ('midias/px1.webp', 'h1', 32, 32, 900, 'Elfo', array['personagem'], 'pixel_art', true, 'jog1@x.com')$q$));
select como_postgres();
insert into midias (id, caminho_storage, caminho_miniatura, hash_conteudo, largura, altura, bytes, nome, etiquetas, tipo, pixel_art_compartilhada, enviado_por)
values
  ('f3800001-0000-0000-0000-000000000001', 'midias/px1.webp', 'midias/miniaturas/px1.webp', 'h1', 32, 32, 900, 'Elfo', array['personagem'], 'pixel_art', true, 'jog1@x.com'),
  ('f3800001-0000-0000-0000-000000000002', 'midias/il1.webp', 'midias/miniaturas/il1.webp', 'h2', 800, 600, 9000, 'Cena', array['cena'], 'ilustracao', false, 'jog1@x.com'),
  ('f3800001-0000-0000-0000-000000000003', 'midias/npc-liberado.webp', 'midias/miniaturas/npc-liberado.webp', 'h3', 128, 128, 1000, 'Rainha', array['personagem'], 'retrato', false, 'mestre@x.com'),
  ('f3800001-0000-0000-0000-000000000004', 'midias/npc-bloqueado.webp', 'midias/miniaturas/npc-bloqueado.webp', 'h4', 128, 128, 1000, 'Goblin', array['personagem'], 'retrato', false, 'mestre@x.com');
insert into imagens_personagem (id, personagem_id, papel, midia_id, visivel_ao_jogador) values
  ('f3800002-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000005', 'retrato', 'f3800001-0000-0000-0000-000000000003', true),
  ('f3800002-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000003', 'retrato', 'f3800001-0000-0000-0000-000000000004', true);
insert into midia_referencias (midia_id, origem_tipo, origem_id) values
  ('f3800001-0000-0000-0000-000000000003', 'imagem_personagem', 'f3800002-0000-0000-0000-000000000001'),
  ('f3800001-0000-0000-0000-000000000004', 'imagem_personagem', 'f3800002-0000-0000-0000-000000000002');
select check_('nova mídia usa o bucket dedicado',
  (select bucket_id from midias where caminho_storage = 'midias/px1.webp') = 'midias');
select as_('jog1@x.com');
select check_('jogador encontra a própria imagem não compartilhada',
  (select count(*) from midias where caminho_storage = 'midias/il1.webp') = 1);
select check_('jogador encontra imagem de NPC liberado e visível',
  (select count(*) from midias where caminho_storage = 'midias/npc-liberado.webp') = 1);
select check_('jogador não encontra imagem de NPC não liberado',
  (select count(*) from midias where caminho_storage = 'midias/npc-bloqueado.webp') = 0);
update midias set nome = 'Nome adulterado' where caminho_storage = 'midias/px1.webp';
select check_('jogador não edita metadados da mídia diretamente',
  (select nome from midias where caminho_storage = 'midias/px1.webp') = 'Elfo');
select check_('jogador não cria PDF do sistema',
  t_erro($q$insert into pdfs_sistema (nome, caminho_storage, bytes) values ('Regras', 'sistema/regras.pdf', 1000)$q$));
select como_postgres();

select as_('jog2@x.com');
select check_('outro jogador vê a pixel art compartilhada de jog1',
  (select count(*) from midias where caminho_storage = 'midias/px1.webp') = 1);
select check_('outro jogador não vê imagem própria não compartilhada de jog1',
  (select count(*) from midias where caminho_storage = 'midias/il1.webp') = 0);
select como_postgres();

select as_('mestre@x.com');
insert into pdfs_sistema (nome, caminho_storage, bytes) values ('Regras', 'sistema/regras.pdf', 1000);
select check_('novo PDF usa o bucket dedicado',
  (select bucket_id from pdfs_sistema where caminho_storage = 'sistema/regras.pdf') = 'sistema');
select como_postgres();
select as_('jog1@x.com');
select check_('jogador lê PDF do sistema',
  (select count(*) from pdfs_sistema) = 1);
select como_postgres();

-- ---------- realtime e storage ----------
select as_('jog1@x.com');
select set_config('realtime.topic', 'mesa-chat', false);
select check_('jogador envia no chat da mesa',
  t_erro($q$insert into realtime.messages (topic, extension) values ('mesa-chat', 'broadcast')$q$) = false);
select set_config('realtime.topic', 'afinidade:bbbbbbbb-0000-0000-0000-000000000002', false);
select check_('jogador NÃO envia aviso de afinidade de outro PC',
  t_erro($q$insert into realtime.messages (topic, extension) values ('afinidade:bbbbbbbb-0000-0000-0000-000000000002', 'broadcast')$q$));
select set_config('realtime.topic', 'afinidade:bbbbbbbb-0000-0000-0000-000000000002', false);
select check_('jogador não lê aviso de afinidade (só mestre lê)',
  (select count(*) from realtime.messages where topic like 'afinidade:%') = 0);
select check_('jogador não envia imagem diretamente no bucket legado',
  t_erro($q$insert into storage.objects (bucket_id, name) values ('campanha', 'midias/teste.webp')$q$));
select check_('jogador não envia imagem diretamente no bucket dedicado',
  t_erro($q$insert into storage.objects (bucket_id, name) values ('midias', 'midias/teste-dedicado.webp')$q$));
select check_('jogador NÃO envia no Storage na pasta sistema',
  t_erro($q$insert into storage.objects (bucket_id, name) values ('campanha', 'sistema/hack.pdf')$q$));
select check_('jogador NÃO envia no bucket do sistema',
  t_erro($q$insert into storage.objects (bucket_id, name) values ('sistema', 'sistema/hack.pdf')$q$));
select como_postgres();

select as_('jog2@x.com');
select set_config('realtime.topic', 'afinidade:bbbbbbbb-0000-0000-0000-000000000002', false);
select check_('dono do PC (Luca) envia aviso de afinidade do próprio PC',
  t_erro($q$insert into realtime.messages (topic, extension) values ('afinidade:bbbbbbbb-0000-0000-0000-000000000002', 'broadcast')$q$) = false);
select como_postgres();
insert into storage.objects (bucket_id, name) values
  ('midias', 'midias/px1.webp'),
  ('midias', 'midias/miniaturas/px1.webp');
select as_('jog2@x.com');
select check_('outro jogador lê pixel art compartilhada no bucket dedicado',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/px1.webp') = 1);
select check_('outro jogador lê miniatura de pixel art compartilhada',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/miniaturas/px1.webp') = 1);
select como_postgres();

insert into storage.objects (bucket_id, name) values
  ('midias', 'midias/il1.webp'),
  ('midias', 'midias/npc-liberado.webp'),
  ('midias', 'midias/npc-bloqueado.webp'),
  ('midias', 'midias/miniaturas/il1.webp'),
  ('midias', 'midias/miniaturas/npc-liberado.webp'),
  ('midias', 'midias/miniaturas/npc-bloqueado.webp');
select as_('jog1@x.com');
select check_('jogador lê própria imagem no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/il1.webp') = 1);
select check_('jogador lê miniatura da própria imagem no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/miniaturas/il1.webp') = 1);
select check_('jogador lê imagem de NPC liberado no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/npc-liberado.webp') = 1);
select check_('jogador lê miniatura de NPC liberado no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/miniaturas/npc-liberado.webp') = 1);
select check_('jogador não lê imagem de NPC não liberado no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/npc-bloqueado.webp') = 0);
select check_('jogador não lê miniatura de NPC não liberado no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/miniaturas/npc-bloqueado.webp') = 0);
select como_postgres();
select as_('jog2@x.com');
select check_('outro jogador não lê imagem própria não compartilhada no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/il1.webp') = 0);
select check_('outro jogador não lê miniatura própria não compartilhada no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/miniaturas/il1.webp') = 0);
select como_postgres();

select as_('mestre@x.com');
select check_('mestre envia PDF no bucket dedicado',
  t_erro($q$insert into storage.objects (bucket_id, name) values ('sistema', 'sistema/regras.pdf')$q$) = false);
select check_('mestre vê imagem de NPC não liberado',
  (select count(*) from midias where caminho_storage = 'midias/npc-bloqueado.webp') = 1);
select check_('mestre lê imagem de NPC não liberado no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/npc-bloqueado.webp') = 1);
select check_('mestre lê miniatura de NPC não liberado no Storage',
  (select count(*) from storage.objects where bucket_id = 'midias' and name = 'midias/miniaturas/npc-bloqueado.webp') = 1);
select check_('mestre não envia imagem diretamente no Storage',
  t_erro($q$insert into storage.objects (bucket_id, name) values ('midias', 'midias/mestre.webp')$q$));
select check_('mestre não grava mídia diretamente',
  t_erro($q$insert into midias (caminho_storage, hash_conteudo, largura, altura, bytes, nome, etiquetas, tipo, enviado_por)
    values ('midias/mestre.webp', 'hash-mestre', 32, 32, 900, 'Ícone', array['teste'], 'pixel_art', 'mestre@x.com')$q$));
select como_postgres();
select as_('jog1@x.com');
select check_('jogador lê PDF no bucket dedicado',
  (select count(*) from storage.objects where bucket_id = 'sistema' and name = 'sistema/regras.pdf') = 1);
select como_postgres();

-- ---------- versões ----------
select as_('jog2@x.com');
select check_('jogador não salva versão de PC de outro jogador',
  t_erro($q$select salvar_versao('aaaaaaaa-0000-0000-0000-000000000001', 'x')$q$));
select como_postgres();

select 'FIM DOS TESTES' as status;
