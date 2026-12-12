-- Testes de login (F1.1, spec 4): só e-mail cadastrado pelo mestre cria usuário.
-- Rodar como postgres, depois das migrações. Tudo fica numa transação e é desfeito no fim.
begin;

create or replace function check_(p_nome text, p_ok boolean) returns void language plpgsql as $$
begin
  if p_ok is true then raise notice 'PASS: %', p_nome;
  else raise notice 'FAIL: %', p_nome; end if;
end $$;

-- Mensagem de erro do SQL dado, ou null se ele rodou sem erro.
create or replace function erro_de(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return null;
exception when others then
  return sqlerrm;
end $$;

insert into usuarios_autorizados (email, papel) values
  ('login-mestre@x.com', 'mestre'), ('login-jog@x.com', 'jogador')
on conflict do nothing;

-- E-mail fora da lista: recusado pelo trigger, e nenhum usuário é criado.
select check_('e-mail fora da lista é recusado ao criar usuário',
  coalesce(erro_de($q$insert into auth.users (id, email) values (gen_random_uuid(), 'estranho@x.com')$q$), '') like '%não autorizado%');
select check_('e-mail fora da lista não aparece em auth.users',
  (select count(*) from auth.users where email = 'estranho@x.com') = 0);

-- E-mail cadastrado: o trigger não recusa. (Se o Supabase real exigir colunas a mais,
-- o erro aparece aqui e não é a recusa da lista.)
select check_('e-mail cadastrado pelo mestre não é recusado',
  coalesce(erro_de($q$insert into auth.users (id, email) values (gen_random_uuid(), 'login-jog@x.com')$q$), '') not like '%não autorizado%');

-- O Google pode devolver o e-mail com maiúsculas: a comparação ignora caixa.
select check_('e-mail cadastrado com maiúsculas do Google não é recusado',
  coalesce(erro_de($q$insert into auth.users (id, email) values (gen_random_uuid(), 'Login-Mestre@X.com')$q$), '') not like '%não autorizado%');

rollback;
select 'FIM DOS TESTES DE LOGIN' as status;
