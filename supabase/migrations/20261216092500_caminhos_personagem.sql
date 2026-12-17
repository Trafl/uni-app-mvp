-- Reforma da ficha (spec v1.39, F2R.5): caminhos de energia estruturados.
-- Um caminho por personagem; segue a visibilidade dos atributos (plano 3.6).

create table caminhos_personagem (
  id               uuid primary key default gen_random_uuid(),
  personagem_id    uuid not null references personagens(id) on delete cascade,
  caminho          text not null check (caminho in (
    'manipulacao', 'retencao', 'liberacao', 'ressonancia', 'conversao',
    'vibracao', 'retorno', 'espaco', 'tempo', 'probabilidade',
    'vitalidade', 'axioma')),
  nivel_dominio    smallint not null default 0 check (nivel_dominio >= 0),
  anotacoes        text not null default '',
  ordem            integer,
  criado_em        timestamptz not null default now(),
  unique (personagem_id, caminho)
);

create index caminhos_personagem_personagem_idx on caminhos_personagem (personagem_id);

alter table caminhos_personagem enable row level security;

-- Mesma leitura dos atributos/bônus: mestre, dono e jogador só com atributos
-- de NPC liberados. Escrita só por quem pode editar a ficha.
create policy caminhos_ler on caminhos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or exists (select 1 from personagens p
                    where p.id = caminhos_personagem.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));
create policy caminhos_escrever on caminhos_personagem for all
  using (pode_editar_ficha(personagem_id))
  with check (pode_editar_ficha(personagem_id));
