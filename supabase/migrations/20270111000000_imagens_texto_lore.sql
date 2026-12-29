-- A imagem dentro do texto de um documento da lore (`![x](midia:ID)`) não era registrada
-- em midia_referencias, só a capa ou o ícone (20261220000000). Por isso midia_visivel()
-- negava a imagem ao jogador, mesmo com o documento liberado. Agora o mesmo trigger cuida
-- das duas, e a imagem segue a visibilidade do documento.

-- Ids das imagens citadas num texto, sem repetir.
create function midias_do_texto(p_texto text) returns setof uuid
language sql immutable set search_path = public as $$
  select distinct lower(r.achado[1])::uuid
  from regexp_matches(
    p_texto, 'midia:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})', 'gi') as r(achado)
$$;

create or replace function sincronizar_referencia_imagem_no()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_midias uuid[];
begin
  if tg_op = 'DELETE' then
    delete from midia_referencias
    where origem_tipo = 'no_lore' and origem_id = OLD.id::text;
    return OLD;
  end if;

  -- Só as que existem: o texto pode citar uma imagem já apagada da biblioteca.
  select coalesce(array_agg(m.id), '{}') into v_midias
  from midias m
  where m.id = NEW.midia_id or m.id in (select midias_do_texto(NEW.conteudo_md));

  delete from midia_referencias
  where origem_tipo = 'no_lore' and origem_id = NEW.id::text and midia_id <> all (v_midias);

  insert into midia_referencias (midia_id, origem_tipo, origem_id)
  select id, 'no_lore', NEW.id::text from unnest(v_midias) as id
  on conflict do nothing;

  return NEW;
end $$;

drop trigger if exists trg_referencia_imagem_no on nos_lore;
create trigger trg_referencia_imagem_no
  after insert or update of midia_id, conteudo_md or delete on nos_lore
  for each row execute function sincronizar_referencia_imagem_no();

-- Documentos que já existem.
insert into midia_referencias (midia_id, origem_tipo, origem_id)
select m.id, 'no_lore', n.id::text
from nos_lore n
cross join lateral midias_do_texto(n.conteudo_md) as citada(id)
join midias m on m.id = citada.id
on conflict do nothing;

revoke all on function midias_do_texto(text) from public, anon, authenticated;
grant execute on function midias_do_texto(text) to service_role;
