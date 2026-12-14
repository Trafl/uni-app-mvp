-- Correção das políticas de relações (achado da suíte F5.5):
--
-- 1. A policy `relacoes_escrever ... for all` tinha USING permissivo
--    (dono do PC) que também valia para SELECT — então a checagem de alvo
--    visível da `relacoes_ler` nunca chegava a filtrar nada para o dono.
-- 2. Mesmo na `relacoes_ler`, a subconsulta `exists (select 1 from
--    personagens ...)` foi escrita como se o RLS de personagens se
--    aplicasse dentro da policy — expressões de policy rodam com os
--    privilégios do dono da tabela, então o NPC não liberado continuava
--    "existindo".
--
-- Agora cada comando tem policy própria e a visibilidade do alvo é
-- explícita, com a mesma regra de personagens_ler: PC sempre visível;
-- NPC só se liberado_ao_jogador. O delete não exige alvo visível, para o
-- dono conseguir remover relação cujo alvo ficou oculto.

drop policy relacoes_ler on relacoes;
drop policy relacoes_escrever on relacoes;

create policy relacoes_ler on relacoes for select
  using (eh_mestre() or (eh_dono(personagem_id) and exists (
           select 1 from personagens a
           where a.id = relacoes.alvo_id
             and (a.tipo = 'PC' or (a.tipo = 'NPC' and a.liberado_ao_jogador)))));

create policy relacoes_inserir on relacoes for insert
  with check (eh_mestre() or (pode_editar_ficha(personagem_id) and exists (
           select 1 from personagens a
           where a.id = relacoes.alvo_id
             and (a.tipo = 'PC' or (a.tipo = 'NPC' and a.liberado_ao_jogador)))));

create policy relacoes_editar on relacoes for update
  using (eh_mestre() or pode_editar_ficha(personagem_id))
  with check (eh_mestre() or (pode_editar_ficha(personagem_id) and exists (
           select 1 from personagens a
           where a.id = relacoes.alvo_id
             and (a.tipo = 'PC' or (a.tipo = 'NPC' and a.liberado_ao_jogador)))));

create policy relacoes_apagar on relacoes for delete
  using (eh_mestre() or pode_editar_ficha(personagem_id));
