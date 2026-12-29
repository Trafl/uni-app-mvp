-- F20.1: facções da campanha (dono, 29/12/2026; spec 7.11). O mestre cria a facção e liga a
-- ela documentos da lore, NPCs e PCs. O jogador só recebe a facção que tem algo que ele já
-- pode ver, com ligação não secreta: nome, contagem e lista saem destas regras, e não da tela.
-- Não confundir com ficha_sistema.faccao, que é a Ascensão (Solar ou Lunar) da ficha.

create table faccoes (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null check (btrim(nome) <> '' and char_length(nome) <= 60),
  -- O código fica como o mestre escolheu; clarear a cor escura é só do desenho.
  cor       text not null check (cor ~ '^#[0-9a-fA-F]{6}$'),
  descricao text not null default '',
  -- Ícone opcional: apagar a imagem só tira o ícone.
  midia_id  uuid references midias (id) on delete set null,
  criado_em timestamptz not null default now()
);
create index faccoes_midia_idx on faccoes (midia_id);

create table faccao_ligacoes (
  id            uuid primary key default gen_random_uuid(),
  faccao_id     uuid not null references faccoes (id) on delete cascade,
  no_id         uuid references nos_lore (id) on delete cascade,
  personagem_id uuid references personagens (id) on delete cascade,
  secreta       boolean not null default false,
  criado_em     timestamptz not null default now(),
  check (num_nonnulls(no_id, personagem_id) = 1),
  unique (faccao_id, no_id),
  unique (faccao_id, personagem_id)
);
create index faccao_ligacoes_no_idx on faccao_ligacoes (no_id);
create index faccao_ligacoes_personagem_idx on faccao_ligacoes (personagem_id);

create function validar_ligacao_faccao() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.no_id is not null
     and not exists (select 1 from nos_lore where id = new.no_id and tipo = 'documento') then
    raise exception 'Só documentos da lore entram numa facção';
  end if;
  return new;
end $$;
create trigger faccao_ligacoes_validar before insert or update of no_id on faccao_ligacoes
  for each row execute function validar_ligacao_faccao();

-- ---------- quem vê ----------

-- Como no_liberado_para_mim, mas só pelo PC ativo: a facção acompanha a ficha de agora, como a
-- aba Conhecimentos, e não a de um personagem morto.
create function no_liberado_para_ficha_ativa(p_no uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with recursive ancestrais as (
    select n.id, n.pai_id from nos_lore n where n.id = p_no
    union
    select n.id, n.pai_id from nos_lore n join ancestrais a on n.id = a.pai_id
  )
  select exists (
    select 1
    from ancestrais a
    join liberacoes_lore l on l.no_id = a.id
    join personagens p on p.id = l.personagem_id
    where p.tipo = 'PC' and p.ativo and p.dono_email = email_atual()
      and (a.id = p_no or l.modo = 'recursivo'))
$$;

-- PC todos veem; NPC, só o liberado. O familiar não liberado não conta, nem para quem o tem.
create function personagem_aparece_em_faccao(p_personagem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personagens p
    where p.id = p_personagem and (p.tipo = 'PC' or p.liberado_ao_jogador))
    and exists (select 1 from usuarios_autorizados u where u.email = email_atual())
$$;

revoke all on function no_liberado_para_ficha_ativa(uuid) from public, anon;
revoke all on function personagem_aparece_em_faccao(uuid) from public, anon;
grant execute on function no_liberado_para_ficha_ativa(uuid) to authenticated, service_role;
grant execute on function personagem_aparece_em_faccao(uuid) to authenticated, service_role;

alter table faccoes enable row level security;
alter table faccao_ligacoes enable row level security;
revoke all on faccoes, faccao_ligacoes from anon;
grant select, insert, update, delete on faccoes, faccao_ligacoes to authenticated, service_role;

create policy faccao_ligacoes_mestre on faccao_ligacoes for all to authenticated
  using (eh_mestre()) with check (eh_mestre());
create policy faccao_ligacoes_ler on faccao_ligacoes for select to authenticated
  using (not secreta
         and (no_liberado_para_ficha_ativa(no_id) or personagem_aparece_em_faccao(personagem_id)));

create policy faccoes_mestre on faccoes for all to authenticated
  using (eh_mestre()) with check (eh_mestre());
-- A subconsulta passa pela regra das ligações: sem nenhuma visível, a facção não existe.
create policy faccoes_ler on faccoes for select to authenticated
  using (exists (select 1 from faccao_ligacoes l where l.faccao_id = faccoes.id));

-- ---------- ícone ----------

-- O ícone segue a facção. Ele não entra em midia_referencias, que todos leem: lá, uma linha
-- por facção contaria ao jogador quantas ainda estão escondidas.
create or replace function midia_visivel(p_midia uuid) returns boolean
language sql stable as $$
  select eh_mestre() or exists (
    select 1 from midia_referencias r
    where r.midia_id = p_midia and (
         (r.origem_tipo = 'imagem_personagem' and exists (select 1 from imagens_personagem i where i.id::text = r.origem_id))
      or (r.origem_tipo = 'item'              and exists (select 1 from itens i where i.id = r.origem_id))
      or (r.origem_tipo = 'no_lore'           and exists (select 1 from nos_lore n where n.id::text = r.origem_id))
      or (r.origem_tipo = 'entrada'           and exists (select 1 from entradas e where e.id::text = r.origem_id))
      or (r.origem_tipo = 'anotacao'          and exists (select 1 from textos_personagem t where t.personagem_id::text = r.origem_id and t.tipo = 'anotacoes'))
      or (r.origem_tipo = 'guia'              and exists (select 1 from guias_sessao g where g.id::text = r.origem_id))
      or (r.origem_tipo = 'conhecimento'      and exists (select 1 from conhecimentos c where c.id::text = r.origem_id))
    ))
    or exists (select 1 from faccoes f where f.midia_id = p_midia)
$$;

-- A Biblioteca do mestre mostra a facção entre os lugares que usam a imagem.
create or replace function usos_das_imagens()
returns table (midia_id uuid, usos jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre vê onde as imagens são usadas';
  end if;
  return query
  with textos (origem, origem_id, nome, dono, texto) as (
    select 'lore', n.id::text, n.titulo, null::text, n.conteudo_md from nos_lore n
    union all
    select 'guia', g.id::text, g.titulo, null, g.conteudo_md from guias_sessao g
    union all
    select 'guia', g.id::text, g.titulo, null, s.conteudo_md
    from guia_secoes s join guias_sessao g on g.id = s.guia_id
    union all
    select 'guia', g.id::text, g.titulo, null, i.texto
    from guia_itens i
    join guia_secoes s on s.id = i.secao_id
    join guias_sessao g on g.id = s.guia_id
    union all
    select 'item', i.id, i.nome, null, i.descricao_md from itens i
    union all
    select 'entrada', e.id::text, e.titulo, p.nome, e.descricao_md
    from entradas e join secoes s on s.id = e.secao_id join personagens p on p.id = s.personagem_id
    union all
    select 'conhecimento', c.id::text, c.titulo, p.nome, c.conteudo_md
    from conhecimentos c join personagens p on p.id = c.personagem_id
    union all
    select t.tipo, t.personagem_id::text, p.nome, null, t.texto_md
    from textos_personagem t join personagens p on p.id = t.personagem_id
    union all
    select 'pericias', x.personagem_id::text, p.nome, null, x.efeito_md
    from pericias_personagem x join personagens p on p.id = x.personagem_id
    union all
    select 'maestrias', x.personagem_id::text, p.nome, null, x.efeito_md
    from maestrias_personagem x join personagens p on p.id = x.personagem_id
    union all
    select 'notas', n.personagem_id::text, p.nome, null, n.texto_md
    from notas_mestre n join personagens p on p.id = n.personagem_id
  ),
  -- union (e não union all): tira as repetições do mesmo lugar.
  lugares (midia, origem, origem_id, nome, dono) as (
    select i.midia_id, i.papel, i.personagem_id::text, p.nome, null::text
    from imagens_personagem i join personagens p on p.id = i.personagem_id
    union
    select i.midia_id, 'item', i.id, i.nome, null from itens i where i.midia_id is not null
    union
    select n.midia_id, 'lore', n.id::text, n.titulo, null from nos_lore n where n.midia_id is not null
    union
    select f.midia_id, 'faccao', f.id::text, f.nome, null from faccoes f where f.midia_id is not null
    union
    select lower(r.achado[1])::uuid, t.origem, t.origem_id, t.nome, t.dono
    from textos t
    cross join lateral regexp_matches(
      t.texto, 'midia:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})', 'gi') as r(achado)
  )
  select l.midia,
         jsonb_agg(jsonb_build_object('origem', l.origem, 'nome', l.nome, 'dono', l.dono)
                   order by l.origem, l.nome, l.origem_id)
  from lugares l
  join midias m on m.id = l.midia
  group by l.midia
  order by l.midia;
end $$;
