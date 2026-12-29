-- F19.2: a Biblioteca também é do jogador, e ele vê os mesmos dois medidores de espaço
-- (dono, 29/12/2026). Onde cada imagem é usada e apagar continuam só do mestre, e as
-- imagens que cada um vê seguem a política midias_ler, que não muda.

create or replace function espaco_usado_storage() returns bigint
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from usuarios_autorizados u where u.email = email_atual()) then
    raise exception 'Sem permissão para consultar o espaço usado';
  end if;
  return (select coalesce(sum((o.metadata->>'size')::bigint), 0) from storage.objects o);
end $$;

create or replace function espaco_usado_banco() returns bigint
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from usuarios_autorizados u where u.email = email_atual()) then
    raise exception 'Sem permissão para consultar o espaço usado';
  end if;
  return pg_database_size(current_database());
end $$;
