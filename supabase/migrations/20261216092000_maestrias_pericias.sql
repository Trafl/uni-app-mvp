-- Reforma da ficha (spec v1.39, F2R.4): maestrias e perícias estruturadas.
-- O texto antigo em textos_personagem continua existindo, só leitura na interface.

create table maestrias_personagem (
  id                   uuid primary key default gen_random_uuid(),
  personagem_id        uuid not null references personagens(id) on delete cascade,
  nome                 text not null,
  tipo                 text not null default 'aprendizado' check (tipo in ('aprendizado', 'reset')),
  raridade             text not null default 'comum' check (raridade in ('comum', 'rara', 'epica', 'lendaria')),
  nivel                smallint not null default 1 check (nivel between 1 and 5),
  atributo             codigo_atributo not null,
  pontos               integer not null default 0 check (pontos >= 0),
  acoes_extras         smallint not null default 0 check (acoes_extras between 0 and 5),
  efeito_md            text not null default '',
  ordem                integer,
  visivel_ao_jogador   boolean not null default false,
  criado_em            timestamptz not null default now(),
  check (tipo = 'aprendizado' or pontos = 0)
);

create index maestrias_personagem_personagem_idx on maestrias_personagem (personagem_id);
create index maestrias_personagem_attr_idx on maestrias_personagem (personagem_id, atributo);

-- No máximo 5 maestrias por atributo por personagem (spec 5.9).
create or replace function limitar_maestrias_por_atributo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from maestrias_personagem
      where personagem_id = new.personagem_id
        and atributo = new.atributo
        and (tg_op = 'INSERT' or id <> new.id)) >= 5 then
    raise exception 'Máximo de 5 maestrias por atributo';
  end if;
  return new;
end $$;

create trigger limitar_maestrias_por_atributo_trg
  before insert or update of atributo on maestrias_personagem
  for each row execute function limitar_maestrias_por_atributo();

create table pericias_personagem (
  id                   uuid primary key default gen_random_uuid(),
  personagem_id        uuid not null references personagens(id) on delete cascade,
  nome                 text not null,
  nivel                smallint check (nivel is null or nivel between 1 and 5),
  atributo             codigo_atributo,
  efeito_md            text not null default '',
  custo                text not null default '',
  ordem                integer,
  visivel_ao_jogador   boolean not null default false,
  criado_em            timestamptz not null default now()
);

create index pericias_personagem_personagem_idx on pericias_personagem (personagem_id);

alter table maestrias_personagem enable row level security;
alter table pericias_personagem enable row level security;

-- Mesma leitura dos textos: mestre, dono e jogador só nas linhas de NPC
-- marcadas como visíveis. Escrita só por quem pode editar a ficha.
create policy maestrias_ler on maestrias_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador));
create policy maestrias_escrever on maestrias_personagem for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

create policy pericias_ler on pericias_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador));
create policy pericias_escrever on pericias_personagem for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

-- Links: a origem 'maestria' passa a apontar para maestrias_personagem.id.
-- A leitura segue o RLS da tabela de origem (mesma regra dos textos).
drop policy links_ler on links;
create policy links_ler on links for select
  using (eh_mestre()
         or (origem_tipo = 'no'       and exists (select 1 from nos_lore n where n.id = links.origem_id))
         or (origem_tipo = 'entrada'  and exists (select 1 from entradas e where e.id = links.origem_id))
         or (origem_tipo = 'anotacao' and exists (select 1 from textos_personagem t
               where t.personagem_id = links.origem_id and t.tipo = 'anotacoes'))
         or (origem_tipo = 'maestria' and exists (select 1 from maestrias_personagem m
               where m.id = links.origem_id))
         or (origem_tipo = 'guia'     and exists (select 1 from guias_sessao g where g.id = links.origem_id)));

-- Escrita de link pela origem: 'maestria' agora resolve a ficha pela linha.
create or replace function pode_escrever_origem(p_tipo text, p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_mestre() or case p_tipo
    when 'anotacao' then pode_editar_ficha(p_id)
    when 'maestria' then exists (
      select 1 from maestrias_personagem m
      where m.id = p_id and pode_editar_ficha(m.personagem_id))
    when 'entrada' then exists (
      select 1 from entradas e join secoes s on s.id = e.secao_id
      where e.id = p_id and pode_editar_ficha(s.personagem_id))
    else false
  end
$$;
