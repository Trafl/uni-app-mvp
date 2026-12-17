-- F8.1: guia da aventura com modelo de seções. Cada guia é uma sessão
-- (título + data); as seções têm tipo fixo e o checklist guarda itens
-- marcáveis. Só o mestre lê e escreve (mesma regra de guias_sessao).

create table guia_secoes (
  id           uuid primary key default gen_random_uuid(),
  guia_id      uuid not null references guias_sessao(id) on delete cascade,
  tipo         text not null check (tipo in (
                 'sinopse', 'objetivos', 'cenas', 'npcs',
                 'lore', 'itens', 'checklist')),
  conteudo_md  text not null default '',
  ordem        int not null default 0
);

create table guia_itens (
  id         uuid primary key default gen_random_uuid(),
  secao_id   uuid not null references guia_secoes(id) on delete cascade,
  texto      text not null,
  feito      boolean not null default false,
  ordem      int not null default 0
);

alter table guia_secoes enable row level security;
alter table guia_itens enable row level security;

create policy guia_secoes_so_mestre on guia_secoes for all
  using (eh_mestre()) with check (eh_mestre());
create policy guia_itens_so_mestre on guia_itens for all
  using (eh_mestre()) with check (eh_mestre());
