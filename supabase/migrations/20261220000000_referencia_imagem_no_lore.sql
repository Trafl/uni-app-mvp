-- F6.6 (spec 7.9): ícone de pasta e capa de documento usam nos_lore.midia_id.
-- Registrar a mídia em midia_referencias (origem 'no_lore') para que
-- midia_visivel() libere o arquivo no Storage só quando o nó é visível —
-- a imagem de um documento secreto não vaza pela biblioteca.
create or replace function sincronizar_referencia_imagem_no()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    delete from midia_referencias
    where origem_tipo = 'no_lore' and origem_id = OLD.id::text;
    return OLD;
  end if;

  if tg_op = 'UPDATE' and OLD.midia_id is distinct from NEW.midia_id then
    delete from midia_referencias
    where origem_tipo = 'no_lore' and origem_id = NEW.id::text;
  end if;

  if NEW.midia_id is not null then
    insert into midia_referencias (midia_id, origem_tipo, origem_id)
    values (NEW.midia_id, 'no_lore', NEW.id::text)
    on conflict do nothing;
  end if;

  return NEW;
end $$;

drop trigger if exists trg_referencia_imagem_no on nos_lore;
create trigger trg_referencia_imagem_no
  after insert or update of midia_id or delete on nos_lore
  for each row execute function sincronizar_referencia_imagem_no();

-- Backfill dos nós que já tinham imagem.
insert into midia_referencias (midia_id, origem_tipo, origem_id)
select midia_id, 'no_lore', id::text
from nos_lore
where midia_id is not null
on conflict do nothing;
