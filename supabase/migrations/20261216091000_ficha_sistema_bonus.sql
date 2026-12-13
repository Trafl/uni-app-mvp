-- Reforma da ficha (spec v1.39, F2R.3): ficha_sistema (nível, resets, classe,
-- bases, valores atuais, sorte, energia) e bonus_ficha (bônus manuais).

create table ficha_sistema (
  personagem_id             uuid primary key references personagens(id) on delete cascade,
  classe_tipo               text not null default 'fisico' check (classe_tipo in ('fisico', 'magico')),
  nivel                     integer not null default 1 check (nivel >= 1),
  resets                    smallint not null default 0 check (resets between 0 and 7),
  hp_base                   integer not null default 0 check (hp_base >= 0),
  estamina_base             integer not null default 0 check (estamina_base >= 0),
  hp_atual                  integer,                 -- nulo = no máximo
  estamina_atual            integer,                 -- nulo = no máximo; pode ser negativa
  pm_atual                  integer check (pm_atual is null or pm_atual >= 0),
  bonus_sorte               smallint not null default 0 check (bonus_sorte between 0 and 6),
  pontos_fisicos_reservados integer not null default 0 check (pontos_fisicos_reservados >= 0),
  nivel_energetico          smallint not null default 0 check (nivel_energetico between 0 and 5),
  categoria_energia         text not null default 'D' check (categoria_energia in ('D', 'C', 'B', 'A', 'S')),
  teto_pm                   integer,                 -- nulo = não informado
  excedente_pm              integer,                 -- nulo = não informado
  pontos_refinamento        integer not null default 0 check (pontos_refinamento >= 0),
  polaridade                text not null default '',
  atualizado_em             timestamptz not null default now()
);

create table bonus_ficha (
  id           uuid primary key default gen_random_uuid(),
  personagem_id uuid not null references personagens(id) on delete cascade,
  campo        text not null check (campo in (
    'hp', 'estamina', 'pm', 'carga', 'velocidade',
    'reducao_fisica', 'reducao_magica', 'acoes_rapidas', 'acoes_turno')),
  valor        numeric(10, 2) not null,
  nota         text not null default '',
  ordem        integer not null default 0,
  criado_em    timestamptz not null default now()
);

create index bonus_ficha_personagem_idx on bonus_ficha (personagem_id);

-- Uma linha de ficha_sistema por personagem, como criar_atributos_base.
create or replace function criar_ficha_sistema() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into ficha_sistema (personagem_id) values (new.id);
  return new;
end $$;

create trigger criar_ficha_sistema_trg
  after insert on personagens
  for each row execute function criar_ficha_sistema();

-- Backfill: toda ficha existente ganha a linha.
insert into ficha_sistema (personagem_id)
select id from personagens
on conflict (personagem_id) do nothing;

alter table ficha_sistema enable row level security;
alter table bonus_ficha enable row level security;

-- Mesma leitura dos atributos: mestre, dono da ficha e jogador com atributos
-- de NPC liberados. Escrita só por quem pode editar a ficha.
create policy sistema_ler on ficha_sistema for select
  using (eh_mestre() or eh_dono(personagem_id)
         or exists (select 1 from personagens p
                    where p.id = ficha_sistema.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));
create policy sistema_editar on ficha_sistema for update
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

create policy bonus_ler on bonus_ficha for select
  using (eh_mestre() or eh_dono(personagem_id)
         or exists (select 1 from personagens p
                    where p.id = bonus_ficha.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));
create policy bonus_escrever on bonus_ficha for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));
