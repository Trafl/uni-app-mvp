-- F15.1: efeitos de equipamento (decisões do dono de 20/12/2026).
-- Cada equipamento pode ter vários efeitos (alvo, tipo e valor) e, se for arma,
-- o atributo do dano. Só equipamento tem efeito; item comum com efeito vira
-- equipamento. O cálculo fica no app (regras/efeitos.ts): todo efeito entra em
-- cima da base, e os de dano só valem na ação com a arma.

alter table itens add column atributo_dano text;

alter table itens add constraint itens_atributo_dano_check check (
  atributo_dano is null
  or atributo_dano in ('FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR')
);

-- Item comum não tem dado, bônus nem atributo do dano.
alter table itens drop constraint itens_dado_bonus_check;
alter table itens add constraint itens_dado_bonus_check check (
  categoria = 'equipamento'
  or (dado_arma is null and bonus = '' and atributo_dano is null)
);

create table efeitos_item (
  id         uuid primary key default gen_random_uuid(),
  item_id    text not null references itens(id) on delete cascade,
  -- Atributo (FOR..CAR), passivo (os campos de bonus_ficha) ou o dano da arma.
  alvo       text not null check (alvo in (
    'FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR',
    'hp', 'estamina', 'pm', 'carga', 'velocidade',
    'reducao_fisica', 'reducao_magica', 'acoes_rapidas', 'acoes_turno',
    'dano'
  )),
  -- fixo: soma o valor na base; percentual: valor% da base.
  tipo       text not null check (tipo in ('fixo', 'percentual')),
  valor      numeric(12, 2) not null check (valor <> 0),
  ordem      int not null default 0,
  criado_em  timestamptz not null default now()
);

create index efeitos_item_item_idx on efeitos_item (item_id, ordem);

-- Só equipamento tem efeito.
create or replace function validar_efeito_equipamento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from itens where id = new.item_id and categoria = 'equipamento') then
    raise exception 'Só equipamento tem efeito. Mude o item para equipamento antes.';
  end if;
  return new;
end $$;

create trigger validar_efeito_equipamento_trg
  before insert or update on efeitos_item
  for each row execute function validar_efeito_equipamento();

-- Equipamento com efeitos não volta a ser item comum (os efeitos sumiriam).
create or replace function validar_categoria_com_efeitos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.categoria <> 'equipamento' and exists (select 1 from efeitos_item where item_id = new.id) then
    raise exception 'Este equipamento tem efeitos. Apague os efeitos antes de mudar para item.';
  end if;
  return new;
end $$;

create trigger validar_categoria_com_efeitos_trg
  before update of categoria on itens
  for each row execute function validar_categoria_com_efeitos();

-- RLS: a mesma do item. Quem lê o item lê os efeitos; quem edita o item edita
-- os efeitos. A subconsulta em itens passa pela RLS de itens (security invoker).
alter table efeitos_item enable row level security;

create policy efeitos_item_ler on efeitos_item for select
  using (exists (select 1 from itens i where i.id = item_id));

create policy efeitos_item_criar on efeitos_item for insert
  with check (exists (
    select 1 from itens i
    where i.id = item_id and (eh_mestre() or (i.personagem_id is not null and pode_editar_ficha(i.personagem_id)))
  ));

create policy efeitos_item_editar on efeitos_item for update
  using (exists (
    select 1 from itens i
    where i.id = item_id and (eh_mestre() or pode_editar_ficha(i.personagem_id))
  ))
  with check (exists (
    select 1 from itens i
    where i.id = item_id and (eh_mestre() or pode_editar_ficha(i.personagem_id))
  ));

create policy efeitos_item_apagar on efeitos_item for delete
  using (exists (
    select 1 from itens i
    where i.id = item_id and (eh_mestre() or pode_editar_ficha(i.personagem_id))
  ));

grant select, insert, update, delete on efeitos_item to authenticated;
