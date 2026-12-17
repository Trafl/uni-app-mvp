-- Políticas de RLS (seção 4 do schema v1.26).
-- Gerado a partir de supabase/referencia/schema-rpg-mvp-v1.26.sql (spec v1.37).
-- Ordem: as migrações rodam em ordem de nome. Não editar: mudanças entram em migração nova.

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
