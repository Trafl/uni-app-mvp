-- =====================================================================
-- SCHEMA COMPLETO - App da Campanha de RPG (MVP), acompanha spec v1.35
--
-- STATUS: executado em Postgres 16 com stubs de auth, storage e realtime (ver
-- testes_schema_v1.26.sql, que roda os testes de permissão). Falta rodar no
-- Supabase real, com o Auth do Google e o Storage de verdade.
--
-- REGRAS DE DESENHO
--  1. O RLS filtra LINHAS, não campos. O que é oculto ao jogador fica em
--     linha/tabela separada do que é visível (cabeçalho em linhas, textos de
--     anotações, maestrias e perícias, e imagens em tabelas próprias).
--  2. Permissões ficam no banco. A interface só esconde o que o banco já bloqueia.
--  3. Funções SECURITY DEFINER evitam recursão de RLS e checam a permissão
--     explicitamente. Funções SECURITY INVOKER deixam o RLS das tabelas decidir.
--  4. Ordem do arquivo: tipos e tabelas -> funções -> triggers -> RLS ->
--     Realtime e Storage -> RPC (funções de operação).
--  5. Imagens nunca são apagadas automaticamente. Apagar é ação manual do mestre.
--  6. Ficha de PC arquivada (ativo = falso) é só leitura para o jogador.
--  7. O mestre é o administrador: eh_mestre() libera tudo que a spec diz.
-- =====================================================================


-- =====================================================================
-- 1. TIPOS E TABELAS
-- =====================================================================

create type papel_usuario as enum ('mestre', 'jogador');
create type tipo_personagem as enum ('PC', 'NPC');
create type tipo_no_lore as enum ('pasta', 'documento');
create type modo_liberacao as enum ('recursivo', 'so_no');
create type codigo_atributo as enum ('FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR', 'ENE');

-- E-mails autorizados. Login só para quem está aqui (seção 4).
create table usuarios_autorizados (
  email      text primary key check (email = lower(email)),
  papel      papel_usuario not null,
  criado_em  timestamptz not null default now()
);

create table preferencias_usuario (
  email                text primary key references usuarios_autorizados(email) on delete cascade,
  notificacoes_chat    boolean not null default true
);

-- Parâmetros da mesa (uma linha só).
create table configuracao_mesa (
  id              int primary key default 1 check (id = 1),
  fator_extremo   numeric not null default 3 check (fator_extremo > 1),     -- 3 vezes = extremo (5.8)
  atualizado_em   timestamptz not null default now()
);
insert into configuracao_mesa (id) values (1);

-- Mídias (imagens). Todas ficam aqui. Caminho interno no Storage; nunca URL.
-- Limite de 15 MB por arquivo (decisão 19).
create table midias (
  id                        uuid primary key default gen_random_uuid(),
  caminho_storage           text not null unique check (caminho_storage like 'midias/%'),
  hash_conteudo             text not null unique,
  largura                   int not null check (largura between 1 and 1600),
  altura                    int not null check (altura between 1 and 1600),
  bytes                     int not null check (bytes between 1 and 15728640),
  nome                      text not null,
  etiquetas                 text[] not null check (cardinality(etiquetas) >= 1),  -- obrigatórias (decisão 44)
  tipo                      text not null check (tipo in ('pixel_art', 'ilustracao', 'retrato')),
  pixel_art_compartilhada   boolean not null default false,   -- aparece na Biblioteca do seletor, para todos
  enviado_por               text references usuarios_autorizados(email),
  enviado_em                timestamptz not null default now()
);

-- Personagens: só IDENTIDADE. Quem lê esta tabela vê PCs e NPCs liberados.
create table personagens (
  id                             uuid primary key default gen_random_uuid(),
  tipo                           tipo_personagem not null,
  nome                           text not null,
  dono_email                     text references usuarios_autorizados(email),
  liberado_ao_jogador            boolean not null default false,   -- NPC: libera o nome
  nivel_ameaca_liberado          boolean not null default false,   -- NPC: libera a cor de ameaça
  atributos_liberados_ao_jogador boolean not null default false,   -- NPC: libera os atributos
  ativo                          boolean not null default true,    -- PC: um ativo por jogador; morte arquiva (só o mestre)
  criado_em                      timestamptz not null default now(),
  constraint pc_tem_dono check ((tipo = 'PC') = (dono_email is not null)),
  constraint pc_sem_liberacao check (
    tipo = 'NPC' or (liberado_ao_jogador = false and nivel_ameaca_liberado = false and atributos_liberados_ao_jogador = false))
);
create unique index pc_ativo_unico on personagens (dono_email) where tipo = 'PC' and ativo;

-- Atributos base (5.8): sempre os nove, em toda ficha. Linhas criadas por trigger.
-- Dado é texto livre (decisão 78): pode ser D3 até D100, ou outro.
create table atributos_personagem (
  personagem_id     uuid not null references personagens(id) on delete cascade,
  codigo            codigo_atributo not null,
  valor             integer not null default 0,                  -- pode ser zero ou negativo
  dado              text not null default '' check (char_length(dado) <= 20),
  destaque          boolean not null default false,              -- marcação manual para destacar no front (5.8)
  primary key (personagem_id, codigo)
);

-- Textos da ficha em markdown (5.3 e 5.9). Uma linha por tipo e por personagem:
--   'anotacoes': anotações livres. 'maestrias' e 'pericias': blocos de texto (sem efeito mecânico no MVP).
-- NPC: visível ao jogador só se marcado (trigger validar_texto_personagem).
create table textos_personagem (
  personagem_id       uuid not null references personagens(id) on delete cascade,
  tipo                text not null check (tipo in ('anotacoes', 'maestrias', 'pericias')),
  texto_md            text not null default '',
  visivel_ao_jogador  boolean not null default false,
  atualizado_em       timestamptz not null default now(),
  primary key (personagem_id, tipo)
);

-- Imagens de ficha (ícone e retrato). Visibilidade própria (NPC).
create table imagens_personagem (
  id                  uuid primary key default gen_random_uuid(),
  personagem_id       uuid not null references personagens(id) on delete cascade,
  papel               text not null check (papel in ('icone', 'retrato')),
  midia_id            uuid not null references midias(id),
  visivel_ao_jogador  boolean not null default false,
  unique (personagem_id, papel)
);

-- Cabeçalho: um campo por linha, para esconder campo a campo. Sem atributos base.
create table campos_cabecalho (
  id                  uuid primary key default gen_random_uuid(),
  personagem_id       uuid not null references personagens(id) on delete cascade,
  chave               text not null,
  valor               text,
  ordem               int not null default 0,
  visivel_ao_jogador  boolean not null default false   -- só NPC
);

create table secoes (
  id                  uuid primary key default gen_random_uuid(),
  personagem_id       uuid not null references personagens(id) on delete cascade,
  nome                text not null,
  ordem               int not null default 0,
  visivel_ao_jogador  boolean not null default false     -- só NPC
);

-- Entradas: campos em JSON (validação no código). Visibilidade herdada da seção.
create table entradas (
  id             uuid primary key default gen_random_uuid(),
  secao_id       uuid not null references secoes(id) on delete cascade,
  titulo         text not null,
  campos         jsonb not null default '[]'::jsonb,
  descricao_md   text not null default '',
  ordem          int not null default 0
);

-- Itens. personagem_id nulo = armazém.
-- on delete restrict: apagar um PC com itens é bloqueado, para os itens não sumirem.
create table itens (
  id                  text primary key check (id ~ '^[A-Za-z0-9]{10}$'),
  nome                text not null,
  descricao_md        text not null default '',
  personagem_id       uuid references personagens(id) on delete restrict,
  ativo               boolean not null default true,
  visivel_ao_jogador  boolean not null default false,   -- só itens de NPC
  midia_id            uuid references midias(id),
  criado_em           timestamptz not null default now()
);

-- Lore: árvore de pastas e documentos.
-- pai_id sem "on delete cascade": apagar pasta passa pela função apagar_pasta.
create table nos_lore (
  id              uuid primary key default gen_random_uuid(),
  pai_id          uuid references nos_lore(id) on delete no action,
  tipo            tipo_no_lore not null,
  titulo          text not null,
  conteudo_md     text not null default '',
  ordem           int not null default 0,
  midia_id        uuid references midias(id),          -- ícone (pasta) ou capa (documento)
  ano_mundo       integer,                             -- pasta: data opcional; documento: linha do tempo
  texto_data      text,
  posicao_ano     numeric,
  criado_em       timestamptz not null default now(),
  check (tipo = 'pasta' or pai_id is not null),         -- documento sempre dentro de pasta
  check (ano_mundo is not null or posicao_ano is null)
);
create index nos_lore_pai_idx on nos_lore (pai_id);
create index nos_lore_tempo_idx on nos_lore (ano_mundo, posicao_ano);

-- Liberações de lore por ficha de PC (allowlist de IDs de fichas, decisão 79).
create table liberacoes_lore (
  no_id         uuid not null references nos_lore(id) on delete cascade,
  personagem_id uuid not null references personagens(id) on delete cascade,
  modo          modo_liberacao not null,
  primary key (no_id, personagem_id)
);

-- Links entre textos e destinos. Origem: nó, entrada, anotação, maestria ou guia.
-- Para anotação e maestria, origem_id é o id do personagem (o tipo está em origem_tipo).
-- Destino: nó, personagem ou item. A visibilidade de cada link segue a origem (ver RLS).
create table links (
  origem_tipo   text not null check (origem_tipo in ('no', 'entrada', 'anotacao', 'maestria', 'guia')),
  origem_id     uuid not null,
  destino_tipo  text not null check (destino_tipo in ('no', 'personagem', 'item')),
  destino_id    text not null,
  primary key (origem_tipo, origem_id, destino_tipo, destino_id)
);
create index links_destino_idx on links (destino_tipo, destino_id);

-- Conhecimentos criados pelo jogador (liberados vêm de liberacoes_lore).
create table conhecimentos (
  id              uuid primary key default gen_random_uuid(),
  personagem_id   uuid not null references personagens(id) on delete cascade,
  titulo          text not null,
  conteudo_md     text not null default '',
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

-- Relações: ficha -> alvo (NPC ou PC).
create table relacoes (
  id              uuid primary key default gen_random_uuid(),
  personagem_id   uuid not null references personagens(id) on delete cascade,
  alvo_id         uuid not null references personagens(id) on delete cascade,
  afinidade       smallint not null check (afinidade between 1 and 10),
  nota_curta      text,
  unique (personagem_id, alvo_id),
  check (personagem_id <> alvo_id)
);

-- Notas do mestre: só o mestre lê e escreve.
create table notas_mestre (
  personagem_id   uuid primary key references personagens(id) on delete cascade,
  texto_md        text not null default ''
);

create table guias_sessao (
  id              uuid primary key default gen_random_uuid(),
  titulo          text not null,
  data            date not null,
  conteudo_md     text not null default '',
  criado_em       timestamptz not null default now()
);

-- Atalhos de referência do sistema (aba Sistema de jogo, 5.5).
create table atalhos_sistema (
  id                uuid primary key default gen_random_uuid(),
  nome              text not null,
  link              text,
  texto_referencia  text,
  ordem             int not null default 0
);

-- PDFs do sistema de jogo (aba Sistema de jogo, 5.5). Ficam em pasta própria do Storage
-- ('sistema/...'), separada da biblioteca de pixel art (decisão 83). Limite de 15 MB.
create table pdfs_sistema (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null,
  caminho_storage text not null unique check (caminho_storage like 'sistema/%'),
  bytes           integer not null check (bytes between 1 and 15728640),
  ordem           int not null default 0,
  enviado_em      timestamptz not null default now()
);

-- Pendências que esperam decisão do mestre. Hoje: itens de PC arquivado (6.9).
-- Ao contrário dos avisos em tempo real, esta fica guardada até o mestre decidir.
create table pendencias_mestre (
  id              uuid primary key default gen_random_uuid(),
  tipo            text not null check (tipo in ('itens_pc_arquivado')),
  personagem_id   uuid not null references personagens(id) on delete cascade,
  decisao         text check (decisao in ('retirar', 'deixar')),
  criado_em       timestamptz not null default now(),
  resolvido_em    timestamptz,
  check ((resolvido_em is null) = (decisao is null))
);
-- Só uma pendência aberta de cada tipo por personagem.
create unique index pendencia_aberta_unica on pendencias_mestre (personagem_id, tipo)
  where resolvido_em is null;

-- Versões da ficha: SOMENTE TEXTO (sem imagens). Máximo de 5 por ficha (trigger).
create table fichas_versoes (
  id              uuid primary key default gen_random_uuid(),
  personagem_id   uuid not null references personagens(id) on delete cascade,
  nome            text,
  criado_em       timestamptz not null default now(),
  conteudo        jsonb not null
);
create index fichas_versoes_idx on fichas_versoes (personagem_id, criado_em desc);

-- Referências de mídia: dizem quais conteúdos usam cada imagem (para visibilidade).
-- Não há exclusão automática: imagem sem referência continua na biblioteca.
create table midia_referencias (
  midia_id      uuid not null references midias(id) on delete cascade,
  origem_tipo   text not null check (origem_tipo in (
                  'imagem_personagem', 'item', 'no_lore', 'entrada', 'anotacao',
                  'guia', 'conhecimento')),
  origem_id     text not null,
  primary key (midia_id, origem_tipo, origem_id)
);

create table inscricoes_push (
  id              uuid primary key default gen_random_uuid(),
  usuario_email   text not null references usuarios_autorizados(email) on delete cascade,
  endpoint        text not null unique,
  chave_p256dh    text not null,
  chave_auth      text not null,
  criado_em       timestamptz not null default now()
);


-- =====================================================================
-- 2. FUNÇÕES AUXILIARES
-- =====================================================================

-- E-mail de quem está logado (vem do token do Google).
create or replace function email_atual() returns text
language sql stable as $$
  select lower(auth.jwt() ->> 'email')
$$;

-- Definer: a tabela de autorizados tem RLS restrito.
create or replace function eh_mestre() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select u.papel = 'mestre' from usuarios_autorizados u where u.email = email_atual()),
    false)
$$;

-- Dono de um PC (NPC nunca tem dono). Não checa se a ficha está ativa.
create or replace function eh_dono(p_personagem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personagens p
    where p.id = p_personagem and p.tipo = 'PC' and p.dono_email = email_atual())
$$;

-- PC ativo (não arquivado).
create or replace function pc_ativo(p_personagem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personagens p
    where p.id = p_personagem and p.tipo = 'PC' and p.ativo)
$$;

-- Quem pode escrever na ficha: o mestre em qualquer ficha, e o dono só se o PC estiver ativo.
-- Ficha arquivada é só leitura para o jogador (decisão 89).
create or replace function pode_editar_ficha(p_personagem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_mestre() or (eh_dono(p_personagem) and pc_ativo(p_personagem))
$$;

-- NPC liberado ao jogador (o nome aparece; o resto depende de flags).
create or replace function npc_liberado(p_personagem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personagens p
    where p.id = p_personagem and p.tipo = 'NPC' and p.liberado_ao_jogador)
$$;

-- Um nó está liberado para alguma ficha de PC do usuário?
-- Sobe pelos ancestrais: liberação recursiva cobre filhos, inclusive os criados depois.
create or replace function no_liberado_para_mim(p_no uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with recursive ancestrais as (
    select n.id, n.pai_id from nos_lore n where n.id = p_no
    union all
    select n.id, n.pai_id from nos_lore n join ancestrais a on n.id = a.pai_id
  )
  select exists (
    select 1
    from ancestrais a
    join liberacoes_lore l on l.no_id = a.id
    join personagens p on p.id = l.personagem_id
    where p.tipo = 'PC'
      and p.dono_email = email_atual()
      and (a.id = p_no or l.modo = 'recursivo')
  )
$$;

-- Um nó e todos os seus descendentes (usado por apagar_pasta e pela checagem de ciclo).
create or replace function nos_da_subarvore(p_no uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  with recursive sub as (
    select n.id from nos_lore n where n.id = p_no
    union all
    select n.id from nos_lore n join sub s on n.pai_id = s.id
  )
  select id from sub
$$;

-- Mídia visível para o usuário: há pelo menos um conteúdo visível que a usa.
-- SECURITY INVOKER de propósito: cada subconsulta respeita o RLS da tabela de origem.
-- Depende de o usuário poder ler midia_referencias (política abaixo).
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
$$;

-- Quem pode escrever um link, pela origem dele.
-- Mestre: tudo. Jogador: anotação e maestria da ficha ativa, e entrada da ficha ativa.
-- Para anotação e maestria, p_id é o id do personagem.
create or replace function pode_escrever_origem(p_tipo text, p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_mestre() or case p_tipo
    when 'anotacao' then pode_editar_ficha(p_id)
    when 'maestria' then pode_editar_ficha(p_id)
    when 'entrada' then exists (
      select 1 from entradas e join secoes s on s.id = e.secao_id
      where e.id = p_id and pode_editar_ficha(s.personagem_id))
    else false
  end
$$;

-- Quem pode linkar um destino. Jogador: só itens da própria ficha (decisão 42).
create or replace function pode_linkar_destino(p_tipo text, p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_mestre() or (
    p_tipo = 'item' and exists (
      select 1 from itens i where i.id = p_id and eh_dono(i.personagem_id)))
$$;


-- =====================================================================
-- 3. TRIGGERS
-- =====================================================================

-- Atributos base: cria os nove em toda ficha nova.
create or replace function criar_atributos_base() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into atributos_personagem (personagem_id, codigo)
  select new.id, c from unnest(enum_range(null::codigo_atributo)) as c;
  return new;
end $$;

create trigger criar_atributos_base_trg
  after insert on personagens
  for each row execute function criar_atributos_base();

-- Login só para e-mail cadastrado pelo mestre (seção 4).
-- Atenção: testar o fluxo de login Google; esta trigger impede a criação do usuário.
create or replace function recusar_email_nao_autorizado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from usuarios_autorizados where email = lower(new.email)) then
    raise exception 'E-mail não autorizado para esta campanha';
  end if;
  return new;
end $$;

create trigger recusar_nao_autorizado
  before insert on auth.users
  for each row execute function recusar_email_nao_autorizado();

-- Documento não pode ter filhos.
create or replace function validar_no_lore() returns trigger
language plpgsql as $$
begin
  if new.pai_id is not null and exists (
    select 1 from nos_lore where id = new.pai_id and tipo = 'documento') then
    raise exception 'Documento não pode conter outros nós';
  end if;
  return new;
end $$;

create trigger validar_no_lore_trg
  before insert or update on nos_lore
  for each row execute function validar_no_lore();

-- Ciclo na lore: uma pasta não pode ser movida para dentro dela mesma ou de um descendente.
create or replace function validar_ciclo_lore() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.pai_id is not null and (tg_op = 'INSERT' or new.pai_id is distinct from old.pai_id) then
    if new.pai_id = new.id or new.pai_id in (select nos_da_subarvore(new.id)) then
      raise exception 'Uma pasta não pode ser movida para dentro dela mesma';
    end if;
  end if;
  return new;
end $$;

create trigger validar_ciclo_lore_trg
  before insert or update on nos_lore
  for each row execute function validar_ciclo_lore();

-- Liberação só para fichas de PC (NPC não recebe lore).
create or replace function validar_liberacao() returns trigger
language plpgsql as $$
begin
  if not exists (select 1 from personagens where id = new.personagem_id and tipo = 'PC') then
    raise exception 'Liberação só para fichas de PC';
  end if;
  return new;
end $$;

create trigger validar_liberacao_trg
  before insert or update on liberacoes_lore
  for each row execute function validar_liberacao();

-- Textos (anotações, maestrias e perícias): visível ao jogador só em NPC (o PC é sempre visível ao dono e ao mestre).
create or replace function validar_texto_personagem() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.visivel_ao_jogador and not exists (
    select 1 from personagens where id = new.personagem_id and tipo = 'NPC') then
    raise exception 'Só texto de NPC pode ser marcado como visível ao jogador';
  end if;
  return new;
end $$;

create trigger validar_texto_personagem_trg
  before insert or update on textos_personagem
  for each row execute function validar_texto_personagem();

-- Campos protegidos de PC: só o mestre muda tipo, dono ou situação (ativo).
-- Assim o jogador não arquiva a própria ficha nem passa a ficha para outro dono (decisão 74).
create or replace function proteger_campos_pc() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    if new.tipo <> old.tipo
       or new.dono_email is distinct from old.dono_email
       or new.ativo <> old.ativo then
      raise exception 'Só o mestre altera tipo, dono ou situação (ativo) de uma ficha';
    end if;
  end if;
  return new;
end $$;

create trigger proteger_campos_pc_trg
  before update on personagens
  for each row execute function proteger_campos_pc();

-- Máximo de 5 versões por ficha: ao salvar a sexta, apaga a mais antiga.
create or replace function limitar_versoes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from fichas_versoes
  where id in (
    select id from fichas_versoes
    where personagem_id = new.personagem_id
    order by criado_em desc
    offset 5);
  return null;
end $$;

create trigger limitar_versoes_trg
  after insert on fichas_versoes
  for each row execute function limitar_versoes();


-- =====================================================================
-- 4. RLS (políticas)
-- =====================================================================

alter table usuarios_autorizados   enable row level security;
alter table preferencias_usuario   enable row level security;
alter table configuracao_mesa      enable row level security;
alter table midias                 enable row level security;
alter table personagens            enable row level security;
alter table atributos_personagem   enable row level security;
alter table textos_personagem      enable row level security;
alter table imagens_personagem     enable row level security;
alter table campos_cabecalho       enable row level security;
alter table secoes                 enable row level security;
alter table entradas               enable row level security;
alter table itens                  enable row level security;
alter table nos_lore               enable row level security;
alter table liberacoes_lore        enable row level security;
alter table links                  enable row level security;
alter table conhecimentos          enable row level security;
alter table relacoes               enable row level security;
alter table notas_mestre           enable row level security;
alter table guias_sessao           enable row level security;
alter table atalhos_sistema        enable row level security;
alter table pdfs_sistema           enable row level security;
alter table pendencias_mestre      enable row level security;
alter table fichas_versoes         enable row level security;
alter table midia_referencias      enable row level security;
alter table inscricoes_push        enable row level security;

-- Autorizados: o mestre gerencia; cada um lê a própria linha.
create policy autorizados_ler on usuarios_autorizados for select
  using (eh_mestre() or email = email_atual());
create policy autorizados_mestre on usuarios_autorizados for all
  using (eh_mestre()) with check (eh_mestre());

-- Preferências: cada um gerencia a própria.
create policy preferencias_proprias on preferencias_usuario for all
  using (email = email_atual()) with check (email = email_atual());

-- Configuração da mesa: todos leem; só o mestre altera.
create policy config_ler on configuracao_mesa for select using (true);
create policy config_mestre on configuracao_mesa for update
  using (eh_mestre()) with check (eh_mestre());

-- Mídias.
-- Leitura: mestre; pixel art compartilhada para todo usuário autenticado; demais pela visibilidade.
-- Envio: mestre envia qualquer coisa. Jogador envia com o próprio e-mail, e só pode marcar
-- como compartilhada uma pixel art (decisão 76). Imagem de jogador que não é pixel art
-- fica visível só onde for usada.
-- Apagar: só o mestre (ação manual, com aviso no app se houver uso).
create policy midias_ler on midias for select
  using (eh_mestre()
         or (pixel_art_compartilhada and auth.uid() is not null)
         or midia_visivel(id));
create policy midias_enviar on midias for insert
  with check (eh_mestre() or (
    enviado_por = email_atual()
    and (not pixel_art_compartilhada or tipo = 'pixel_art')));
create policy midias_editar on midias for update
  using (eh_mestre() or enviado_por = email_atual())
  with check (eh_mestre() or (
    enviado_por = email_atual()
    and (not pixel_art_compartilhada or tipo = 'pixel_art')));
create policy midias_apagar on midias for delete
  using (eh_mestre());

-- Personagens: PCs são visíveis a todos (o nome aparece em links). NPCs só se liberados.
-- Jogador cria e edita só o próprio PC, e só enquanto ele estiver ativo.
-- Apagar PC é do mestre, mas o certo é arquivar (decisão 86). Jogador não apaga.
-- Tipo, dono e ativo são protegidos pela trigger proteger_campos_pc.
create policy personagens_ler on personagens for select
  using (eh_mestre() or tipo = 'PC' or (tipo = 'NPC' and liberado_ao_jogador));
create policy personagens_criar on personagens for insert
  with check (eh_mestre() or (tipo = 'PC' and dono_email = email_atual() and ativo));
create policy personagens_editar on personagens for update
  using (eh_mestre() or (tipo = 'PC' and dono_email = email_atual() and ativo))
  with check (eh_mestre() or (tipo = 'PC' and dono_email = email_atual() and ativo));
create policy personagens_apagar on personagens for delete
  using (eh_mestre());

-- Atributos: dono (com ficha ativa) e mestre. NPC: jogador só se o mestre liberou os atributos.
-- Linhas são criadas pelo trigger; o app só altera valor e dado.
create policy atributos_ler on atributos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or exists (select 1 from personagens p
                    where p.id = atributos_personagem.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));
create policy atributos_editar on atributos_personagem for update
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

-- Textos (anotações, maestrias e perícias): PC -> dono e mestre. NPC -> mestre, e jogador só se visível.
create policy textos_ler on textos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador));
create policy textos_escrever on textos_personagem for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

-- Imagens de ficha: mesma lógica das anotações.
create policy imagens_ler on imagens_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador));
create policy imagens_escrever on imagens_personagem for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

-- Cabeçalho: campo a campo.
create policy cabecalho_ler on campos_cabecalho for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador));
create policy cabecalho_escrever on campos_cabecalho for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

-- Seções: mesma lógica, com flag de seção.
create policy secoes_ler on secoes for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador));
create policy secoes_escrever on secoes for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

-- Entradas: herdam a visibilidade da seção. A subconsulta usa o RLS de secoes.
create policy entradas_ler on entradas for select
  using (exists (select 1 from secoes s where s.id = entradas.secao_id));
create policy entradas_escrever on entradas for all
  using (exists (select 1 from secoes s
                 where s.id = entradas.secao_id and pode_editar_ficha(s.personagem_id)))
  with check (exists (select 1 from secoes s
                 where s.id = entradas.secao_id and pode_editar_ficha(s.personagem_id)));

-- Itens: armazém (personagem_id nulo) não aparece para jogador.
-- Reivindicar, transferir e retirar passam por funções (abaixo), não por UPDATE direto.
-- Ficha arquivada: jogador não cria, edita nem apaga itens (decisão 89).
create policy itens_ler on itens for select
  using (eh_mestre() or (personagem_id is not null and (
           eh_dono(personagem_id)
        or (npc_liberado(personagem_id) and visivel_ao_jogador))));
create policy itens_criar on itens for insert
  with check (eh_mestre() or (personagem_id is not null and pode_editar_ficha(personagem_id)));
create policy itens_editar on itens for update
  using (eh_mestre() or pode_editar_ficha(personagem_id))
  with check (eh_mestre() or pode_editar_ficha(personagem_id));
create policy itens_apagar on itens for delete
  using (eh_mestre() or pode_editar_ficha(personagem_id));

-- Lore: leitura pela liberação; escrita só do mestre.
create policy nos_lore_ler on nos_lore for select
  using (eh_mestre() or no_liberado_para_mim(id));
create policy nos_lore_mestre on nos_lore for all
  using (eh_mestre()) with check (eh_mestre());

create policy liberacoes_ler on liberacoes_lore for select
  using (eh_mestre() or eh_dono(personagem_id));
create policy liberacoes_mestre on liberacoes_lore for all
  using (eh_mestre()) with check (eh_mestre());

-- Links: a leitura segue a visibilidade da origem. Cada subconsulta usa o RLS da tabela
-- de origem, então um link de nó não liberado, de entrada oculta ou de guia some para o jogador.
-- A escrita segue a origem e, para o jogador, só aceita destino item da própria ficha.
create policy links_ler on links for select
  using (eh_mestre()
         or (origem_tipo = 'no'       and exists (select 1 from nos_lore n where n.id = links.origem_id))
         or (origem_tipo = 'entrada'  and exists (select 1 from entradas e where e.id = links.origem_id))
         or (origem_tipo = 'anotacao' and exists (select 1 from textos_personagem t
               where t.personagem_id = links.origem_id and t.tipo = 'anotacoes'))
         or (origem_tipo = 'maestria' and exists (select 1 from textos_personagem t
               where t.personagem_id = links.origem_id and t.tipo = 'maestrias'))
         or (origem_tipo = 'guia'     and exists (select 1 from guias_sessao g where g.id = links.origem_id)));
create policy links_escrever on links for all
  using (pode_escrever_origem(origem_tipo, origem_id))
  with check (pode_escrever_origem(origem_tipo, origem_id)
              and pode_linkar_destino(destino_tipo, destino_id));

-- Conhecimentos criados pelo jogador: dono (com ficha ativa) e mestre.
create policy conhecimentos_ler on conhecimentos for select
  using (eh_mestre() or eh_dono(personagem_id));
create policy conhecimentos_escrever on conhecimentos for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));

-- Relações: jogador vê as próprias, e só as que apontam para alvo visível para ele.
-- A subconsulta em personagens usa o RLS de personagens: NPC não liberado some.
-- A escrita também checa o alvo visível (resolve o TODO da v1.23).
create policy relacoes_ler on relacoes for select
  using (eh_mestre() or (eh_dono(personagem_id) and exists (
           select 1 from personagens a where a.id = relacoes.alvo_id)));
create policy relacoes_escrever on relacoes for all
  using (eh_mestre() or pode_editar_ficha(personagem_id))
  with check (eh_mestre() or (pode_editar_ficha(personagem_id) and exists (
           select 1 from personagens a where a.id = relacoes.alvo_id)));

-- Notas do mestre: só o mestre.
create policy notas_mestre_so_mestre on notas_mestre for all
  using (eh_mestre()) with check (eh_mestre());

-- Guias: só o mestre.
create policy guias_so_mestre on guias_sessao for all
  using (eh_mestre()) with check (eh_mestre());

-- Atalhos: todos autenticados leem; só o mestre escreve.
create policy atalhos_ler on atalhos_sistema for select
  using (auth.uid() is not null);
create policy atalhos_mestre on atalhos_sistema for all
  using (eh_mestre()) with check (eh_mestre());

-- PDFs do sistema: todos autenticados leem; só o mestre envia e apaga.
create policy pdfs_ler on pdfs_sistema for select
  using (auth.uid() is not null);
create policy pdfs_mestre on pdfs_sistema for all
  using (eh_mestre()) with check (eh_mestre());

-- Pendências do mestre: só o mestre.
create policy pendencias_so_mestre on pendencias_mestre for all
  using (eh_mestre()) with check (eh_mestre());

-- Versões: dono (com ficha ativa) e mestre. Versões de NPC: só mestre.
create policy versoes_ler on fichas_versoes for select
  using (eh_mestre() or eh_dono(personagem_id));
create policy versoes_criar on fichas_versoes for insert
  with check (pode_editar_ficha(personagem_id));
create policy versoes_apagar on fichas_versoes for delete
  using (pode_editar_ficha(personagem_id));

-- Referências de mídia.
-- Leitura aberta: expõe só ids de origem (ponto 6c).
-- Inserção: se o usuário pode ver a mídia ou se foi ele quem enviou.
-- Remoção: mestre, ou quem enviou. (ponto 6d)
create policy refs_ler on midia_referencias for select using (true);
create policy refs_inserir on midia_referencias for insert
  with check (eh_mestre()
           or midia_visivel(midia_id)
           or exists (select 1 from midias m where m.id = midia_id and m.enviado_por = email_atual()));
create policy refs_apagar on midia_referencias for delete
  using (eh_mestre() or exists (select 1 from midias m where m.id = midia_id and m.enviado_por = email_atual()));

-- Push: cada um gerencia a própria inscrição. A Edge Function usa service_role.
create policy push_proprio on inscricoes_push for all
  using (usuario_email = email_atual()) with check (usuario_email = email_atual());


-- =====================================================================
-- 5. REALTIME (canais privados, 9.1 e 5.4)
-- =====================================================================
-- Os canais devem ser criados no app como privados: config { private: true }.
-- realtime.topic() devolve o nome do canal.
--   'mesa-chat'                          chat da mesa: todos os autorizados leem e enviam.
--   'afinidade:<personagem_id>'          aviso de afinidade: lê só o mestre; envia o dono do PC.
--   'transferencia:<origem>:<destino>'   aviso de transferência: mestre e donos dos dois PCs.

alter table realtime.messages enable row level security;

create policy rt_chat_ler on realtime.messages for select to authenticated
  using (realtime.topic() = 'mesa-chat'
         and exists (select 1 from usuarios_autorizados u where u.email = email_atual()));
create policy rt_chat_enviar on realtime.messages for insert to authenticated
  with check (realtime.topic() = 'mesa-chat'
         and exists (select 1 from usuarios_autorizados u where u.email = email_atual()));

create policy rt_afinidade_ler on realtime.messages for select to authenticated
  using (realtime.topic() like 'afinidade:%' and eh_mestre());
create policy rt_afinidade_enviar on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'afinidade:%'
         and eh_dono(nullif(split_part(realtime.topic(), ':', 2), '')::uuid));

create policy rt_transferencia_ler on realtime.messages for select to authenticated
  using (realtime.topic() like 'transferencia:%' and (
           eh_mestre()
        or eh_dono(nullif(split_part(realtime.topic(), ':', 2), '')::uuid)
        or eh_dono(nullif(split_part(realtime.topic(), ':', 3), '')::uuid)));
create policy rt_transferencia_enviar on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'transferencia:%' and (
           eh_mestre()
        or eh_dono(nullif(split_part(realtime.topic(), ':', 2), '')::uuid)
        or eh_dono(nullif(split_part(realtime.topic(), ':', 3), '')::uuid)));


-- =====================================================================
-- 6. STORAGE (bucket privado 'campanha')
-- =====================================================================
-- Pastas dentro do bucket:
--   midias/   imagens (fichas, itens, lore, textos e pixel art). Visibilidade pela tabela midias.
--   sistema/  PDFs do sistema de jogo (5.5). Separados da biblioteca de pixel art (decisão 83).
-- Limite do bucket: 15 MB por arquivo (decisão 19). Formatos: JPEG, PNG, WebP e PDF.
-- GIF, SVG e vídeo ficam de fora, como manda a seção 12.7.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campanha', 'campanha', false, 15728640,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy storage_ler on storage.objects for select to authenticated
  using (bucket_id = 'campanha' and (
           (name like 'sistema/%')
        or (name like 'midias/%' and exists (
              select 1 from midias m where m.caminho_storage = name))));

create policy storage_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'campanha' and (
           (name like 'midias/%')
        or (name like 'sistema/%' and eh_mestre())));
-- TODO: o envio de midias/ aceita qualquer usuário autenticado antes de existir a linha em
-- midias. Ponto em aberto (seção 6, item e): validar o vínculo por Edge Function com service_role.

create policy storage_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'campanha' and eh_mestre());


-- =====================================================================
-- 7. FUNÇÕES DE OPERAÇÃO (RPC)
-- =====================================================================

-- Reivindicar item do armazém pelo ID (6.3). Operação única, sem corrida.
create or replace function reivindicar_item(p_item text, p_personagem uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not pode_editar_ficha(p_personagem) then
    raise exception 'Sem permissão para esta ficha';
  end if;
  update itens set personagem_id = p_personagem, ativo = true
  where id = p_item and personagem_id is null;
  if not found then
    raise exception 'Item indisponível no armazém';
  end if;
end $$;

-- Transferir item entre PCs (6.4). Origem: mestre, ou dono com ficha ativa (6.9).
-- Destino: sempre um PC ativo.
create or replace function transferir_item(p_item text, p_destino uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update itens set personagem_id = p_destino
  where id = p_item
    and personagem_id is not null
    and pode_editar_ficha(personagem_id)
    and pc_ativo(p_destino);
  if not found then
    raise exception 'Transferência não permitida';
  end if;
end $$;

-- Retirar item (somente mestre) (6.5). Volta ao armazém.
create or replace function retirar_item(p_item text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre retira itens';
  end if;
  update itens set personagem_id = null, ativo = true where id = p_item;
  if not found then
    raise exception 'Item não encontrado';
  end if;
end $$;

-- Marcar morte de PC (6.9, decisão 74). Só o mestre.
-- Arquiva a ficha (ativo = falso). Se houver itens, abre a pendência para o mestre decidir.
-- Devolve o id da pendência, ou nulo se não havia itens.
create or replace function marcar_morte_pc(p_personagem uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_qtd integer;
  v_pendencia uuid;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre marca a morte de um personagem';
  end if;
  update personagens set ativo = false
  where id = p_personagem and tipo = 'PC' and ativo;
  if not found then
    raise exception 'PC ativo não encontrado';
  end if;
  select count(*) into v_qtd from itens where personagem_id = p_personagem;
  if v_qtd = 0 then
    return null;
  end if;
  insert into pendencias_mestre (tipo, personagem_id)
  values ('itens_pc_arquivado', p_personagem)
  returning id into v_pendencia;
  return v_pendencia;
end $$;

-- Decidir sobre os itens de PC arquivado (6.9). Só o mestre.
-- 'retirar': os itens voltam ao armazém. 'deixar': ficam na ficha arquivada.
create or replace function decidir_pendencia_itens(p_pendencia uuid, p_decisao text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v pendencias_mestre;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre decide sobre os itens';
  end if;
  if p_decisao not in ('retirar', 'deixar') then
    raise exception 'Decisão inválida';
  end if;
  select * into v from pendencias_mestre
  where id = p_pendencia and resolvido_em is null and tipo = 'itens_pc_arquivado';
  if not found then
    raise exception 'Pendência não encontrada ou já decidida';
  end if;
  if p_decisao = 'retirar' then
    update itens set personagem_id = null, ativo = true where personagem_id = v.personagem_id;
  end if;
  update pendencias_mestre set decisao = p_decisao, resolvido_em = now() where id = p_pendencia;
end $$;

-- Salvar versão da ficha (5.7). Guarda o texto: atributos, cabeçalho, seções, entradas,
-- anotações, maestrias e perícias. SECURITY INVOKER: o snapshot lê só o que o usuário pode ver.
create or replace function salvar_versao(p_personagem uuid, p_nome text)
returns uuid language plpgsql as $$
declare
  v_id uuid;
begin
  if not pode_editar_ficha(p_personagem) then
    raise exception 'Sem permissão para esta ficha';
  end if;

  insert into fichas_versoes (personagem_id, nome, conteudo)
  values (p_personagem, p_nome, jsonb_build_object(
    'atributos', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'codigo', a.codigo, 'valor', a.valor, 'dado', a.dado, 'destaque', a.destaque)), '[]'::jsonb)
      from atributos_personagem a where a.personagem_id = p_personagem),
    'cabecalho', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'chave', c.chave, 'valor', c.valor, 'ordem', c.ordem,
        'visivel_ao_jogador', c.visivel_ao_jogador) order by c.ordem), '[]'::jsonb)
      from campos_cabecalho c where c.personagem_id = p_personagem),
    'secoes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', s.id, 'nome', s.nome, 'ordem', s.ordem,
        'visivel_ao_jogador', s.visivel_ao_jogador,
        'entradas', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', e.id, 'titulo', e.titulo, 'campos', e.campos,
            'descricao_md', e.descricao_md, 'ordem', e.ordem) order by e.ordem), '[]'::jsonb)
          from entradas e where e.secao_id = s.id)
      ) order by s.ordem), '[]'::jsonb)
      from secoes s where s.personagem_id = p_personagem),
    'anotacoes', coalesce((select t.texto_md from textos_personagem t
      where t.personagem_id = p_personagem and t.tipo = 'anotacoes'), ''),
    'maestrias', coalesce((select t.texto_md from textos_personagem t
      where t.personagem_id = p_personagem and t.tipo = 'maestrias'), ''),
    'pericias', coalesce((select t.texto_md from textos_personagem t
      where t.personagem_id = p_personagem and t.tipo = 'pericias'), '')
  ))
  returning id into v_id;

  return v_id;
end $$;

-- Restaurar versão (5.7). Antes, salva o estado atual como versão.
-- Atributos: as linhas fixas são atualizadas (valor, dado e destaque). Itens e relações não são tocados.
create or replace function restaurar_versao(p_versao uuid)
returns void language plpgsql as $$
declare
  v fichas_versoes;
  v_antes uuid;
begin
  select * into v from fichas_versoes where id = p_versao;
  if not found then
    raise exception 'Versão não encontrada';
  end if;
  if not pode_editar_ficha(v.personagem_id) then
    raise exception 'Sem permissão para esta ficha';
  end if;

  v_antes := salvar_versao(v.personagem_id, 'Antes de restaurar');

  update atributos_personagem a
  set valor = (x->>'valor')::integer, dado = x->>'dado',
      destaque = coalesce((x->>'destaque')::boolean, false)
  from jsonb_array_elements(v.conteudo->'atributos') x
  where a.personagem_id = v.personagem_id
    and a.codigo = (x->>'codigo')::codigo_atributo;

  delete from campos_cabecalho where personagem_id = v.personagem_id;
  insert into campos_cabecalho (id, personagem_id, chave, valor, ordem, visivel_ao_jogador)
  select (c->>'id')::uuid, v.personagem_id, c->>'chave', c->>'valor', (c->>'ordem')::int,
         (c->>'visivel_ao_jogador')::boolean
  from jsonb_array_elements(v.conteudo->'cabecalho') c;

  -- Apagar seções apaga as entradas (on delete cascade).
  delete from secoes where personagem_id = v.personagem_id;
  insert into secoes (id, personagem_id, nome, ordem, visivel_ao_jogador)
  select (s->>'id')::uuid, v.personagem_id, s->>'nome', (s->>'ordem')::int,
         (s->>'visivel_ao_jogador')::boolean
  from jsonb_array_elements(v.conteudo->'secoes') s;
  insert into entradas (id, secao_id, titulo, campos, descricao_md, ordem)
  select (e->>'id')::uuid, (s->>'id')::uuid, e->>'titulo', e->'campos',
         e->>'descricao_md', (e->>'ordem')::int
  from jsonb_array_elements(v.conteudo->'secoes') s,
       jsonb_array_elements(s->'entradas') e;

  insert into textos_personagem (personagem_id, tipo, texto_md)
  values (v.personagem_id, 'anotacoes', coalesce(v.conteudo->>'anotacoes', '')),
         (v.personagem_id, 'maestrias', coalesce(v.conteudo->>'maestrias', '')),
         (v.personagem_id, 'pericias', coalesce(v.conteudo->>'pericias', ''))
  on conflict (personagem_id, tipo) do update
    set texto_md = excluded.texto_md, atualizado_em = now();
end $$;

-- Poder total (5.8): soma dos nove valores. O mestre vê o de todas as fichas; o dono, o da própria.
create or replace function poder_total(p_personagem uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
begin
  if not (eh_mestre() or eh_dono(p_personagem)) then
    return null;
  end if;
  return (
    select coalesce(sum(a.valor), 0)::integer
    from atributos_personagem a
    where a.personagem_id = p_personagem);
end $$;

-- Cor de ameaça (5.8): ficha observada (p_alvo) comparada com a referência.
-- Calculada sob demanda, para cada par. Nada é guardado (decisão 80).
-- Jogador: a referência é sempre o PC ativo dele (p_referencia é ignorado).
-- Mestre: informa a referência (qualquer PC).
-- Valor = ln(poder_alvo / poder_ref) / ln(fator_extremo), limitado a -1..1, 3 casas.
-- Poder de referência <= 0 ou sem referência: sem cor (nulo). Poder do alvo <= 0: -1.
create or replace function cor_ameaca(p_alvo uuid, p_referencia uuid default null)
returns numeric
language plpgsql stable security definer set search_path = public as $$
declare
  v_ref           uuid;
  v_alvo_existe   boolean;
  v_alvo_visivel  boolean;
  v_poder_alvo    numeric;
  v_poder_ref     numeric;
  v_fator         numeric;
  v_valor         numeric;
begin
  if eh_mestre() then
    v_ref := p_referencia;
  else
    select p.id into v_ref from personagens p
    where p.dono_email = email_atual() and p.tipo = 'PC' and p.ativo;
  end if;
  if v_ref is null or not exists (select 1 from personagens where id = v_ref and tipo = 'PC') then
    return null;
  end if;

  select true, (p.tipo = 'PC') or (p.nivel_ameaca_liberado and p.liberado_ao_jogador)
    into v_alvo_existe, v_alvo_visivel
  from personagens p where p.id = p_alvo;
  if not coalesce(v_alvo_existe, false) then
    return null;
  end if;
  if not (eh_mestre() or v_alvo_visivel) then
    return null;
  end if;

  select coalesce(sum(a.valor), 0) into v_poder_alvo
  from atributos_personagem a where a.personagem_id = p_alvo;
  select coalesce(sum(a.valor), 0) into v_poder_ref
  from atributos_personagem a where a.personagem_id = v_ref;

  if v_poder_ref <= 0 then
    return null;
  end if;

  select fator_extremo into v_fator from configuracao_mesa where id = 1;

  if v_poder_alvo <= 0 then
    v_valor := -1;
  else
    v_valor := ln(v_poder_alvo / v_poder_ref) / ln(v_fator);
  end if;
  return round(greatest(-1, least(1, v_valor)), 3);
end $$;

-- Apagar imagem da biblioteca (ação manual do mestre, 12.7).
-- Devolve o caminho no Storage para a Edge Function remover o arquivo.
-- O app avisa antes se a imagem tiver referências.
create or replace function apagar_midia(p_midia uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_caminho text;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre apaga imagens';
  end if;
  delete from midias where id = p_midia returning caminho_storage into v_caminho;
  if v_caminho is null then
    raise exception 'Imagem não encontrada';
  end if;
  return v_caminho;
end $$;

-- Apagar pasta da lore (7.x, decisão 39). Só o mestre.
-- p_destino nulo: apaga a árvore inteira, documentos incluídos.
-- p_destino informado: move todos os documentos da árvore para essa pasta e apaga só as pastas.
-- Devolve o número de documentos movidos ou apagados.
-- Links e referências de imagem dos nós apagados são removidos.
create or replace function apagar_pasta(p_pasta uuid, p_destino uuid default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_ids       uuid[];
  v_apagar    uuid[];
  v_docs      integer := 0;
begin
  if not eh_mestre() then
    raise exception 'Somente o mestre apaga pastas';
  end if;
  if not exists (select 1 from nos_lore where id = p_pasta and tipo = 'pasta') then
    raise exception 'Pasta não encontrada';
  end if;

  select coalesce(array_agg(id), '{}') into v_ids from nos_da_subarvore(p_pasta) as id;

  if p_destino is null then
    select count(*) into v_docs from nos_lore where id = any(v_ids) and tipo = 'documento';
    v_apagar := v_ids;
  else
    if p_destino = any(v_ids) then
      raise exception 'O destino não pode estar dentro da pasta apagada';
    end if;
    if not exists (select 1 from nos_lore where id = p_destino and tipo = 'pasta') then
      raise exception 'O destino precisa ser uma pasta';
    end if;
    update nos_lore set pai_id = p_destino
    where id = any(v_ids) and tipo = 'documento';
    get diagnostics v_docs = row_count;
    select coalesce(array_agg(id), '{}') into v_apagar
    from nos_lore where id = any(v_ids) and tipo = 'pasta';
  end if;

  -- Uma só instrução: a FK de pai_id é checada no fim dela, então pastas filhas saem juntas.
  delete from nos_lore where id = any(v_apagar);

  delete from links where origem_tipo = 'no' and origem_id = any(v_apagar);
  delete from midia_referencias
  where origem_tipo = 'no_lore'
    and origem_id in (select u::text from unnest(v_apagar) as u);

  return v_docs;
end $$;


-- =====================================================================
-- 8. PENDÊNCIAS E PONTOS DE ATENÇÃO (para revisão)
-- =====================================================================
-- a) VAZAMENTO PELA COR (aceito pelo grupo, decisão 59): o jogador vê o próprio poder total.
--    Com cor_ameaca contínua, ele consegue estimar o poder da ficha observada.
-- b) Realtime: políticas escritas (seção 5). Testar os canais privados com dois
--    jogadores e um mestre. Confirmar que o cliente cria os canais com private: true.
-- c) midia_referencias: leitura aberta expõe ids de origem. Se for problema, usar
--    uma função que filtre por visibilidade.
-- d) Escrita de midia_referencias: faltam testes para garantir que ninguém use uma
--    referência para ganhar acesso a imagem de NPC oculto.
-- e) Storage: políticas escritas (seção 6), mas o envio em midias/ aceita qualquer
--    autenticado antes de existir a linha em midias. Avaliar uma Edge Function que
--    valida o formato real, o tamanho e o vínculo.
-- f) Ciclos na lore: trigger escrita (validar_ciclo_lore). Testar.
-- g) apagar_pasta: escrita. Testar as duas opções (com destino e sem destino) e os links.
-- h) Apagar PC com itens: bloqueado por on delete restrict. O mestre precisa retirar ou
--    transferir os itens antes. Confirmar se é o comportamento desejado.
-- i) Dado é texto livre, sem validação de tipo (decisão 78). Só o limite de 20 caracteres.
-- j) Teste obrigatório (seção 12.5 da spec), com usuários de cada papel: mestre, jogador
--    com PC ativo, jogador com PC arquivado, NPC liberado e NPC não liberado. Verificar:
--    jogador não lê NPC não liberado, campo oculto, anotação oculta, imagem oculta,
--    blocos de maestrias e perícias ocultos, armazém, relação com NPC não liberado, cor de ameaça sem liberação,
--    poder total (jogador nunca recebe o número de outra ficha), jogador não altera ativo
--    nem dono, ficha arquivada só de leitura, link de anotação alheia some, pixel art de
--    jogador aparece para todos e imagem comum de jogador só onde é usada.
-- k) Testes de permissão: testes_schema_v1.26.sql passa em Postgres 16 com stubs do
--    Supabase. Falta repetir no Supabase real (login, Storage e Realtime de verdade).
