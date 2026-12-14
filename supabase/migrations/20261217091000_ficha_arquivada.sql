-- Ficha de PC arquivada (spec: "visível a todos os jogadores, inteira e
-- somente para leitura, sem as notas do mestre"). Depois da morte (F2.11) ou
-- de qualquer arquivamento, o PC inativo passa a ser legível por qualquer
-- jogador, sem depender das liberações de liberacoes_pc. Escrita não muda:
-- segue pode_editar_ficha (mestre sempre; dono só com PC ativo).

create or replace function pc_arquivado(p_personagem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personagens p
    where p.id = p_personagem and p.tipo = 'PC' and not p.ativo)
$$;

-- Atributos e o bloco de cálculo (recursos, passivos, energia, caminhos,
-- bônus) seguem a mesma liberação.
drop policy atributos_ler on atributos_personagem;
create policy atributos_ler on atributos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = atributos_personagem.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));

drop policy sistema_ler on ficha_sistema;
create policy sistema_ler on ficha_sistema for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = ficha_sistema.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));

drop policy bonus_ler on bonus_ficha;
create policy bonus_ler on bonus_ficha for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = bonus_ficha.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));

drop policy caminhos_ler on caminhos_personagem;
create policy caminhos_ler on caminhos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = caminhos_personagem.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador));

drop policy maestrias_ler on maestrias_personagem;
create policy maestrias_ler on maestrias_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'maestrias')
         or (npc_liberado(personagem_id) and visivel_ao_jogador));
drop policy pericias_ler on pericias_personagem;
create policy pericias_ler on pericias_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'pericias')
         or (npc_liberado(personagem_id) and visivel_ao_jogador));

-- Textos: ficha arquivada é inteira, então todos os tipos entram (o texto
-- antigo de maestrias/perícias também). Notas do mestre são outra tabela e
-- continuam só do mestre.
drop policy textos_ler on textos_personagem;
create policy textos_ler on textos_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or (tipo = 'anotacoes' and pc_liberado(personagem_id, 'anotacoes')));

drop policy imagens_ler on imagens_personagem;
create policy imagens_ler on imagens_personagem for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'imagens'));

drop policy cabecalho_ler on campos_cabecalho;
create policy cabecalho_ler on campos_cabecalho for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'cabecalho'));

drop policy secoes_ler on secoes;
create policy secoes_ler on secoes for select
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'secoes'));

drop policy itens_ler on itens;
create policy itens_ler on itens for select
  using (eh_mestre() or (personagem_id is not null and (
           eh_dono(personagem_id)
        or pc_arquivado(personagem_id)
        or pc_liberado(personagem_id, 'itens')
        or (npc_liberado(personagem_id) and visivel_ao_jogador))));

-- Poder total via RPC: ficha arquivada também expõe o cálculo inteiro.
create or replace function poder_total(p_personagem uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
begin
  if not (eh_mestre() or eh_dono(p_personagem)
          or pc_arquivado(p_personagem)
          or pc_liberado(p_personagem, 'atributos')) then
    return null;
  end if;
  return (
    select coalesce(sum(a.valor), 0)::integer
    from atributos_personagem a
    where a.personagem_id = p_personagem);
end $$;
