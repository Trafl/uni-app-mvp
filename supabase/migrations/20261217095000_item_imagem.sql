-- F4.8 (spec 6.8): a imagem do item já existia como itens.midia_id; falta
-- registrá-la em midia_referencias para que midia_visivel() libere o arquivo
-- no Storage conforme a visibilidade do item (NPC oculto => imagem oculta).
-- Ao trocar a mídia, a referência antiga sai; a mídia permanece na biblioteca.
create or replace function sincronizar_referencia_imagem_item()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    delete from midia_referencias
    where origem_tipo = 'item' and origem_id = OLD.id::text;
    return OLD;
  end if;

  if tg_op = 'UPDATE' and OLD.midia_id is distinct from NEW.midia_id then
    delete from midia_referencias
    where origem_tipo = 'item' and origem_id = NEW.id::text;
  end if;

  if NEW.midia_id is not null then
    insert into midia_referencias (midia_id, origem_tipo, origem_id)
    values (NEW.midia_id, 'item', NEW.id::text)
    on conflict do nothing;
  end if;

  return NEW;
end $$;

drop trigger if exists trg_referencia_imagem_item on itens;
create trigger trg_referencia_imagem_item
  after insert or update of midia_id or delete on itens
  for each row execute function sincronizar_referencia_imagem_item();

-- Backfill dos itens que já tinham imagem.
insert into midia_referencias (midia_id, origem_tipo, origem_id)
select midia_id, 'item', id::text
from itens
where midia_id is not null
on conflict do nothing;
