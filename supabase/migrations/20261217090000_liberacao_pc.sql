-- Liberação de ficha de PC por jogador (spec 5.10).
-- O dono escolhe, por jogador, quais partes da própria ficha ativa ele pode ver.
-- Diferente do NPC (flags no personagem + visivel_ao_jogador por linha), aqui a
-- liberação é por jogador e por parte da ficha, guardada em liberacoes_pc.
-- Partes: nome, cor de ameaça, atributos (com recursos, passivos, energia,
-- caminhos e bônus), imagens, seções (com entradas), anotações, maestrias,
-- perícias e itens (incluindo equipamentos).

create table liberacoes_pc (
  personagem_id uuid not null references personagens(id) on delete cascade,
  jogador_email  text not null references usuarios_autorizados(email) on delete cascade,
  nome           boolean not null default false,
  nivel_ameaca   boolean not null default false,
  atributos      boolean not null default false,
  imagens        boolean not null default false,
  secoes         boolean not null default false,
  anotacoes      boolean not null default false,
  maestrias      boolean not null default false,
  pericias       boolean not null default false,
  itens          boolean not null default false,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  primary key (personagem_id, jogador_email)
);

create index liberacoes_pc_jogador_idx on liberacoes_pc (jogador_email);

alter table liberacoes_pc enable row level security;

-- Quem enxerga as liberações: o mestre, o dono da ficha e o próprio jogador
-- (para saber o que foi liberado para ele). Escrita: mestre e dono, mas o dono
-- só enquanto a ficha estiver ativa (spec 5.10).
create policy liberacoes_pc_ler on liberacoes_pc for select
  using (eh_mestre() or eh_dono(personagem_id) or jogador_email = email_atual());
create policy liberacoes_pc_escrever on liberacoes_pc for all
  using (eh_mestre() or (eh_dono(personagem_id) and pc_ativo(personagem_id)))
  with check (eh_mestre() or (eh_dono(personagem_id) and pc_ativo(personagem_id)));

-- O jogador atual tem a parte p_parte liberada na ficha de PC p_personagem?
-- security definer porque é chamada dentro das policies de várias tabelas.
create or replace function pc_liberado(p_personagem uuid, p_parte text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from liberacoes_pc l
    join personagens p on p.id = l.personagem_id
    where l.personagem_id = p_personagem
      and p.tipo = 'PC'
      and l.jogador_email = email_atual()
      and case p_parte
            when 'nome'         then l.nome
            when 'nivel_ameaca' then l.nivel_ameaca
            when 'atributos'    then l.atributos
            when 'imagens'      then l.imagens
            when 'secoes'       then l.secoes
            when 'anotacoes'    then l.anotacoes
            when 'maestrias'    then l.maestrias
            when 'pericias'     then l.pericias
            when 'itens'        then l.itens
            else false
          end);
$$;

-- A partir daqui, cada policy de leitura ganha um "or pc_liberado(...)" para a
-- parte correspondente. Escrita não muda: continua só quem pode editar a ficha.

-- Atributos (e, por tabela irmã, recursos/passivos/energia/caminhos/bônus).
drop policy atributos_ler on atributos_personagem;
create policy atributos_ler on atributos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = atributos_personagem.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));

drop policy sistema_ler on ficha_sistema;
create policy sistema_ler on ficha_sistema for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = ficha_sistema.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));

drop policy bonus_ler on bonus_ficha;
create policy bonus_ler on bonus_ficha for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = bonus_ficha.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));

drop policy caminhos_ler on caminhos_personagem;
create policy caminhos_ler on caminhos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = caminhos_personagem.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));

-- Maestrias e perícias: por parte (sem visivel_ao_jogador para PC).
drop policy maestrias_ler on maestrias_personagem;
create policy maestrias_ler on maestrias_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_liberado(personagem_id, 'maestrias')
         or (npc_liberado(personagem_id) and visivel_ao_jogador));
drop policy pericias_ler on pericias_personagem;
create policy pericias_ler on pericias_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_liberado(personagem_id, 'pericias')
         or (npc_liberado(personagem_id) and visivel_ao_jogador));

-- Textos: para PC liberado, só as anotações entram pela parte 'anotacoes'.
-- Os tipos antigos (maestrias/pericias em texto) não são liberados.
drop policy textos_ler on textos_personagem;
create policy textos_ler on textos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or (tipo = 'anotacoes' and pc_liberado(personagem_id, 'anotacoes')));

-- Imagens, cabeçalho e seções (entradas herdam de secoes_ler).
drop policy imagens_ler on imagens_personagem;
create policy imagens_ler on imagens_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'imagens'));

drop policy cabecalho_ler on campos_cabecalho;
create policy cabecalho_ler on campos_cabecalho for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'cabecalho'));

drop policy secoes_ler on secoes;
create policy secoes_ler on secoes for select
  using (eh_mestre() or eh_dono(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'secoes'));

-- Itens: mesma regra, mais a parte 'itens'.
drop policy itens_ler on itens;
create policy itens_ler on itens for select
  using (eh_mestre() or (personagem_id is not null and (
           eh_dono(personagem_id)
        or pc_liberado(personagem_id, 'itens')
        or (npc_liberado(personagem_id) and visivel_ao_jogador))));

-- Poder total via RPC: o jogador liberado com a parte 'atributos' vê o poder
-- total da ficha de PC (a soma já é calculável pelos atributos liberados).
create or replace function poder_total(p_personagem uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
begin
  if not (eh_mestre() or eh_dono(p_personagem) or pc_liberado(p_personagem, 'atributos')) then
    return null;
  end if;
  return (
    select coalesce(sum(a.valor), 0)::integer
    from atributos_personagem a
    where a.personagem_id = p_personagem);
end $$;
