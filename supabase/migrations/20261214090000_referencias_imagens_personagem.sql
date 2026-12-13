-- Registra em midia_referencias a imagem usada por cada linha de
-- imagens_personagem, para que midia_visivel() libere o arquivo no Storage
-- conforme a visibilidade da ficha (dono/mestre; NPC só se liberado e visível).
-- Ao trocar a mídia, a referência antiga é removida; a mídia permanece na biblioteca.
create or replace function sincronizar_referencia_imagem_personagem()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    delete from midia_referencias
    where origem_tipo = 'imagem_personagem' and origem_id = OLD.id::text;
    return OLD;
  end if;

  if tg_op = 'UPDATE' and OLD.midia_id <> NEW.midia_id then
    delete from midia_referencias
    where midia_id = OLD.midia_id
      and origem_tipo = 'imagem_personagem'
      and origem_id = OLD.id::text;
  end if;

  insert into midia_referencias (midia_id, origem_tipo, origem_id)
  values (NEW.midia_id, 'imagem_personagem', NEW.id::text)
  on conflict do nothing;

  return NEW;
end $$;

drop trigger if exists trg_referencia_imagem_personagem on imagens_personagem;
create trigger trg_referencia_imagem_personagem
  after insert or update of midia_id or delete on imagens_personagem
  for each row execute function sincronizar_referencia_imagem_personagem();

-- Backfill das linhas já existentes.
insert into midia_referencias (midia_id, origem_tipo, origem_id)
select midia_id, 'imagem_personagem', id::text
from imagens_personagem
on conflict do nothing;
