-- Suíte da segunda entrega dos familiares (F17.10): o aviso no celular e as cores de
-- energia do familiar. Rodar como postgres no Supabase local. Reexecutável: tudo numa
-- transação desfeita no fim. Casos: só o dono do PC ligado recebe, e só com a chave
-- ligada; passar o vínculo muda quem recebe; vínculo com NPC, desfeito ou com PC morto
-- não avisa; só o mestre pede os nomes; o jogador vê as cores do familiar e não as
-- muda; passar ou desfazer o vínculo não apaga as cores.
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

-- O erro precisa ser o esperado, e não outro qualquer.
create or replace function t_erro_com(p_sql text, p_trecho text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return position(p_trecho in sqlerrm) > 0;
end $$;

begin;
-- Id curto das fixtures: f_(1) = a1710001-...
create or replace function f_(n integer) returns uuid language sql immutable as $$
  select ('a171' || lpad(n::text, 4, '0') || '-0000-4000-8000-000000000000')::uuid
$$;

select como_postgres();
insert into usuarios_autorizados (email, papel) values
  ('f1710.mestre@exemplo.com', 'mestre'),
  ('f1710.dona@exemplo.com', 'jogador'),
  ('f1710.outra@exemplo.com', 'jogador'),
  ('f1710.ligado@exemplo.com', 'jogador');
-- A dona tem dois aparelhos.
insert into inscricoes_push (usuario_email, endpoint, chave_p256dh, chave_auth)
select e, 'https://f1710.exemplo.com/' || n, 'p', 'a' from (values
  ('f1710.mestre@exemplo.com', 'mestre'), ('f1710.dona@exemplo.com', 'dona-1'),
  ('f1710.dona@exemplo.com', 'dona-2'), ('f1710.outra@exemplo.com', 'outra'),
  ('f1710.ligado@exemplo.com', 'ligado')) v(e, n);

-- 1 Trafal (PC da dona)   2 Lyra (PC da outra)   3 Kael (PC do ligado)
-- 4 Brasa e 5 Fagulha (NPCs não liberados)       6 Mirela (NPC)
insert into personagens (id, tipo, nome, dono_email) values
  (f_(1), 'PC',  'Trafal F1710',  'f1710.dona@exemplo.com'),
  (f_(2), 'PC',  'Lyra F1710',    'f1710.outra@exemplo.com'),
  (f_(3), 'PC',  'Kael F1710',    'f1710.ligado@exemplo.com'),
  (f_(4), 'NPC', 'Brasa F1710',   null),
  (f_(5), 'NPC', 'Fagulha F1710', null),
  (f_(6), 'NPC', 'Mirela F1710',  null);

-- Quem recebe o aviso de um familiar, como o servidor vê.
create or replace function recebem_(p uuid) returns text language sql as $$
  select coalesce(string_agg(replace(endpoint, 'https://f1710.exemplo.com/', ''), ' ' order by endpoint), '')
  from destinatarios_push('familiar', p_familiar => p)
$$;
create or replace function cores_(p uuid) returns text language sql as $$
  select concat_ws(' ', cor_nucleo, cor_bracos, cor_brilho) from ficha_sistema where personagem_id = p
$$;

-- ---------- quem recebe ----------
select check_(recebem_(f_(4)) = '', 'sem vínculo, ninguém recebe');
select as_('f1710.mestre@exemplo.com');
select ligar_familiar(f_(4), f_(1), 5, 'Pacto secreto');
select check_((select (familiar, personagem) = ('Brasa F1710', 'Trafal F1710') from aviso_de_familiar(f_(4))),
  'o mestre recebe os dois nomes para o aviso');
select check_((select array_agg(k order by k) = array['familiar', 'personagem']
  from aviso_de_familiar(f_(4)) a, jsonb_object_keys(to_jsonb(a)) k), 'e mais nada: nem a nota, nem o e-mail');
select como_postgres();
select check_(recebem_(f_(4)) = 'dona-1 dona-2', 'só a dona do PC recebe, em todos os aparelhos dela');

select as_('f1710.mestre@exemplo.com');
select ligar_familiar(f_(4), f_(2), 5);
select como_postgres();
select check_(recebem_(f_(4)) = 'outra', 'passado o vínculo, recebe a nova dona, e não a antiga');

select as_('f1710.mestre@exemplo.com');
select ligar_familiar(f_(5), f_(4), 5);
select check_(not exists (select 1 from aviso_de_familiar(f_(5))), 'familiar de NPC: não há a quem avisar');
select como_postgres();
select check_(recebem_(f_(5)) = '', 'nem o jogador de quem o NPC é familiar recebe');

select as_('f1710.mestre@exemplo.com');
select ligar_familiar(f_(3), f_(1), 5);
select como_postgres();
select check_(recebem_(f_(3)) = 'dona-1 dona-2', 'PC ligado: recebe a dona do outro PC, e não o jogador dele');

select as_('f1710.mestre@exemplo.com');
update personagens set ativo = false where id = f_(1);
select check_(not exists (select 1 from aviso_de_familiar(f_(3))), 'PC morto: não há a quem avisar');
select como_postgres();
select check_(recebem_(f_(3)) = '', 'e ninguém recebe');

select as_('f1710.mestre@exemplo.com');
update personagens set ativo = true where id = f_(1);
select desfazer_vinculo(f_(3));
select check_(not exists (select 1 from aviso_de_familiar(f_(3))), 'vínculo desfeito antes do envio: nada a avisar');
select como_postgres();
select check_(recebem_(f_(3)) = '', 'e a dona não recebe mais');
select check_(recebem_(null) = '', 'sem dizer o familiar, ninguém recebe');

-- ---------- a chave do assunto ----------
select as_('f1710.outra@exemplo.com');
insert into preferencias_usuario (email) values ('f1710.outra@exemplo.com');
select check_((select notificacoes_familiar from preferencias_usuario), 'a chave nasce ligada');
update preferencias_usuario set notificacoes_familiar = false where email = 'f1710.outra@exemplo.com';
select como_postgres();
select check_(recebem_(f_(4)) = '', 'quem desligou o assunto não recebe');
select check_(exists (select 1 from destinatarios_push('sessao') where endpoint like 'https://f1710%/outra'),
  'e continua recebendo os outros');
select as_('f1710.dona@exemplo.com');
update preferencias_usuario set notificacoes_familiar = true where email = 'f1710.outra@exemplo.com';
select como_postgres();
select check_(recebem_(f_(4)) = '', 'jogador não liga a chave de outro');
select check_((select count(*) = 4 from destinatarios_push('chat', 'f1710.mestre@exemplo.com')
  where endpoint like 'https://f1710%'), 'o chat segue como antes');

-- ---------- permissões ----------
select as_('f1710.outra@exemplo.com');
select check_(t_erro_com($q$select * from aviso_de_familiar(f_(4))$q$, 'Somente o mestre'),
  'nem a dona do PC dispara o aviso');
select check_(t_erro_com($q$select * from destinatarios_push('familiar', null, f_(4))$q$, 'permission denied'),
  'jogador não lista os aparelhos');
select as_('f1710.mestre@exemplo.com');
select check_(t_erro_com($q$select * from destinatarios_push('familiar', null, f_(4))$q$, 'permission denied'),
  'nem o mestre');
select como_postgres();
select check_(not has_function_privilege('anon', 'aviso_de_familiar(uuid)', 'execute')
  and not has_function_privilege('anon', 'destinatarios_push(text, text, uuid)', 'execute')
  and has_function_privilege('service_role', 'destinatarios_push(text, text, uuid)', 'execute'),
  'quem não entrou não chama nada; o servidor chama');
select check_((select count(*) = 1 from pg_proc where proname = 'destinatarios_push'),
  'uma versão só da função: a chamada antiga, sem o familiar, não fica ambígua');

-- ---------- cores de energia do familiar ----------
select as_('f1710.mestre@exemplo.com');
update ficha_sistema set cor_nucleo = '#7BD389', cor_bracos = '#4FC3F7', cor_brilho = '#FFD27A' where personagem_id = f_(4);
select check_(cores_(f_(4)) = '#7BD389 #4FC3F7 #FFD27A', 'o mestre escolhe as cores do familiar');
select check_(cores_(f_(2)) = '', 'e as do personagem a quem ele está ligado não mudam');
select as_('f1710.outra@exemplo.com');
select check_(cores_(f_(4)) = '#7BD389 #4FC3F7 #FFD27A', 'a jogadora vê as cores do familiar do PC dela');
update ficha_sistema set cor_nucleo = '#000000' where personagem_id = f_(4);
select check_(cores_(f_(4)) = '#7BD389 #4FC3F7 #FFD27A', 'e não as muda');
select as_('f1710.dona@exemplo.com');
select check_(cores_(f_(4)) is null, 'outra jogadora nem lê');
select as_('f1710.mestre@exemplo.com');
select ligar_familiar(f_(4), f_(1), 5);
select check_(cores_(f_(4)) = '#7BD389 #4FC3F7 #FFD27A', 'passar o vínculo não mexe nas cores');
select desfazer_vinculo(f_(4));
select check_(cores_(f_(4)) = '#7BD389 #4FC3F7 #FFD27A', 'desfazer também não: são do familiar');
select ligar_familiar(f_(3), f_(1), 5);
select as_('f1710.ligado@exemplo.com');
update ficha_sistema set cor_nucleo = '#E5486B' where personagem_id = f_(3);
select check_(cores_(f_(3)) = '#E5486B', 'PC ligado: o jogador dele continua escolhendo as cores');
select como_postgres();
rollback;
