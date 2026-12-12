-- Funções auxiliares de permissão (seção 2 do schema v1.26).
-- Gerado a partir de supabase/referencia/schema-rpg-mvp-v1.26.sql (spec v1.37).
-- Ordem: as migrações rodam em ordem de nome. Não editar: mudanças entram em migração nova.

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
