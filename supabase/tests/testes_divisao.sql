-- Suíte da divisão de status (F17.10, spec 5.14): quem liga, o que cada ficha
-- recebe, o que sai para quem não conhece o vínculo e o que desliga a divisão.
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

-- Id curto das fixtures: f_(1) = b1710001-...
create or replace function f_(n integer) returns uuid language sql immutable as $$
  select ('b171' || lpad(n::text, 4, '0') || '-0000-4000-8000-000000000000')::uuid
$$;

-- O que a ficha recebe, em texto: "FOR 96, hp 2000". Com o nome, "FOR 96 de Trafal".
create or replace function recebe_(p uuid, p_com_nome boolean default false) returns text language sql as $$
  select coalesce(string_agg(alvo || ' ' || valor || case when p_com_nome then ' de ' || coalesce(de_nome, '?') else '' end,
                             ', ' order by de_nome, alvo), 'nada')
  from divisao_recebida(p)
$$;

-- ---------- cenário ----------
-- 1 Trafal (PC da dona)   2 Lyra (PC da outra)   3 Kael (PC do ligado)
-- 4 Brasa e 5 Fagulha (NPCs não liberados)       6 Mirela (NPC não liberada)
select como_postgres();
delete from personagens where id::text like 'b171%';
delete from usuarios_autorizados where email like 'f1710.%@exemplo.com';

insert into usuarios_autorizados (email, papel) values
  ('f1710.mestre@exemplo.com', 'mestre'),
  ('f1710.dona@exemplo.com', 'jogador'),
  ('f1710.outra@exemplo.com', 'jogador'),
  ('f1710.ligado@exemplo.com', 'jogador');
insert into personagens (id, tipo, nome, dono_email) values
  (f_(1), 'PC',  'Trafal',  'f1710.dona@exemplo.com'),
  (f_(2), 'PC',  'Lyra',    'f1710.outra@exemplo.com'),
  (f_(3), 'PC',  'Kael',    'f1710.ligado@exemplo.com'),
  (f_(4), 'NPC', 'Brasa',   null),
  (f_(5), 'NPC', 'Fagulha', null),
  (f_(6), 'NPC', 'Mirela',  null);
update atributos_personagem set valor = 480 where personagem_id = f_(1) and codigo = 'FOR';
update atributos_personagem set valor = 530 where personagem_id = f_(1) and codigo = 'CON';
update atributos_personagem set valor = 150 where personagem_id = f_(4) and codigo = 'FOR';
update atributos_personagem set valor = 12 where personagem_id = f_(4) and codigo = 'INT';
update atributos_personagem set valor = 13 where personagem_id = f_(4) and codigo = 'VON';
update atributos_personagem set valor = 100 where personagem_id = f_(6) and codigo = 'FOR';

select as_('f1710.mestre@exemplo.com');
select ligar_familiar(f_(4), f_(1), 8);

-- ---------- todo vínculo nasce sem divisão ----------
select check_((select not divisao_ligada and divisao_sentido = 'recebe'
                 and divisao_alvos = array['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR']
               from vinculos_visiveis() where personagem_id = f_(4)),
  'nasce desligada, com os oito atributos marcados e sem Vida, Estamina e PM');
select check_(recebe_(f_(4)) = 'nada' and recebe_(f_(1)) = 'nada', 'desligada, ninguém recebe nada');

-- ---------- só o mestre liga e muda ----------
select as_('f1710.dona@exemplo.com');
select check_(msg_erro_($q$select salvar_divisao(f_(4), true, 100, 'da', array['FOR'])$q$) like 'Só o mestre%',
  'a jogadora não liga a divisão nem muda a porcentagem');
select check_(msg_erro_($q$update personagens set divisao_ligada = true where id = f_(1)$q$) like 'permission denied%'
  and msg_erro_($q$update personagens set divisao_porcentagem = 100 where id = f_(1)$q$) like 'permission denied%'
  and msg_erro_($q$update personagens set divisao_dono_hp = 999999 where id = f_(1)$q$) like 'permission denied%',
  'nem direto na tabela, nem no próprio PC');
select check_(msg_erro_($q$select divisao_porcentagem from personagens$q$) like 'permission denied%'
  and msg_erro_($q$select divisao_dono_hp from personagens$q$) like 'permission denied%', 'as colunas não saem pela tabela');
select check_(msg_erro_($q$update personagens set nome = 'Trafal' where id = f_(1)$q$) is null,
  'o que o jogador já editava continua igual');
select check_(
  not has_function_privilege('anon', 'vinculos_visiveis()', 'execute')
  and not has_function_privilege('anon', 'divisao_recebida(uuid)', 'execute')
  and not has_function_privilege('anon', 'salvar_divisao(uuid, boolean, integer, text, text[])', 'execute')
  and not has_function_privilege('anon', 'gravar_maximos_divisao(uuid, integer, integer, integer)', 'execute'),
  'quem não entrou não chama as funções');

select as_('f1710.mestre@exemplo.com');
select check_(msg_erro_($q$select salvar_divisao(f_(4), true, -1, 'dois', array['FOR'])$q$) like 'A porcentagem%'
  and msg_erro_($q$select salvar_divisao(f_(4), true, 101, 'dois', array['FOR'])$q$) like 'A porcentagem%'
  and msg_erro_($q$select salvar_divisao(f_(4), true, null, 'dois', array['FOR'])$q$) like 'A porcentagem%',
  'a porcentagem vai de 0 a 100');
select check_((select divisao_porcentagem = 0 from vinculos_visiveis() where personagem_id = f_(4)),
  'o vínculo começa com a porcentagem em 0');
select salvar_divisao(f_(4), true, 0, 'dois', array['FOR', 'hp']);
select check_(recebe_(f_(4)) = 'nada' and recebe_(f_(1)) = 'nada', 'ligada com 0%, não divide nada');
select check_(msg_erro_($q$select salvar_divisao(f_(4), true, 20, 'outro', array['FOR'])$q$) is not null
  and msg_erro_($q$select salvar_divisao(f_(4), true, 20, 'dois', array['SORTE'])$q$) is not null, 'sentido e alvo da lista');
select check_(msg_erro_($q$select salvar_divisao(f_(6), true, 20, 'dois', array['FOR'])$q$) like '%não está ligado%',
  'sem vínculo não há divisão');
select check_(msg_erro_($q$update personagens set divisao_ligada = true where id = f_(4)$q$) like 'permission denied%',
  'o mestre também só muda pela função');

-- ---------- a conta ----------
select salvar_divisao(f_(4), true, 20, 'recebe', array['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR']);
select check_(recebe_(f_(4), true) = 'CON 106 de Trafal, FOR 96 de Trafal', '20% de 480 de FOR são 96, com o nome de quem deu');
select check_(recebe_(f_(1)) = 'nada', 'no sentido "recebe", quem dá não recebe');
select check_((select valor = 480 from atributos_personagem where personagem_id = f_(1) and codigo = 'FOR'), 'quem cede não perde');
select salvar_divisao(f_(4), true, 20, 'da', array['FOR', 'INT', 'VON']);
select check_(recebe_(f_(4)) = 'nada' and recebe_(f_(1), true) = 'FOR 30 de Brasa, INT 2 de Brasa, VON 3 de Brasa',
  'no sentido "dá", 20% de 150 são 30, de 12 são 2 e de 13 são 3');
select salvar_divisao(f_(4), true, 50, 'dois', array['FOR', 'VON']);
select check_(recebe_(f_(4)) = 'FOR 240' and recebe_(f_(1)) = 'FOR 75, VON 7',
  'nos dois sentidos, sempre do valor base; meio arredonda para cima; só o que está marcado');
select salvar_divisao(f_(4), true, 50, 'dois', '{}');
select check_(recebe_(f_(4)) = 'nada' and recebe_(f_(1)) = 'nada', 'nada marcado, nada passa');

-- ---------- Vida, Estamina e PM ----------
select salvar_divisao(f_(4), true, 20, 'dois', array['hp']);
select check_(recebe_(f_(4)) = 'nada', 'sem o máximo gravado, nada passa');
select check_(gravar_maximos_divisao(f_(1), 10000, 5000, 305), 'gravar diz que mudou');
select check_(not gravar_maximos_divisao(f_(1), 10000, 5000, 305), 'e que não mudou, com os mesmos números');
select check_(recebe_(f_(4), true) = 'hp 2000 de Trafal' and recebe_(f_(1)) = 'nada',
  'só a Vida marcada: 20% de 10.000, e a Estamina e o PM não passam');
select gravar_maximos_divisao(f_(4), 902, 400, 120);
select salvar_divisao(f_(4), true, 25, 'dois', array['hp', 'estamina', 'pm']);
select check_(recebe_(f_(4)) = 'estamina 1250, hp 2500, pm 76' and recebe_(f_(1)) = 'estamina 100, hp 226, pm 30',
  'mudar a porcentagem refaz os três, de meio para cima');

-- Quem edita a ficha grava os máximos dela, e só dela.
select as_('f1710.dona@exemplo.com');
select check_(gravar_maximos_divisao(f_(1), 20000, 5000, 305) and recebe_(f_(4)) = 'estamina 1250, hp 5000, pm 76',
  'a jogadora salva a própria ficha, e o familiar acompanha');
select check_(msg_erro_($q$select gravar_maximos_divisao(f_(4), 99999, 1, 1)$q$) like 'Você não pode%', 'mas não grava os do familiar');
select as_('f1710.outra@exemplo.com');
select check_(msg_erro_($q$select gravar_maximos_divisao(f_(1), 1, 1, 1)$q$) like 'Você não pode%', 'nem outra jogadora');

-- ---------- o recebido não é repassado ----------
select as_('f1710.mestre@exemplo.com');
select salvar_divisao(f_(4), true, 20, 'dois', array['FOR']);
select ligar_familiar(f_(5), f_(4), 5);
select salvar_divisao(f_(5), true, 100, 'recebe', array['FOR']);
select check_(recebe_(f_(5), true) = 'FOR 150 de Brasa', 'o familiar do familiar recebe do valor base, sem o que veio de Trafal');

-- ---------- dois familiares ----------
select ligar_familiar(f_(6), f_(1), 3);
select salvar_divisao(f_(6), true, 10, 'da', array['FOR']);
select check_(recebe_(f_(1), true) = 'FOR 30 de Brasa, FOR 10 de Mirela', 'cada familiar vem na própria linha');
select salvar_divisao(f_(6), false, 10, 'da', array['FOR']);
select check_(recebe_(f_(1), true) = 'FOR 30 de Brasa', 'desligar tira só a dele');

-- ---------- quem lê ----------
select as_('f1710.dona@exemplo.com');
select check_(recebe_(f_(1), true) = 'FOR 30 de Brasa' and recebe_(f_(4), true) = 'FOR 96 de Trafal',
  'a jogadora lê os dois lados, com o nome, mesmo com o NPC não liberado');
select check_((select divisao_ligada and divisao_porcentagem = 20 and divisao_sentido = 'dois'
               from vinculos_visiveis() where personagem_id = f_(4)), 'e a divisão, para a frase');
select check_(recebe_(f_(5)) = 'nada', 'do familiar de um familiar ela não lê nada');
select as_('f1710.outra@exemplo.com');
select check_(recebe_(f_(1)) = 'nada' and recebe_(f_(4)) = 'nada', 'outra jogadora não lê o que não foi liberado');
select como_postgres();
insert into liberacoes_pc (personagem_id, jogador_email, atributos) values (f_(1), 'f1710.outra@exemplo.com', true);
select as_('f1710.outra@exemplo.com');
select check_(recebe_(f_(1), true) = 'FOR 30 de ?' and (select de_id is null from divisao_recebida(f_(1))),
  'com os atributos liberados, ela lê o valor sem saber de quem veio');
select as_('f1710.mestre@exemplo.com');
update personagens set liberado_ao_jogador = true where id = f_(4);
select as_('f1710.outra@exemplo.com');
select check_(recebe_(f_(4)) = 'nada', 'NPC liberado sem os atributos: nada');
select as_('f1710.mestre@exemplo.com');
update personagens set atributos_liberados_ao_jogador = true where id = f_(4);
select as_('f1710.outra@exemplo.com');
select check_(recebe_(f_(4), true) = 'FOR 96 de ?', 'com os atributos liberados, o valor sem o nome');

-- PC ligado a um NPC não liberado: o jogador não descobre o nome.
select as_('f1710.mestre@exemplo.com');
select ligar_familiar(f_(3), f_(6), 3);
select salvar_divisao(f_(3), true, 10, 'recebe', array['FOR']);
select as_('f1710.ligado@exemplo.com');
select check_(recebe_(f_(3), true) = 'FOR 10 de ?' and (select count(*) from vinculos_visiveis()) = 0,
  'PC ligado a um NPC não liberado: o valor entra, sem o nome');

-- ---------- passar e desfazer ----------
select as_('f1710.mestre@exemplo.com');
select ligar_familiar(f_(4), f_(1), 9);
select check_((select divisao_ligada from vinculos_visiveis() where personagem_id = f_(4)),
  'ligar de novo ao mesmo personagem não mexe na divisão');
select gravar_maximos_divisao(f_(4), 902, 400, 120);
select ligar_familiar(f_(4), f_(2), 6);
select check_(recebe_(f_(1)) = 'nada' and recebe_(f_(2)) = 'nada' and recebe_(f_(4)) = 'nada'
  and (select not divisao_ligada and divisao_porcentagem = 0 and divisao_sentido = 'recebe'
       from vinculos_visiveis() where personagem_id = f_(4)), 'passar o vínculo desliga a divisão');
select check_((select divisao_ligada from vinculos_visiveis() where personagem_id = f_(5)),
  'e não mexe na de quem está ligado ao familiar');
select salvar_divisao(f_(4), true, 30, 'dois', array['FOR']);
select desfazer_vinculo(f_(4));
select como_postgres();
select check_((select not divisao_ligada and divisao_familiar_hp is null and divisao_dono_hp is null
               from personagens where id = f_(4)), 'desfazer o vínculo desliga a divisão');
delete from personagens where id = f_(6);
select check_((select not divisao_ligada and vinculado_a_id is null from personagens where id = f_(3)),
  'e apagar quem ele acompanhava também');

-- ---------- limpeza ----------
delete from personagens where id::text like 'b171%';
delete from usuarios_autorizados where email like 'f1710.%@exemplo.com';
drop function recebe_(uuid, boolean);
drop function f_(integer);
drop function msg_erro_(text);
drop function check_(boolean, text);
drop function como_postgres();
drop function as_(text);
