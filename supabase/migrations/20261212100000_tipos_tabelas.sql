-- Tipos e tabelas (seção 1 do schema v1.26).
-- Gerado a partir de supabase/referencia/schema-rpg-mvp-v1.26.sql (spec v1.37).
-- Ordem: as migrações rodam em ordem de nome. Não editar: mudanças entram em migração nova.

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
