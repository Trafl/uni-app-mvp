# Tarefas do MVP

**Base:** `plano/plano-tecnico.md`, spec v1.39 e, para a ficha, `plano/plano-reforma-ficha.md`. Da F16.3 em diante, `plano/proximas-atualizacoes.md`.
**Como usar:** cada fase vira uma branch `feature/fN-nome` a partir da `develop`, com um PR para a `develop`. Uma tarefa só é concluída quando o critério de pronto dela passa.
**Marcação:** ⚠ indica tarefa que depende de você (conta, painel ou decisão). As demais eu faço.

**Regras que valem para todas as fases:**
- Toda funcionalidade com permissão tem teste automatizado para os quatro casos: mestre, jogador, NPC liberado e NPC não liberado (spec 12.5).
- Cada PR que muda uma funcionalidade atualiza o manual correspondente no README (spec 11).
- Toda lista (NPCs, fichas, itens, lore, guias e biblioteca) tem barra de pesquisa e paginação de 20 itens (spec 13 e decisão 99).

Legenda de status: `[ ]` pendente, `[x]` concluída.

---

## F0. Fundação

- [x] **F0.1** Organizar as pastas conforme a seção 2 do plano (schema em `supabase/referencia/`, testes em `supabase/tests/`, diagrama em `plano/`).
- [x] **F0.2** Criar o projeto Vite, React e TypeScript na raiz, com `package.json`, `tsconfig` e `.gitignore`.
  - *Pronto quando:* `npm run build` passa. Verificado no Windows.
- [x] **F0.3** Configurar Vitest e Playwright, com um teste de exemplo em cada.
  - *Pronto quando:* `npm test` e `npm run test:e2e` passam. Verificado no Windows.
  - *Nota:* o lint ainda não foi configurado. Fica para quando houver código de verdade.
- [x] **F0.4** Configurar o PWA com `vite-plugin-pwa`: manifest, ícone e service worker básico.
  - *Pronto quando:* o Chrome do computador oferece instalação do app.
  - *Situação:* instalação conferida no Chrome, com o build local.
- [x] **F0.5** ⚠ Criar o projeto no Supabase (plano gratuito) e configurar `.env.local` com a URL e a `publishable key` (antes chamada de anon key). A `secret key` (antes service_role) não sai do painel.
  - *Pronto quando:* a URL e a `publishable key` estão em `.env.local`, ignorado pelo git.
- [x] **F0.6** Subir o Supabase local com a CLI (`supabase start`). Dividir o schema de referência em migrações com nome de data, por área (tipos e tabelas, funções, triggers, RLS, Realtime e Storage, operações), e rodar `supabase db reset`.
  - *Depende de:* F0.1.
  - *Pronto quando:* `supabase db reset` termina sem erro e os testes de permissão passam no ambiente local.
  - *Situação:* `supabase start`, `supabase db reset` e a suíte de permissões passaram no Supabase local (Windows). As seis migrações estão em `supabase/migrations/`.
- [ ] **F0.7** ⚠ Conectar o repositório à Vercel (plano Hobby), com produção na `main` e preview nas outras branches.
  - *Pronto quando:* cada PR gera uma URL de preview.
  - *Situação:* deploy feito pelo dono em 20/12/2026, na conta da Vercel pivolluz@gmail.com: produção em https://uni-app-mvp.vercel.app, a partir do `main` (tag `v1.0.0`). unipolaris@gmail.com entrou como mestre depois da F12.6. Falta conferir a URL de preview de um PR.
- [x] **F0.8** Gerar os tipos TypeScript do banco com `supabase gen types` e colocar em `src/tipos`.
  - *Depende de:* F0.6.
  - *Pronto quando:* o build passa usando os tipos gerados.
  - *Situação:* tipos gerados em `src/tipos/database.ts` a partir do banco local e usados pelo cliente Supabase; o build passou.
- [x] **F0.9** Componentes compartilhados de lista: barra de pesquisa (por nome) e paginação de 20 itens. Usados por todas as listas do app.
  - *Pronto quando:* o componente tem testes unitários para a busca, a troca de página e a página vazia.
  - *Situação:* criado o componente compartilhado com busca por nome sem diferenciar caixa ou acentos, paginação fixa de 20 itens e estado vazio. Testes cobrem busca, página seguinte e lista vazia. Ainda não há listas de conteúdo no app para integrar; as próximas listas devem usar este componente. Build, 12 testes unitários e 1 E2E passam.

## F1. Acesso e identidade

- [x] **F1.1** Migração com a tabela de e-mails autorizados e a trigger que recusa contas não cadastradas (spec 4).
  - *Depende de:* F0.6.
  - *Pronto quando:* teste SQL confirma que um e-mail fora da lista não cria usuário.
  - *Situação:* a tabela e a trigger vieram na F0.6. O teste `supabase/tests/testes_login.sql` passou no Supabase local, como `postgres`.

- [x] **F1.2** ⚠ Configurar o login com Google no Supabase Auth (client ID e secret do Google Cloud).
  - *Pronto quando:* o botão de login abre a tela do Google e volta autenticado.
  - *Situação:* Google OAuth configurado no projeto Supabase real e no Google Cloud; login local com Google testado com sucesso.
- [x] **F1.3** Tela de login e leitura do papel (mestre ou jogador) a partir do banco. A sessão fica salva no navegador.
  - *Depende de:* F1.2, F0.8.
  - *Pronto quando:* mestre e jogador veem o próprio papel, e a sessão persiste ao reabrir o navegador.
  - *Situação:* mestre e jogador confirmados no navegador; sessão manteve-se ativa após atualizar e reabrir o app.
- [x] **F1.4** Tela inicial do jogador: botão para criar a ficha, e entrada direta na ficha do PC ativo (spec 5.5). Desenho visual fora da spec.
  - *Depende de:* F1.3.
  - *Pronto quando:* jogador sem PC vê o botão, e jogador com PC ativo cai na ficha.
  - *Situação:* estado sem PC coberto por teste; ficha do PC ativo confirmada no navegador. Build, testes unitários e E2E passam.
- [x] **F1.5** Cadastro de jogadores pelo mestre (e-mail e papel), na aba Fichas do mestre ou em tela própria.
  - *Depende de:* F1.3.
  - *Pronto quando:* o mestre cadastra um e-mail e esse e-mail consegue entrar.
  - *Situação:* teste local confirmado: pivolluz@gmail.com entrou como mestre, cadastrou uniappmvc@gmail.com como jogador, que conseguiu entrar e foi direcionado à criação da ficha. Registros conferidos no Supabase local; políticas RLS testadas em transação revertida. Build, testes unitários e E2E passam.
- [ ] **F1.6** ⚠ Conta da campanha (unipolaris@gmail.com) como mestre e dona do login com Google (pedido do dono, 20/12/2026).
  - *Pronto quando:* o client OAuth do Google é da conta da campanha; unipolaris@gmail.com entra como mestre; pivolluz@gmail.com passa a jogadora; os E2E usam a conta da campanha como mestre.
  - *Feito:* E2E com unipolaris@gmail.com como mestre (29 arquivos); no Supabase local, unipolaris@gmail.com cadastrada como mestre, com a senha local dos testes, e pivolluz@gmail.com como jogadora; contato do Web Push (`VAPID_SUBJECT`, fora do git) trocado para a conta da campanha.
  - *Google e Supabase real (dono):* client OAuth "Aplicativo da Web" criado no Google Cloud da conta da campanha, com os callbacks do Supabase local e do real; client ID e secret no `.env` da raiz e no `.env.local` (fora do git) e no provedor Google do Supabase real. Comentário do `supabase/config.jsonc` corrigido: as chaves vêm do `.env` da raiz.
  - *Checks:* E2E completo com o novo mestre 77/78, com `desempenho.spec` (LCP da ficha) falhando só na rodada completa, como antes; Supabase local reiniciado: `/auth/v1/authorize?provider=google` leva ao client novo, com o callback local, e o Google mostra "Prosseguir para UniPolaris"; papéis mantidos depois do reinício; o dono entrou com unipolaris@gmail.com pelo Google no app local e caiu como mestre.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.** No Supabase real, falta cadastrar unipolaris@gmail.com como mestre (SQL entregue ao dono).

## F2. Fichas

- [x] **F2.1** Migração e tipos de identidade de PC e NPC, com criação automática dos nove atributos por trigger.
  - *Depende de:* F1.1.
  - *Pronto quando:* toda ficha nova tem exatamente nove atributos, mesmo zerados ou negativos.
  - *Situação:* enums, tabelas, trigger e tipos TypeScript já estavam nas migrações e tipos ativos; não foi criada migração redundante. Testes SQL confirmam os nove atributos exatos para PC e NPC, valores zero e negativos. `supabase db reset` e suítes SQL passam; build, testes unitários e E2E passam. A lista local de `pivolluz@gmail.com` (mestre) e `uniappmvc@gmail.com` (jogador) foi restaurada após o reset.
  - *Revisada na spec v1.39:* a ficha passa a ter oito atributos (ENE sai) e ganha a linha de `ficha_sistema`; refeita na F2R.2 e na F2R.3.
- [x] **F2.2** Cabeçalho em linhas (`campos_cabecalho`): criar, editar e reordenar campos livres, com visibilidade campo a campo em NPC.
  - *Pronto quando:* campo oculto de NPC não sai do banco para o jogador.
  - *Situação:* políticas e tipos já estavam nas migrações ativas. Suíte SQL ampliada para validar criação, edição, ordenação e visibilidade: o mestre vê e altera tudo, o jogador edita o próprio PC, e campos ocultos ou de NPC não liberado não chegam ao jogador. `supabase db reset` e suítes SQL passam; build, testes unitários e E2E passam. A lista local de `pivolluz@gmail.com` (mestre) e `uniappmvc@gmail.com` (jogador) foi restaurada após o reset.
- [x] **F2.3** Atributos: valor inteiro, dado (até 20 caracteres) e destaque. Poder total pela função SQL.
  - *Pronto quando:* o poder total aparece só para o mestre e o dono, e o jogador não recebe o número de outra ficha.
  - *Situação:* schema, políticas e função SQL já existiam nas migrações; suíte ampliada para validar dados de até 20 caracteres, rejeição de texto acima do limite e de valor não inteiro, além do poder total para mestre e dono e do retorno nulo para outro jogador. Reset e suítes locais passam (90 testes de fichas e 4 de login); build, 8 testes unitários e 1 E2E passam. A lista local do mestre e do jogador foi restaurada após o reset; será necessário autenticar novamente.
  - *Revisada na spec v1.39:* dado validado entre D4 e D100, `principal` no lugar de `destaque` e coluna de sacrifício; banco na F2R.2 e interface na F2R.8. O poder total soma oito atributos.
- [x] **F2.4** Cálculo e permissões SQL da cor de ameaça (spec 5.8), calculada sob demanda.
  - Função com logaritmo de base 3 e fator extremo lido de `configuracao_mesa`.
  - O mestre pode informar qualquer PC como referência; o jogador usa sempre o PC ativo.
  - Casos sem cor: jogador sem PC ativo ou referência com poder até zero; ficha observada com poder até zero recebe o extremo fraco.
  - *Depende de:* F2.3.
  - *Pronto quando:* os exemplos numéricos da spec 5.8, os casos sem cor e as permissões passam na suíte SQL local.
  - *Situação:* a função SQL já existente foi validada nos pontos da tabela, nos limites, com fator configurável e para mestre, jogador, NPC liberado e não liberado. As 139 verificações da suíte SQL passaram.
  - *Revisada na spec v1.39:* a fórmula não muda; só os fixtures que usam ENE (F2R.2).
- [x] **F2.5** Paleta de dez pontos e interpolação LAB no front com chroma-js, com testes unitários nos pontos e na transição de 1,3 para 1,6.
  - *Depende de:* F2.4.
  - *Pronto quando:* 1,3 aparece verde escuro e 1,6 vermelho claro, com degradê contínuo entre eles.
  - *Situação:* criada a função compartilhada de paleta/interpolação LAB com `chroma-js`; testes cobrem os dez pontos, o degradê entre verde escuro e vermelho claro, limites e ausência de cor. Build, 31 testes unitários e 1 E2E passaram. A integração visual às fichas e listas fica para F2.22.
- [x] **F2.6** Seções e entradas: criar, renomear, reordenar (dnd-kit) e apagar. Apagar seção mostra a contagem de entradas e pede confirmação.
  - *Pronto quando:* apagar uma seção remove as entradas, e o app mostra a contagem antes de apagar.
  - *Situação:* editor integrado à ficha do jogador para criar, editar, ordenar e excluir seções e entradas, com confirmação e contagem antes de apagar seção; layout reorganizado e validado manualmente pelo usuário. Testes SQL de permissões, build, 17 testes unitários e 1 E2E passaram. Manual correspondente: ficha do personagem; os manuais no README serão elaborados na F11.1 e revisados na F12.5.
- [x] **F2.7** Blocos de texto (`textos_personagem`) para anotações, maestrias e perícias, com o mesmo editor. Anotações ficam no fim da ficha.
  - *Pronto quando:* os três blocos salvam, e o bloco de NPC só aparece para o jogador quando marcado.
  - *Situação:* editor integrado à ficha do jogador com salvamento individual dos três blocos e anotações no fim; a visibilidade de NPC continua protegida pelo RLS. Build, 34 testes unitários e 1 E2E passaram, e o usuário confirmou manualmente que os textos persistem após recarregar. Manual correspondente: ficha do personagem; os manuais no README serão elaborados na F11.1 e revisados na F12.5.
  - *Revisada na spec v1.39:* maestrias e perícias deixam de ser texto livre; banco na F2R.4 e interface na F2R.9. As anotações não mudam.
- [x] **F2.8** Editor de markdown com react-markdown e rehype-sanitize, sem HTML embutido. Usado em entradas, anotações e blocos de texto, com:
  - comando `/` para links (busca na lista da F6.4);
  - imagens embutidas com o botão "Inserir imagem" (seletor da F3.9), lado maior de até 1600 px.
  - *Pronto quando:* um texto com `<script>` é exibido como texto, e uma imagem inserida aparece no texto.
  - *Situação:* Concluída em 18/10/2026. Criado `MarkdownTexto` (react-markdown + rehype-sanitize, `<`/`>` escapados — HTML embutido aparece como texto) com `img` customizado que resolve `midia:ID` em URL assinada; integrado à prévia do `EditorTextoImagem` (entradas e anotações) e a uma nova prévia nos blocos de maestrias e perícias. Imagens embutidas e "Inserir imagem" já vinham da F3.9; o comando `/` para links fica pendente da F6.4 (mesmo precedente). 3 testes unitários; build, 90 testes e E2E passam; validado manualmente pelo usuário.
- [x] **F2.9** Notas do mestre (`notas_mestre`), lidas e editadas só pelo mestre.
  - *Pronto quando:* teste de permissão confirma que o jogador não lê nem grava.
  - *Situação:* Concluída em 18/10/2026. `notasMestre.ts` (buscar/salvar) + `EditorNotasMestre` (markdown + prévia) montado no `EditorTextos` só para `papel === 'mestre'`. Suíte SQL confirma: mestre grava/lê, jogador não lê nem grava. Build e 90 testes passam. A UI fica pronta mas ainda não alcançável — a aba Fichas do mestre é a F2.13.
- [x] **F2.10** Versões: "Salvar versão" com nome e data opcionais, restauração com salvamento prévio e limite de 5 por ficha.
  - *Pronto quando:* a sexta versão apaga a mais antiga, e a restauração cria a versão "Antes de restaurar". Versões de NPC só para o mestre.
  - *Situação:* Concluída em 18/10/2026. Backend já existia (`salvar_versao`/`restaurar_versao` + trigger `limitar_versoes`); adicionados `versoes.ts` e `EditorVersoes` (salvar com nome opcional, lista datada, restaurar com confirmação) na ficha do PC, com auto-refresh dos editores após restaurar. Suíte SQL cobre limite de 5, "Antes de restaurar" e bloqueio de versão de NPC para o jogador. Build, 90 testes e validação manual passam.
  - *Revisada na spec v1.39:* versões com os dados novos e compatíveis com as antigas (F2R.7).
- [x] **F2.11** Morte de PC pelo mestre: arquiva a ficha e abre a pendência de itens. A ficha fica só para leitura, e visível a todos os jogadores conforme a F2.21.
  - *Depende de:* F4.5 para a decisão de itens. Pode ser feita antes, com a pendência só registrada.
  - *Pronto quando:* a ficha vira somente leitura, e o mestre vê o aviso.
  - *Situação:* Concluída em 18/10/2026. `marcar_morte_pc` já existia (só mestre; arquiva o PC e abre `itens_pc_arquivado` quando há itens) e `pode_editar_ficha` já torna a ficha arquivada somente leitura para o dono. Suíte SQL cobre pendência com/sem itens, PC inativo, read-only e bloqueio do jogador. Tela do mestre ganha seção "Pendências" com as abertas. Build, 90 testes e E2E passam. O gatilho visual de marcar morte chega com a aba Fichas do mestre (F2.13).
- [x] **F2.12** Suíte de permissão de fichas: textos, atributos, versões, morte e cabeçalho.
  - *Pronto quando:* todos os testes de fichas passam no Supabase local.
  - *Situação:* Concluída em 18/10/2026. Nova suíte `supabase/tests/testes_fichas.sql` com 35 verificações: dono lê/edita textos, atributos e cabeçalho do próprio PC; jogadora não acessa PC alheio; NPC liberado expõe só o marcado como visível; atributos de NPC exigem `atributos_liberados_ao_jogador`; versões e `marcar_morte_pc` restritas; ficha arquivada vira somente leitura para o dono; pendências só do mestre. Reexecutável (fixtures com ids fixos, PCs reativados e pendências limpas no setup). 35 PASS no Supabase local.
  - *Revisada na spec v1.39:* suíte de permissão refeita com as tabelas novas (F2R.12).
- [x] **F2.13** Aba Fichas do mestre: lista de fichas de PC, ativas e arquivadas separadas, com busca e paginação (F0.9). Abrir, criar e editar qualquer ficha.
  - *Depende de:* F0.9.
  - *Pronto quando:* o mestre abre a ficha de qualquer PC, e a busca encontra um PC arquivado pelo nome.
  - *Situação:* Concluída em 18/10/2026. Tela do mestre ganhou abas "Jogadores" e "Fichas". A aba lista PCs em "Fichas ativas" e "Fichas arquivadas" (ListaPaginada, busca por nome), abre a ficha completa para edição, cria ficha para um jogador cadastrado e tem "Marcar como morto" (fecha o gatilho da F2.11). Editores extraídos para `FichaCompleta`, compartilhado com a tela do jogador. Build, 92 testes e E2E passam; validado manualmente pelo usuário.
- [x] **F2.14** Aba NPC do mestre: lista de todos os NPCs, com busca e paginação (F0.9), criar NPC com nome obrigatório, editar a ficha completa e apagar NPC (só o mestre).
  - *Depende de:* F2.1, F0.9.
  - *Pronto quando:* o NPC criado aparece na lista, e o jogador não o vê antes da liberação.
  - *Situação:* Concluída em 18/10/2026. Nova aba "NPCs" na tela do mestre: lista com busca/paginação e status de liberação, criação só com nome (nasce não liberado — invisível ao jogador via RLS), ficha completa para edição via `FichaCompleta` e "Apagar NPC" com dupla confirmação (só mestre; itens vinculados bloqueiam o delete). Build, 92 testes e E2E passam; validado manualmente pelo usuário.
- [x] **F2.15** Controles de liberação de NPC para o jogador, cada um separado: nome da ficha, ícone e retrato, campos do cabeçalho, seções, anotações e maestrias, cor de ameaça e atributos (spec 5.1 e 15).
  - *Depende de:* F2.14, F2.2, F2.6, F2.7, F3.12.
  - *Pronto quando:* liberar só o nome não mostra mais nada ao jogador, e a cor e os atributos continuam separados.
  - *Situação:* Concluída em 18/10/2026. `PainelLiberacaoNpc` aparece na ficha de NPC para o mestre: checkboxes separados para nome, cor de ameaça e atributos (`personagens`), um por campo de cabeçalho, seção e bloco de texto; ícone/retrato seguem no toggle das imagens (F3.12). Suíte SQL prova que NPC com só o nome liberado expõe apenas a linha do personagem (40 verificações). Na mesma entrega entrou o `EditorAtributos` (nove atributos, valor inteiro livre, dado ≤20, destaque) — a ficha não tinha editor de atributos; o save usa UPDATE por linha porque o RLS não tem policy de INSERT. Build, 94 testes e E2E passam; validado manualmente pelo usuário.
  - *Revisada na spec v1.39:* painel de liberação com os blocos novos (F2R.10).
- [x] **F2.16** Aba NPC do jogador: lista só os NPCs liberados, com nome e ícone, com busca e paginação (F0.9). Abrir mostra só o que foi liberado.
  - *Depende de:* F2.15, F0.9.
  - *Pronto quando:* NPC não liberado não aparece na lista, nem por busca.
  - *Situação:* Concluída em 18/10/2026. Tela do jogador ganhou abas "Minha ficha" e "NPCs". A aba lista só NPCs liberados (RLS filtra na query — nem a busca os encontra) com ícone ou imagem padrão, nome, busca e paginação. Abrir mostra `FichaNpcLeitura` somente leitura com apenas o liberado: retrato, atributos em grade, campos de cabeçalho, seções/entradas e textos — todos em markdown via `MarkdownTexto`. Build, 94 testes e E2E passam; validado manualmente pelo usuário.
  - *Revisada na spec v1.39:* leitura de NPC com os blocos novos (F2R.10).
- [x] **F2.17** Aba Ficha do jogador: a ficha do PC ativo com a visibilidade da spec 5.3. Sem PC ativo, leva à tela inicial (F1.4).
  - *Depende de:* F2.2, F2.3, F2.6, F2.7.
  - *Pronto quando:* o jogador não vê atributo, ficha ou poder total de outro PC.
  - *Situação:* Concluída em 18/10/2026. A aba "Minha ficha" já exibia o PC ativo com editores; faltavam os itens da spec 5.3 sem UI. Adicionados `EditorCabecalho` (criar/editar/apagar campos chave-valor com ordem automática), `ResumoAmeaca` (poder total + cor de ameaça calculada via RPCs `poder_total`/`cor_ameaca`) e camada `cabecalho.ts`/`ameaca.ts`, montados na `FichaCompleta` para mestre e PC. Suíte `testes_fichas.sql` ganhou 5 verificações de permissão de poder total/cor (45 PASS) e passou a restaurar as flags de liberação dos NPCs de fixture, que a UI do painel podia alterar. Build, 94 testes e E2E passam.
  - *Revisada na spec v1.39:* aba Ficha recomposta (F2R.8, F2R.9 e F2R.11).
- [x] **F2.18** Estrutura da ficha com as abas da spec 5.3: Ficha, Itens, Conhecimentos, Relações, Anotações e Notas do mestre (esta última só para o mestre).
  - *Depende de:* F2.17.
  - *Pronto quando:* as abas aparecem na ordem da spec, e a aba de notas do mestre não aparece para o jogador.
  - *Situação:* Concluída em 18/10/2026. `FichaCompleta` passou a renderizar `AbasFicha` com as abas na ordem da spec: Ficha (resumo, ameaça, liberação, cabeçalho, atributos, imagens, maestrias/perícias acima das seções, versões), Itens (ativos/inativos, leitura), Conhecimentos (liberados pelo mestre + criados pelo jogador), Relações (nome, tipo, afinidade em corações e nota) e Anotações (bloco próprio). "Notas do mestre" só entra na lista quando `papel === 'mestre'` — o jogador nunca a vê (aba ausente + RLS). `EditorTextos` ganhou prop `tipos` para filtrar blocos. Build, 95 testes e E2E passam; validado manualmente pelo usuário.
  - *Revisada na spec v1.39:* as abas não mudam; só o conteúdo da aba Ficha (F2R.8, F2R.9 e F2R.11).
- [x] **F2.20** Liberação de ficha de PC (spec 5.10): o dono escolhe, para cada jogador, as partes visíveis (mesma lista dos NPCs). Tela de liberação, revogar a qualquer momento, e PC novo não herda liberações. Mestre sempre vê. O jogador acessa a ficha liberada pela aba Relações e pelos links de PC.
  - *Depende de:* F2.15, F5.2, F2.17, F2R.12.
  - *Spec v1.39:* recursos, passivos, energia e bônus seguem a parte atributos; equipamentos seguem a parte itens; maestrias e perícias seguem a parte maestrias e perícias. Não há parte nova.
  - *Pronto quando:* jogador sem liberação não abre a ficha, e jogador liberado vê só as partes marcadas.
  - *Situação:* tabela `liberacoes_pc` por (ficha, jogador) com as nove partes da spec; helper `pc_liberado` e policies de leitura atualizadas em atributos/sistema/bônus/caminhos (parte atributos), maestrias, perícias, textos (só anotações), imagens, cabeçalho, seções e itens; `poder_total` liberado com a parte atributos. Escrita só do dono com PC ativo (e mestre); PC novo não herda porque a chave é o id da ficha. `PainelLiberacaoPc` na ficha do PC (por e-mail do jogador, já que a lista de autorizados é restrita), `FichaPcLiberada` em leitura reutilizando os blocos de NPC + itens, e botão "Ver ficha" na aba Relações do destinatário. Links de PC nos textos ainda não têm interface (a tabela `links` existe, sem UI) — entrada por links fica pendente. Suíte SQL cobre os quatro casos de permissão, revogação e PC arquivado; E2E `liberacaoPc.spec.ts` cobre o fluxo dono → destinatário. Build, 121 testes e 5 E2E passam.
- [x] **F2.21** Ficha arquivada: visível a todos os jogadores, inteira e somente para leitura, sem as notas do mestre.
  - *Depende de:* F2.11, F2.20.
  - *Pronto quando:* todos os jogadores veem a ficha arquivada completa, e as notas do mestre não aparecem.
  - *Situação:* helper `pc_arquivado` (PC inativo) somado a todas as policies de leitura — atributos/cálculo, maestrias, perícias, textos (todos os tipos, inclusive o antigo), imagens, cabeçalho, seções, itens e `poder_total` — sem exigir `liberacoes_pc`. Escrita segue `pode_editar_ficha` (só leitura para jogador; mestre continua editando). Na UI, a aba Relações abre qualquer PC arquivado relacionado pelo botão "Ver ficha" (`FichaPcLiberada`), que passa a mostrar itens quando a ficha está arquivada; a busca de textos da leitura não filtra mais por tipo (o RLS decide). Notas do mestre, versões e relações do PC alvo seguem restritas a dono/mestre, como manda a spec. Suíte SQL cobre leitura integral, bloqueio de escrita e notas ocultas; E2E `fichaArquivada.spec.ts` cobre a abertura por um jogador sem liberação. Build, 121 testes e 6 E2E passam.
- [x] **F2.22** Integração visual da cor de ameaça nas fichas, listas e relações (spec 5.8): mestre compara com qualquer PC; jogador usa o PC ativo e vê apenas cores liberadas de NPC. A consulta reflete alterações nos atributos.
  - *Depende de:* F2.5, F2.13, F2.14, F2.15, F2.16, F2.17, F5.2.
  - *Pronto quando:* o seletor do mestre lista PCs como referência; as cores aparecem nos contextos de ficha, listas e relações corretos para cada papel, e os casos sem cor respeitam a F2.4.
  - *Situação:* `CorAmeacaChip` (ponto de cor calculado na hora pelo RPC `cor_ameaca`, some quando não há cor) e `SeletorPcReferencia` (lista todos os PCs, inclusive arquivados, para o mestre). Mestre: seletor no topo das abas Fichas/NPCs e dentro da ficha (`FichaCompleta`), cor de ameaça com referência escolhida no resumo e chips nas listas e na aba Relações. Jogador: sem seletor — o banco usa o PC ativo dele; chips nas listas de NPCs, nas relações e nas fichas de leitura (`FichaNpcLeitura`, `FichaPcLiberada`), e no resumo da própria ficha. NPC só mostra cor quando a parte de nível de ameaça está liberada (regra já no RPC). `ameaca.ts` ganhou o parâmetro de referência em `buscarCorAmeaca` e a função `listarPcsReferencia`. Build, 121 testes e 6 E2E passam.
- [x] **F2.19** Suíte de permissão e fluxos de NPC e de liberação de PC: criação, liberação em partes, visualização do jogador e ficha arquivada.
  - *Depende de:* F2.15, F2.16, F2R.12.
  - *Pronto quando:* testes de permissão e o fluxo no navegador passam para NPC liberado e não liberado, já com os blocos novos da ficha (spec v1.39).
  - *Situação:* Concluída em 14/12/2026. `testes_fichas.sql` ganhou a seção "Criação e apagar NPC" (jogadora não cria NPC nem PC alheio, mestre cria NPC que nasce sem liberação, jogadora não apaga, mestre apaga) — 141 verificações, sem FAIL; as permissões de leitura/escrita dos blocos novos já estavam cobertas nas seções F2R.3–F2R.7. E2E novo `tests/e2e/npc.spec.ts`: mestre semeia via REST um NPC totalmente liberado e um não liberado; o jogador vê só o liberado na lista e na busca, e ao abrir encontra Recursos, Passivos com poder total e Maestrias; os NPCs são apagados pelo mestre ao final. Helpers de sessão local extraídos para `tests/e2e/supabaseLocal.ts` (login por senha do GoTrue) e `ficha.spec.ts` passou a usá-los. Build, 121 testes e 3 E2E passam.

## F2R. Reforma da ficha (spec v1.39)

**Roteiro:** `plano/plano-reforma-ficha.md` (schema alvo, módulo de cálculo, ordem e armadilhas).
**Regra da fase:** as tarefas F2.1, F2.3, F2.4, F2.7, F2.10, F2.12, F2.15, F2.16, F2.17 e F2.18 continuam marcadas como concluídas (histórico) e são refeitas aqui. Enquanto a F2R não terminar, não executar F2.19 a F2.22, F4.1, F4.2, F4.6 a F4.9 e F10.1.

- [x] **F2R.0** Spec v1.39, plano da reforma e tarefas atualizados.
  - *Pronto quando:* a PR da documentação é aprovada e mesclada pelo dono.
  - *Situação:* decisões D1 a D9 respondidas pelo dono em 13/12/2026 (Estamina pelo Códice, ENE removido, nível, resets e classe como campos próprios, base de Estamina 1.480, itens e equipamentos com a mesma lógica, campos calculados automáticos com bônus manuais, +100 pontos de reset à mão). Entra com a PR de documentação; o dono marca `[x]` ao mesclar.
- [x] **F2R.1** Módulo de cálculo em TypeScript puro (`src/features/fichas/regras/`): tabelas, aritmética em inteiros, passivos, recursos, bônus manuais e próximo nível de maestria.
  - *Depende de:* F2R.0.
  - *Pronto quando:* os testes unitários reproduzem todos os números da ficha da Trafal (poder total 2.924, carga 326 kg, velocidade 24,1 m/s, redução física 15,9%, redução mágica 6,1%, ações rápidas 3, ações por turno 3, PM 305, HP 60.700, Estamina 8.280, 8.630 com +350) e os casos extras do plano (níveis ganhos com 0, 1 e 2 resets, 21,45% vira 21,5%, teto de 80%, dado vazio, classe mágica). O HP conta os 149 níveis do ciclo anterior (spec 5.11).
  - *Situação:* Concluída em 13/12/2026. Módulo puro em `src/features/fichas/regras/` (`tabelas.ts`, `aritmetica.ts`, `tipos.ts`, `passivos.ts`, `recursos.ts`, `bonus.ts`, `maestrias.ts`), sem Supabase nem React. 22 testes Vitest reproduzem a ficha da Trafal (2.924, 326 kg, 24,1 m/s, 15,9%, 6,1%, 3, 3, 305, 60.700, 8.280 e 8.630 com +350) e os casos extras: níveis ganhos com 0/1/2 resets, 21,45% → 21,5%, pontos de forma sobrescritos (652 → carga 489; 715 → 21,5%; 795 → 23,9%; AGI 814 → 32,6), teto de 80% no total, teto de 5 nas ações rápidas calculadas, dado vazio → null, classe mágica, bônus negativo e custos de próximo nível de maestria. Build, 117 testes unitários e 1 E2E passam.
- [x] **F2R.2** Migração dos atributos: oito (sem ENE), dado validado, `destaque` vira `principal`, coluna de sacrifício. Refaz a F2.1, a F2.3 (banco) e os fixtures da F2.4.
  - *Depende de:* F2R.0.
  - *Pronto quando:* ficha nova tem exatamente oito atributos; dado fora da lista é recusado; as suítes SQL existentes passam já ajustadas; as tarefas anteriores continuam passando com 8 atributos.
  - *Situação:* Concluída em 13/12/2026. Migração `20261216090000_atributos_oito.sql`: ENE removido (coluna convertida para text, enum recriado com 8 valores), `dado` validado em ('', D4–D100) com normalização dos valores existentes, `destaque` renomeado para `principal`, `sacrificio_percentual numeric(5,2)` e `salvar_versao`/`restaurar_versao` compatíveis com versões antigas (ignora ENE, lê `principal` ou `destaque`, dado inválido vira ''). Suítes SQL ajustadas (oito atributos, dado válido/ inválido, principal, sacrifício; poder total da Trafal 29.262 e cor de Luca 0,081). `atributos.ts`, `EditorAtributos` (dado em lista, Principal), `npcsJogador`, `FichaNpcLeitura`, CSS e `database.ts` regenerado. `supabase db reset` limpo, 4 suítes SQL sem FAIL, build, 117 testes e E2E passam; e-mails locais restaurados.
- [x] **F2R.3** Migração de `ficha_sistema` (nível, resets, classe, bases, valores atuais, sorte, pontos reservados, energia) e de `bonus_ficha`, com trigger de criação, backfill e RLS que segue os atributos.
  - *Depende de:* F2R.2.
  - *Pronto quando:* toda ficha tem uma linha de `ficha_sistema`; os quatro casos de permissão passam (mestre, jogador, NPC liberado com atributos liberados, NPC sem atributos liberados); o jogador não lê bônus de NPC sem atributos liberados.
  - *Situação:* Concluída em 13/12/2026. Migração `20261216091000_ficha_sistema_bonus.sql` com as duas tabelas do plano 3.2/3.3, trigger `criar_ficha_sistema` e backfill. RLS: leitura igual a `atributos_ler` (mestre, dono, NPC com atributos liberados), escrita só com `pode_editar_ficha`, sem insert/delete em `ficha_sistema`. Suíte `testes_fichas.sql` ganhou a seção F2R.3 (uma linha por ficha, trigger, checks de classe/resets/pm/estamina/campo de bônus e os quatro casos de permissão para sistema e bônus). Removido insert manual de `midia_referencias` duplicado na suíte de schema (a trigger já registra). `supabase db reset` limpo, 4 suítes SQL sem FAIL/ERROR, `database.ts` regenerado, build, 117 testes e E2E passam; e-mails locais restaurados.
- [x] **F2R.4** Maestrias e perícias estruturadas (`maestrias_personagem`, `pericias_personagem`), máximo de 5 maestrias por atributo por trigger, visibilidade por linha em NPC, texto antigo preservado. Refaz a F2.7 (banco).
  - *Depende de:* F2R.2.
  - *Pronto quando:* a sexta maestria do mesmo atributo é recusada; maestria oculta de NPC não sai do banco para o jogador; o texto antigo continua legível.
  - *Situação:* migração `20261216092000_maestrias_pericias.sql` com trigger `limitar_maestrias_por_atributo` (máx. 5 por atributo), checks de nível/ações/pontos de reset e `visivel_ao_jogador` por linha; RLS igual a `textos_ler`/`pode_editar_ficha`. A origem `maestria` dos links passou a apontar para `maestrias_personagem.id` (política `links_ler` e `pode_escrever_origem` atualizadas). `testes_fichas.sql` cobre os três critérios. `database.ts` regenerado.
- [x] **F2R.5** Caminhos de energia (`caminhos_personagem`), um por caminho por personagem, segue os atributos.
  - *Depende de:* F2R.2.
  - *Pronto quando:* caminho repetido é recusado e os quatro casos de permissão passam.
  - *Situação:* migração `20261216092500_caminhos_personagem.sql` com check dos 12 caminhos, `nivel_dominio >= 0` e `unique (personagem_id, caminho)`; RLS igual a `bonus_ficha`/`atributos_ler` (mestre, dono, NPC só com atributos liberados). `testes_fichas.sql` cobre caminho inválido, repetido, nível negativo e os quatro casos de permissão. `database.ts` regenerado.
- [x] **F2R.6** Itens e equipamentos: categoria, dado da arma e bônus em `itens`, com check de consistência.
  - *Depende de:* F2R.0.
  - *Pronto quando:* item com dado da arma é recusado; equipamento aceita dado e bônus; reivindicar, transferir e retirar continuam funcionando.
  - *Situação:* migração `20261216093000_itens_categoria.sql` com `categoria` (item/equipamento), `dado_arma` (D4–D100 da lista) e `bonus`, mais check de que dado e bônus só valem em equipamento. RLS e funções de item sem mudança. `testes_fichas.sql` cobre os checks e reivindicar/transferir/retirar. `database.ts` regenerado.
- [x] **F2R.7** Versões: `salvar_versao` e `restaurar_versao` com os dados novos e compatíveis com versões antigas. Refaz a F2.10.
  - *Depende de:* F2R.3, F2R.4, F2R.5.
  - *Pronto quando:* salvar e restaurar devolve atributos, recursos, bônus, maestrias, perícias e caminhos; uma versão salva antes da migração (com ENE e `destaque`) restaura sem erro e sem tocar nas listas novas.
  - *Situação:* migração `20261216094000_versoes_ficha_nova.sql`. `salvar_versao` grava as chaves `sistema`, `bonus`, `lista_maestrias`, `lista_pericias` e `caminhos` além das antigas (`maestrias`/`pericias` em texto continuam). `restaurar_versao` ignora códigos fora do enum (ENE), lê `principal` com fallback `destaque`, só aceita dado válido e, para cada chave nova, apaga e reinsere apenas se a chave existir no JSON — versão antiga não toca nas listas novas. `testes_fichas.sql` cobre o roundtrip completo e a versão antiga. Corrigida também a seção F2R.6 da suíte (reativação do PC do Morto pelo mestre; PC extra violava `pc_ativo_unico`).
- [x] **F2R.8** Interface da aba Ficha, parte 1: Recursos (com estrelas de reset), Atributos novos, Passivos calculados e bônus manuais. Refaz a F2.3 (interface) e a F2.17.
  - *Depende de:* F2R.1, F2R.3.
  - *Pronto quando:* a ficha da Trafal exibe os valores da F2R.1; um bônus de +350 em Estamina mostra 8.280, 350 e 8.630; trocar o nível, os resets ou um atributo recalcula na hora.
  - *Situação:* `calculo.ts` busca `ficha_sistema`/`bonus_ficha`/`maestrias_personagem` e monta a visão (`montarVisaoCalculo`) com os módulos de `regras/`; `atributos.ts` ganhou `sacrificioPercentual`; componentes novos `FichaCalculo`, `BlocoRecursos` (nível, resets com `EstrelasReset` ★ 0–7, classe, bases, HP/Estamina/PM atuais), `EditorAtributos` controlado (dado, principal, sacrifício % e multiplicador/bônus efetivo), `BlocoPassivos` e `EditorBonus` (calculado + bônus + total por campo, com teto de 80% nos percentuais em décimos). `FichaCompleta` renderiza `FichaCalculo` na aba Ficha; `npcsJogador.ts` passa `sacrificio_percentual`. `calculo.test.ts` cobre os números da Trafal, o bônus de +350 e o teto. CSS novo em `app.css` (seção F2R.8).
- [x] **F2R.9** Interface da aba Ficha, parte 2: maestrias, perícias e caminhos, com próximo nível automático e texto antigo. Refaz a F2.7 (interface) e a F2.18.
  - *Depende de:* F2R.4, F2R.5, F2R.8.
  - *Pronto quando:* o atributo sem maestria mostra o bônus efetivo marcado como "sem maestria"; a maestria Corpo Relâmpago soma +1 nas ações por turno; o aviso de 5 maestrias aparece.
  - *Situação:* `maestriasPericias.ts` com CRUD e ordenação de `maestrias_personagem`, `pericias_personagem` e `caminhos_personagem` (upsert por `personagem_id,caminho`). `EditorMaestrias` (dnd-kit, tipo/raridade/nível/atributo/pontos/ações extras/efeito em markdown com prévia, "visível ao jogador" em NPC, próximo nível via `regras/maestrias` — reset mostra "sobe no próximo reset", nível 5 avisa que só sobe com o dado, aviso de 5 por atributo) e `EditorPericias` (nível e atributo opcionais, custo, efeito, ordem, visibilidade). `BlocoEnergia` edita os campos de energia de `ficha_sistema` (nível 0–5, categoria D–S, teto/excedente de PM, refinamento, polaridade) e os 12 caminhos com nível de domínio e anotações (vazio apaga a linha). `TextoAntigo` mostra os blocos v1.38 de maestrias/perícias só leitura; o `EditorTextos` editável desses tipos saiu da aba Ficha. `Arrastavel` extraído para reuso. Mudanças em maestrias recarregam o cálculo (ações por turno e "sem maestria"). CSS novo em `app.css` (seção F2R.9).
- [x] **F2R.10** NPC: leitura do jogador e painel de liberação com os blocos novos. Refaz a F2.15 e a F2.16.
  - *Depende de:* F2R.8, F2R.9.
  - *Pronto quando:* NPC com só o nome liberado não mostra recursos, passivos nem maestrias; liberar os atributos mostra recursos, passivos, energia e bônus; maestria e perícia aparecem só nas linhas marcadas.
  - *Situação:* `npcsJogador.ts` passa a buscar `ficha_sistema`, `bonus_ficha`, `maestrias_personagem`, `pericias_personagem` e `caminhos_personagem` (o RLS já devolve vazio sem a flag de atributos; maestrias/perícias só nas linhas `visivel_ao_jogador`) e monta a `visao` com `montarVisaoCalculo`. `BlocosNpcLeitura.tsx` novo com Recursos (nível, resets em estrelas, classe, HP/Estamina/PM atual e máximo), Passivos (mesma tabela do editor, só leitura, com poder total), Energia (campos + caminhos com dados), Bônus (lista valor+nota) e Maestrias/Perícias em leitura com efeito em markdown e próximo nível. `FichaNpcLeitura` mostra poder total nos atributos e os blocos novos; textos passam a buscar só `anotacoes` (o texto antigo de maestrias/perícias não vai mais ao jogador). `liberacaoNpc.ts` lista maestrias e perícias por linha com `definirVisibilidadeLinha`; `PainelLiberacaoNpc` ganhou os fieldsets "Maestrias (por item)" e "Perícias (por item)" e os textos ficaram só com Anotações. `textoProximoNivelMaestria` extraído para `maestriasPericias.ts` (reuso no editor e na leitura).
- [x] **F2R.11** Equipamentos ativos em leitura na aba Ficha, grupos Itens e Equipamentos na aba Itens, e cola de mesa.
  - *Depende de:* F2R.6, F2R.8.
  - *Pronto quando:* a cola mostra as tabelas do Códice e os custos de Estamina 50, 70, 45 e 0; equipamento ativo aparece na ficha com dado e bônus.
  - *Situação:* `AbaItensFicha` busca `categoria`, `dado_arma` e `bonus` e separa os grupos "Equipamentos" e "Itens", cada um com Ativos/Inativos (equipamento mostra dado e bônus). `EquipamentosAtivos` lista na aba Ficha os equipamentos ativos em leitura, com dado da arma e bônus. `ColaDeMesa` renderiza em leitura a fórmula de dano, multiplicadores, bônus efetivo e ações por turno por dado e os custos de Estamina (50, 70, 45, 0) a partir de `regras/tabelas.ts`. Ambos entram na ordem da spec após Maestrias/Perícias e antes das seções. CSS novo em `app.css` (seção F2R.11).
- [x] **F2R.12** Suíte de permissão, fluxo no navegador e fechamento: atualizar os testes SQL e E2E da ficha e revisar a spec e o README. Refaz a F2.12.
  - *Depende de:* F2R.1 a F2R.11.
  - *Pronto quando:* a suíte SQL passa com as tabelas novas nos quatro casos; o E2E cobre preencher a ficha, ver os passivos e restaurar uma versão antiga; build, testes unitários e E2E passam.
  - *Situação:* Concluída em 14/12/2026. As suítes SQL já cobriam as tabelas novas desde F2R.3 a F2R.7 (permissões nos quatro casos em `testes_fichas.sql`); nesta tarefa a validação final rodou `supabase db reset` limpo e as quatro suítes sem FAIL/ERROR (schema 173 verificações, fichas 135, login 4, imagens/links 19 — a suíte de schema não é reexecutável no mesmo banco por fixtures compartilhadas, então cada uma roda em banco fresco). E2E novo em `tests/e2e/ficha.spec.ts`: injeta uma sessão de jogador (login por senha via GoTrue, já que a tela só oferece Google), cria a ficha se não houver PC, altera um atributo, confere os passivos calculados, salva versão, altera de novo, restaura e confere a volta do valor — e devolve o atributo ao original ao final. Spec v1.39 revisada e consistente com o implementado (limite de 5 versões por trigger, "Antes de restaurar" automático, texto antigo só leitura); os manuais do README seguem adiados para a F11.1, como nas demais tarefas. Build, 121 testes unitários e 2 E2E passam.

## F3. Imagens e biblioteca

- [x] **F3.1** Decidir o formato de entrada e de armazenamento (plano, seção 7, decisão 3). Aprovado pelo mestre.
- [x] **F3.2** Migração: bucket dedicado `midias` e `midias.bytes` limitados a 2 MB; PDFs ficam no bucket `sistema`, com limite de 15 MB. O bucket `campanha` permanece para objetos existentes. O limite de 15 MB do arquivo original continua no navegador (F3.5).
  - *Depende de:* F0.6.
  - *Pronto quando:* o banco e o bucket `midias` recusam imagens acima de 2 MB, enquanto o bucket e a tabela de PDFs aceitam até 15 MB.
  - *Situação:* migração separou os buckets de imagens e PDFs, preservando `campanha` para objetos existentes e registrando o bucket de cada mídia/PDF. A suíte SQL local passou com 152 verificações; build, 34 testes unitários e 1 E2E passaram.
- [x] **F3.3** Ajuste no navegador: reduz a imagem já na decodificação, mantém a proporção sem cortar, converte para WebP (ou PNG em pixel art, se o Safari exigir) e não guarda o original.
  - *Pronto quando:* testes unitários confirmam as dimensões e o formato, conforme a tabela da spec 12.7.
  - *Situação:* criada função reutilizável de ajuste no navegador; reduz sem ampliar, preserva a proporção, gera WebP e aceita PNG apenas como fallback para pixel art. O resultado contém só a imagem processada e suas dimensões. Build, 38 testes unitários e 1 E2E passaram.
- [x] **F3.4** Componente de upload: nome, etiquetas obrigatórias (com sugestão das já usadas), aviso fixo de formatos e tamanho, pré-visualização, aviso de resolução que não bloqueia e caixa "Esta imagem é pixel art".
  - *Depende de:* F3.3.
  - *Pronto quando:* imagem sem etiqueta não é enviada, e o aviso aparece antes do envio.
  - *Situação:* criado componente reutilizável com sugestões de etiquetas já usadas, validação antes do callback de envio, prévia processada, confirmação para resolução abaixo da escolhida e marcação de pixel art compartilhada conforme a decisão 76. Build, 42 testes unitários e 1 E2E passaram. Manual correspondente: upload e biblioteca de imagens; os manuais no README serão elaborados na F11.1 e revisados na F12.5.
- [x] **F3.5** Recusa no navegador de formato não aceito e de arquivo acima de 15 MB, com a mensagem do motivo.
  - *Pronto quando:* teste de fluxo mostra a mensagem certa para cada caso.
  - *Situação:* validação aplicada ao arquivo original antes do ajuste: aceita JPEG, PNG e WebP até 15 MB e exibe o motivo ao rejeitar formato ou tamanho, limpando uma seleção anterior inválida. Build, 47 testes unitários e 1 E2E passaram. Manual correspondente: upload e biblioteca de imagens; os manuais no README serão elaborados na F11.1 e revisados na F12.5.
- [x] **F3.6** Edge Function de validação: confere o tipo real do arquivo (pelos bytes), o tamanho e as dimensões antes de gravar em `midias`.
  - *Depende de:* F3.2.
  - *Pronto quando:* um arquivo com extensão `.webp` que é um PNG renomeado, ou um SVG, é recusado pelo servidor.
  - *Situação:* Edge Function autentica usuários autorizados, valida formato real, extensão/MIME, limite de 2 MB e dimensões de até 1600 px antes de gravar em Storage e `midias`; uploads diretos de imagens e gravações diretas da tabela foram bloqueados. Testes cobrem PNG renomeado como WebP, SVG, tamanho e dimensões. Build, 52 testes unitários, 1 E2E, suíte SQL de permissões e execução local da função passaram. Manual correspondente: upload e biblioteca de imagens; os manuais no README serão elaborados na F11.1 e revisados na F12.5.
- [x] **F3.7** Deduplicação por hash do conteúdo, reaproveitando a imagem já guardada.
  - *Pronto quando:* o mesmo arquivo enviado duas vezes gera uma linha só em `midias`.
  - *Situação:* a Edge Function consulta o SHA-256 antes de enviar ao Storage e retorna o registro existente sem alterar seus metadados. Se dois envios concorrentes disputarem a mesma hash, limpa o objeto temporário e reaproveita o registro vencedor. Testes cobrem reuso e concorrência. Build, 55 testes unitários, 1 E2E e suíte SQL local (154 verificações) passaram; teste local da função confirmou primeiro envio HTTP 201, segundo HTTP 200, mesmo ID e uma linha em `midias`. Manual correspondente: upload e biblioteca de imagens; os manuais no README serão elaborados na F11.1 e revisados na F12.5.
- [x] **F3.8** Biblioteca de pixel art compartilhada e seletor com as abas Biblioteca, Minhas imagens e Enviar nova. Busca por nome e etiqueta, filtros por tipo e por ordem (recentes ou mais usadas), paginação (F0.9), miniaturas leves, imagem em alta só ao escolher. Pixel art com renderização pixelada.
  - *Depende de:* F0.9.
  - *Pronto quando:* o seletor só lista imagens que o usuário pode ver, e pixel art aparece nítida.
  - *Situação:* biblioteca e seletor integrados às telas do mestre e do jogador, com busca por nome/etiqueta, filtros, ordenação e páginas de 20. Miniaturas derivadas de até 160 px são validadas e armazenadas pela Edge Function; registros antigos podem gerar miniatura sob demanda pelo mestre ou remetente. URLs assinadas e testes cobrem mídias próprias, pixel art compartilhada e imagens de NPC liberados/não liberados. Build, 64 testes unitários, 1 E2E, 169 verificações SQL e fluxo local de upload, geração de miniatura e deduplicação passaram. Manual correspondente: upload e biblioteca de imagens; os manuais no README serão elaborados na F11.1 e revisados na F12.5.
- [x] **F3.9** Inserção no texto: legenda editável tocando sobre a imagem, código `midia:ID` oculto, e comando `/imagem` com busca e miniatura.
  - *Depende de:* F3.8, F6.4 (mecanismo do `/`). Pode ser feita antes, com a busca só por imagens.
  - *Pronto quando:* `/imagem cidade` lista as imagens com etiqueta "cidade", e a legenda editada é gravada.
  - *Situação:* criado o editor de texto com imagens (`EditorTextoImagem`) usado na descrição das entradas e nas anotações da ficha — maestrias e perícias seguem sem imagens, conforme a spec. O botão "Inserir imagem" abre o seletor da F3.8; o comando `/imagem` busca por nome e etiqueta (com miniatura, setas e Enter) e também aceita o filtro `/imagem/etiqueta/nome`. A imagem é gravada como `![legenda](midia:ID)` em linha própria; na prévia o código fica oculto, a imagem usa URL assinada e a legenda é editável tocando sobre ela, gravando de volta no markdown. Na validação local foram encontrados e corrigidos dois problemas de ambiente/código: o banco local precisou dos usuários autorizados restaurados e a Edge Function de upload passou a ler o multipart pela requisição original, pois o runtime não parseia formulários reconstruídos. Build, 81 testes unitários e 1 E2E passaram; upload, `/imagem`, legenda editável e salvamento foram validados manualmente pelo usuário.
- [x] **F3.10** Registro de referências (`midia_referencias`) ao salvar texto. Apagar imagem só pelo mestre, com aviso se estiver em uso.
  - *Pronto quando:* imagem em uso não é apagada sem confirmação, e imagem removida do texto continua na biblioteca.
  - *Situação:* Concluída em 17/10/2026. Função SQL `sincronizar_referencias_midia` (security definer) atualiza `midia_referencias` ao salvar anotações e descrição de entradas, ignorando ids de imagens já apagadas; imagem removida do texto perde a referência, mas a mídia permanece na biblioteca. No `SeletorImagens`, o mestre vê "Apagar imagem" com confirmação que avisa a quantidade de usos; a exclusão remove a linha em `midias` (cascade nas referências) e os arquivos do Storage. Validado manualmente pelo usuário.
- [x] **F3.11** Links temporários de acesso ao Storage, gerados só para imagem visível ao usuário. Suíte de permissão de imagens.
  - *Pronto quando:* imagem oculta de NPC não gera link para o jogador, e o teste confirma o caso.
  - *Situação:* Concluída em 17/10/2026. Os links já eram temporários (`createSignedUrl` com expiração de 900s) e a política `storage_ler` já impedia a leitura de objetos cuja `midia` não é visível ao usuário via `midia_visivel`/RLS de `midias`. Adicionada a suíte `supabase/tests/testes_links_imagens.sql` com fixtures de PC, NPC liberado e NPC não liberado: mestre acessa as 3 imagens; jogador acessa as dos dois primeiros e não acessa a do NPC oculto — confirmando que imagem oculta de NPC não gera link para o jogador.
- [x] **F3.12** Imagens da ficha: ícone (até 128 px, exibido em 32 × 32) e retrato (escolha de 128 a 1600 px, padrão 1080, com atalhos 128, 256, 512, 1024, 1080 e 1600). Enviar ou escolher da biblioteca. Trocar mantém a anterior na biblioteca.
  - *Depende de:* F3.4, F3.8.
  - *Pronto quando:* o retrato mostra o seletor de tamanho com a prévia e o peso estimado.
  - *Situação:* Concluída em 17/10/2026. Seção "Imagens da ficha" na ficha do PC com cartões de ícone (≤128 px, exibido 32×32) e retrato; envio ou escolha da biblioteca via upsert em `imagens_personagem`, mantendo a mídia anterior na biblioteca. `UploadImagem` ganhou `faixaTamanho` com slider 128–1600, atalhos e padrão 1080, prévia com dimensões e peso estimado. Toggle "Visível ao jogador" preparado para NPC/mestre. Validado manualmente pelo usuário.
- [x] **F3.13** Imagem padrão no lugar do ícone e do retrato de NPC enquanto a imagem não estiver visível ao jogador.
  - *Depende de:* F3.12.
  - *Pronto quando:* o jogador vê a imagem padrão, e não a imagem oculta.
  - *Situação:* Concluída em 17/10/2026. Migração `20261214090000` cria trigger que registra `midia_referencias` (origem `imagem_personagem`) em insert/update/delete de `imagens_personagem`, com backfill — antes a imagem da ficha não ficava visível para outros usuários. Novo `ImagemFichaOuPadrao`/`ImagemFichaVisual` renderiza a imagem visível ou um placeholder SVG padrão; montado no cabeçalho da ficha (retrato 96×96). O jogador só recebe imagens visíveis via RLS, então NPC oculto mostra a padrão. Validado: retrato aparece no topo da ficha; caso de NPC oculto será exercitado quando a aba NPC existir (F2.14/F2.16).
- [x] **F3.14** Espaço usado do armazenamento na tela do mestre.
  - *Pronto quando:* o mestre vê o total usado em relação ao limite de 1 GB.
  - *Situação:* Concluída em 17/10/2026. Função SQL `espaco_usado_storage()` (security definer, restrita ao mestre) soma `midias.bytes` + `pdfs_sistema.bytes`; caso de permissão adicionado à suíte SQL. `TelaCadastroJogadores` exibe "X de 1 GB usados (Y%)" com barra de progresso via `formatarEspacoUsado`. Validado manualmente pelo usuário.

## F4. Itens

- [x] **F4.1** Migração e tipos de item, com ID de 10 caracteres gerado no cliente e validado no banco. Categoria, dado da arma e bônus entram na F2R.6.
  - *Pronto quando:* ID com menos de 10 caracteres é recusado, e ID repetido também.
  - *Situação:* Concluída em 14/12/2026. O schema já tinha `itens.id text primary key check (^[A-Za-z0-9]{10}$)` desde a v1.26 e os tipos já estavam em `database.ts` — nenhuma migração nova foi necessária. Novo `src/features/itens/itens.ts` com `gerarIdItem()` (10 chars alfanuméricos via `crypto.getRandomValues`, para usar na criação da F4.2) e teste unitário. `testes_fichas.sql` cobre ID curto e ID repetido recusados. De quebra, o setup da suíte ficou determinístico: limpa `bonus_ficha`, `maestrias_personagem`, `pericias_personagem` e `caminhos_personagem` dos fixtures no início e os inserts de maestrias/perícias ganharam `on conflict`/guarda — a suíte agora pode rodar repetidas vezes no mesmo banco sem FAIL. Build, 122 testes e 6 E2E passam.
- [x] **F4.2** Criação: jogador cria na própria ficha, mestre cria no armazém. Escolha da categoria (item ou equipamento); equipamento aceita dado da arma e bônus.
  - *Pronto quando:* o teste confirma o destino de cada papel.
  - *Situação:* Concluída em 14/12/2026. `itens.ts` ganhou `criarItem` (gera o ID de 10 caracteres no cliente; `personagem_id` nulo = armazém) e `buscarItensArmazem`; `FormularioItem` compartilhado (nome, categoria, descrição e, para equipamento, dado da arma da lista DADOS e bônus). Na ficha do PC, a aba Itens mostra o formulário só para o jogador dono (`papel === 'jogador' && tipoPersonagem === 'PC'` em `FichaCompleta`); o mestre cria pela nova aba "Armazém" de `TelaCadastroJogadores` (`AbaArmazemMestre`, lista agrupada com o ID visível). Suíte SQL confirma os destinos: jogadora cria ativo na própria ficha, não cria no armazém/em PC alheio/em NPC; mestre cria sem dono. E2E novo `itens.spec.ts` cobre os dois fluxos na interface. Build, 122 testes, suíte SQL e 7 E2E passam.
- [x] **F4.3** Reivindicar item pela função SQL, em uma única operação. Campo para digitar o ID na aba Itens.
  - *Pronto quando:* duas reivindicações simultâneas do mesmo item deixam só uma vencedora.
  - *Situação:* Concluída em 14/12/2026. A função `reivindicar_item` já existia (update atômico `where personagem_id is null` + `pode_editar_ficha` no destino). `itens.ts` ganhou `reivindicarItem` (RPC) e a aba Itens do jogador mostra o campo "ID do item para reivindicar" (10 caracteres) ao lado do formulário de criação. Suíte SQL cobre: reivindicação bem-sucedida, item já na ficha recusado, destino em PC alheio recusado e a disputa — a segunda reivindicação do mesmo item falha. E2E `itens.spec.ts` estendido: o mestre cria no armazém, o jogador reivindica pelo ID e o equipamento aparece na ficha. Build, 122 testes, suíte SQL e 7 E2E passam.
- [x] **F4.4** Transferir entre PCs e retirar, por funções SQL com permissão. Tela de transferir para o jogador. O mestre entrega item do armazém ou de NPC a um PC, e o item passa a seguir as regras de item de PC (spec 6.7).
  - *Pronto quando:* PC arquivado não transfere nem reivindica, e retirada só é feita pelo mestre.
  - *Situação:* Concluída em 14/12/2026. `transferir_item`/`retirar_item` já existiam; migração nova `20261217092000_entregar_item.sql` cria `entregar_item` (só mestre; origem armazém ou NPC; destino PC ativo ou NPC — ajuste do dono para simular loot; PC arquivado continua recusado; desliga `visivel_ao_jogador` — o item segue as regras do destino; recusa item de PC, que só sai por retirada). `itens.ts` ganhou `transferirItem`, `retirarItem`, `entregarItem` e `listarPcsDestino` (PCs ativos, nome público pelo RLS). UI: `AcoesItemFicha` com três modos — "Transferir" por item na aba Itens do jogador (select de PCs ativos, sem o PC de origem), "Retirar" por item para o mestre em qualquer ficha e "Entregar" por item no armazém (destino PC ou NPC). `database.ts` atualizado com a função nova (sem CLI do Supabase nesta máquina, assinatura adicionada à mão). Suíte SQL cobre transferência entre PCs, destino arquivado recusado, item alheio recusado, retirada só do mestre, entrega de armazém/NPC e as recusas de `entregar_item`; E2E `itens.spec.ts` cobre o ciclo completo criar → reivindicar → entregar → retirar, incluindo entrega a NPC. Build, 122 testes, suíte SQL e 8 E2E passam.
- [x] **F4.5** Pendência de itens de PC arquivado: retirar ou deixar com o personagem. Fica aberta até o mestre decidir, mesmo offline.
  - *Pronto quando:* a pendência continua aberta depois de recarregar, e some só depois da decisão.
  - *Situação:* Concluída em 14/12/2026. `decidir_pendencia_itens` já existia (só mestre, decisions 'retirar'/'deixar', marca `resolvido_em`). `pendencias.ts` ganhou `quantidadeItens` (conta os itens da ficha pendente) e `decidirPendenciaItens`; a seção Pendências do mestre agora mostra "N itens na ficha arquivada" com os botões "Retirar para o armazém" e "Deixar com o personagem", que resolvem e recarregam a lista. A decisão também está acessível pela ficha arquivada indiretamente (a pendência fica na home do mestre até decidir — spec permite decidir a qualquer momento). Suíte SQL cobre: pendência invisível ao jogador, item parado até a decisão, 'retirar' devolve ao armazém, 'deixar' mantém, pendência resolvida e decisão duplic/null recusada. E2E novo `pendenciaItens.spec.ts`: mestre marca PC como morto, vê a pendência com a contagem, decide "deixar" e ela some; o PC é reativado e o item apagado ao final. Build, 122 testes, suíte SQL e 8 E2E passam.
- [x] **F4.6** Ativar e desativar itens, aba de inativos e flag "visível ao jogador" em itens de NPC.
  - *Pronto quando:* item oculto de NPC, e a imagem dele, não aparecem para o jogador.
  - *Situação:* Concluída em 14/12/2026. Migração `20261217094000_item_visivel_so_npc.sql`: trigger `validar_visivel_item` (a flag só vale em item de NPC, mesmo critério dos textos) e `retirar_item`/`decidir_pendencia_itens` passam a zerar a flag ao devolver ao armazém. Ativar/desativar e a flag são updates diretos (`itens_editar` já limita ao dono da ficha ativa e ao mestre); `itens.ts` ganhou `definirAtivoItem` e `definirVisivelItem` com checagem de linha afetada. `AbaItensFicha` mostra "(inativo)", botão Ativar/Desativar (dono ou mestre) e checkbox "Visível ao jogador" (só mestre em NPC); os grupos Ativos/Inativos por categoria já existiam desde a F2R.11. `FichaNpcLeitura` agora lista os itens visíveis do NPC (o RLS já filtrava; só faltava a UI). Suíte SQL cobre toggle do dono, bloqueios em armazém/NPC/PC alheio, flag recusada em PC e armazém (até para o mestre) e o ciclo oculto→visível→some. E2E `npc.spec.ts` estendido: mestre liga a flag na ficha do NPC, jogador vê o item, mestre desativa e some, reativa e volta. Build, 122 testes, suíte SQL e 8 E2E passam.
- [x] **F4.7** Suíte de permissão de itens: armazém, ativo, inativo, NPC e PC arquivado.
  - *Pronto quando:* todos os testes de itens passam.
  - *Situação:* Concluída em 14/12/2026. Seção "PERMISSÃO DE ITENS (F4.7)" nova em `testes_fichas.sql`, consolidando o que as seções F4.2–F4.6 já cobriam e fechando as lacunas: jogadora não lista/altera/apaga item do armazém; dono de PC arquivado lê os itens mas não edita, não reivindica para a ficha morta e não transfere; mestre desativa item de PC ativo, retira item inativo e item de PC arquivado (volta ao armazém sem apagar). Itens de NPC com flag já estavam cobertos na F4.6. Sem código novo — só testes. Suíte limpa junto com login e links/imagens.
- [x] **F4.9** Lista de itens (aba Itens da ficha e Armazém do mestre) com busca por nome e paginação (F0.9). Abas de ativos e inativos, com os grupos Itens e Equipamentos.
  - *Depende de:* F0.9, F4.6.
  - *Pronto quando:* a busca encontra o item pelo nome, e a lista pagina com mais de 20 itens.
  - *Situação:* Concluída em 14/12/2026. Novo `GradeItens` (`src/features/itens/`) com abas Ativos/Inativos (com contagem), busca por nome (`filtrarPorNome`, sem acento/caixa) e paginação de 20 (`obterPagina`, F0.9); dentro da página os itens seguem agrupados em Equipamentos e Itens. `AbaItensFicha` e `AbaArmazemMestre` passaram a usá-lo — o armazém ganhou `ativo` no tipo/busca. E2E novo em `itens.spec.ts`: 25 itens semeados via API, confere as abas, "Página 1 de 2", busca pelo nome e navegação. O E2E do NPC foi ajustado: item desativado migra para a aba Inativos (o toggle de reativar acontece lá). Build, 122 testes e 9 E2E passam.
- [x] **F4.8** Imagem do item: enviar ou escolher da biblioteca, tamanho de ícone. Imagem de item de NPC segue a flag de visibilidade. Trocar mantém a anterior na biblioteca.
  - *Depende de:* F3.4, F3.8, F4.6.
  - *Pronto quando:* a imagem de item oculto não aparece, e a troca não apaga o arquivo anterior.
  - *Situação:* Concluída em 17/12/2026. `itens.midia_id` passa a ser exibido por `ImagemItemEditor` (upload via `UploadImagem` com lado maior 128px ou escolha na biblioteca via `SeletorImagens`), disponível para dono/mestre na ficha e no armazém; `imagensItem.ts` resolve a URL assinada e o trigger `trg_referencia_imagem_item` mantém `midia_referencias` — por isso a imagem de item de NPC oculto fica inacessível ao jogador (RLS de `midias`/storage) e liberada junto com a flag. Trocar de imagem só troca `midia_id`: o arquivo anterior permanece na biblioteca. `FichaNpcLeitura` exibe o ícone 32×32. Suíte SQL cobre permissão, imagem oculta e preservação da mídia na troca; E2E do NPC semeia uma imagem real pela Edge Function, escolhe na biblioteca e confere a mídia invisível→visível junto com a flag. Build, 122 testes e E2E passam.

## F5. Relações e afinidade

- [x] **F5.1** Migração e tipos de relação, com afinidade de 1 a 10 e nota curta.
  - *Pronto quando:* afinidade fora de 1 a 10 é recusada.
  - *Situação:* Concluída em 14/12/2026. A tabela `relacoes` já existia desde o schema v1.26 com `afinidade smallint check (between 1 and 10)`, `nota_curta`, `unique (personagem_id, alvo_id)` e veto a relação consigo mesmo — nenhuma migração nova foi necessária. `testes_fichas.sql` ganhou a seção "Relações (F5.1)" cobrindo afinidade 0 e 11 recusadas, relação consigo mesmo recusada, duplicada recusada e 10 aceita (146 verificações, sem FAIL).
- [x] **F5.2** Tela de relações: nome, ícone e afinidade, com edição conforme a permissão. Nota curta editável por quem tem permissão sobre a relação.
  - *Depende de:* F5.1.
  - *Pronto quando:* jogador vê só as próprias relações, e não as de NPC não liberado. Se a relação aponta para outro PC, o jogador vê só o nome.
  - *Situação:* Concluída em 14/12/2026. `relacoes.ts` novo com CRUD e `listarAlvosRelacao` (o RLS já devolve só alvos visíveis: PCs e NPCs liberados para o jogador, tudo para o mestre). `AbaRelacoesFicha` reescrita: cada relação mostra ícone (`ImagemFichaOuPadrao`), nome, tipo, corações e nota; quem pode editar (mestre ou dono do PC, via `podeEditar` da `FichaCompleta`) altera afinidade 1–10 e nota curta inline e remove; formulário "Adicionar relação" com seletor de alvo, afinidade e nota. Para PC alvo o jogador continua vendo só o nome (a ficha do outro PC nunca é linkada). E2E novo `tests/e2e/relacoes.spec.ts`: NPCs semeados como mestre, jogador adiciona relação ao liberado (o oculto não aparece no seletor), vê corações e nota, edita a afinidade; limpeza via mestre. Build, 121 testes e 4 E2E passam.
- [x] **F5.3** Avisos de afinidade pelo canal privado `afinidade:<id>`, sem gravação, com a frase da spec (por exemplo, "Luca aumentou em 1 coração com Icarus.").
  - *Pronto quando:* o aviso chega ao mestre, não chega a outro jogador, e não aparece no chat. Alterações feitas pelo próprio mestre não geram aviso.
  - *Situação:* Concluída em 17/12/2026. `avisos.ts` com `enviarAviso`/`ouvirAvisos`/`fraseAvisoAfinidade`. Como o jogador não pode assinar o canal privado para fazer broadcast (a leitura é restrita), o envio é via RPC `enviar_aviso_realtime` (migração `20261217096000`) que chama `realtime.send()` — security invoker, então a RLS de `realtime.messages` decide quem publica. `AbaRelacoesFicha` envia o aviso só quando `papel === 'jogador'` e a afinidade muda de fato (delta ≠ 0), com a frase da spec; edições do mestre não geram aviso. `AvisosMestre` (na home do mestre) assina `afinidade:<id>` de todos os PCs — com `realtime.setAuth` explícito, necessário porque a sessão injetada/persistida não propagava o token ao Realtime — e mostra toasts de 15s. Jogadores não leem o canal (policy `rt_afinidade_ler` é só do mestre). Suíte SQL cobre publicação do dono, recusa de estranhos e do mestre, e leitura só do mestre; E2E `relacoes.spec.ts` confere o toast no mestre em tempo real. Build, 122 testes e 9 E2E passam.
- [x] **F5.4** Avisos de transferência pelo canal `transferencia:<origem>:<destino>`, sem gravação e sem nomear o item.
  - *Depende de:* F4.4.
  - *Situação:* Concluída em 18/12/2026. `avisos.ts` ganhou `topicoTransferencia`/`fraseAvisoTransferencia` ("X mandou algo para Y.") e `AvisosRealtime`/`AvisosJogador`/`AvisosMestre` compartilhados. `AcoesItemFicha` envia o aviso só no `transferir_item` bem-sucedido, para o canal do par (jogadores) e para o canal único `avisos:mestre` (migração `20261218000000` — um canal por par de PCs gerava N² canais e estourava o `ChannelRateLimitReached` do Realtime; a RLS do canal do mestre confere `origem`/`destino` do payload via `eh_dono`). Jogador assina os pares do próprio PC; mestre assina `afinidade:<id>` + `avisos:mestre`. Sem nome do item e sem persistência, como manda a spec. Suíte SQL cobre publicação/leitura dos canais de par e do canal do mestre; E2E `avisos.spec.ts` transfere um item pela interface e confere o toast nos dois jogadores e no mestre. Build, 122 testes, SQL sem FAIL e 10 E2E passam.
  - *Pronto quando:* o aviso chega ao mestre e aos dois jogadores, sem o nome do item.
- [x] **F5.5** Suíte de permissão de relações e canais privados.
  - *Pronto quando:* todos os testes passam.
  - *Situação:* Concluída em 18/12/2026. Nova seção "RELAÇÕES — PERMISSÃO (F5.5)" em `testes_fichas.sql` cobre a matriz completa: jogador vê só as próprias relações com alvo visível (NPC oculto some), não cria relação em ficha alheia nem com alvo invisível, cria com PC, edita só as próprias e não toca nas alheias; mestre vê tudo. A suíte **achou um bug real**: a policy `relacoes_escrever ... for all` tinha USING permissivo que também valia para SELECT (a checagem de alvo visível nunca filtrava para o dono), e a subconsulta de alvo não aplicava o RLS de `personagens` (expressões de policy rodam como dono da tabela). Migração `20261218010000` divide a policy por comando (select/insert/update/delete) e torna a visibilidade do alvo explícita (PC sempre; NPC só se `liberado_ao_jogador`); o delete não exige alvo visível para permitir remover relação de alvo que ficou oculto. Canais privados já cobertos na F5.3/F5.4 (afinidade, par de transferência e `avisos:mestre`). 271 verificações SQL sem FAIL, 10 E2E passam.

## F6. Lore

- [x] **F6.1** Migração e tipos de nós da lore, com ciclo bloqueado pela trigger.
  - *Pronto quando:* mover uma pasta para dentro dela mesma é recusado.
  - *Situação:* Concluída em 18/12/2026. A estrutura já existia no schema v1.26 (`nos_lore` com `pai_id`, `tipo` pasta/documento, `ano_mundo`/`texto_data`/`posicao_ano`, checks de documento-com-pai e consistência ano/posição; `liberacoes_lore` com modo recursivo/so_no; `links`; triggers `validar_no_lore`, `validar_ciclo_lore` e `validar_liberacao`; policies de leitura por liberação e escrita só do mestre) e os tipos já estavam em `database.ts` — nenhuma migração nova foi necessária. `testes_fichas.sql` ganhou a seção "NÓS DA LORE (F6.1)" reexecutável: mestre cria pasta e documento, documento sem pasta recusado, pasta dentro de documento recusada, ciclo (dentro de si e de descendente) recusado pela trigger, mover para a raiz permitido, e jogadora não cria/edita/apaga nó. 280 verificações sem FAIL.
- [x] **F6.2** Árvore de pastas e documentos, sem limite de profundidade, com criar, renomear, mover e apagar pelo mestre. Pastas podem ter data opcional. Apagar pasta com documentos pede o destino, ou confirmação digitando o nome.
  - *Pronto quando:* a árvore abre, a pasta com data mostra a data, e apagar com documentos exige a escolha.
- [x] **F6.3** Liberação por ficha, com allowlist em `liberacoes_lore`. Diálogo ao liberar uma pasta: "Liberar tudo" (recursivo, inclusive o que for criado depois) ou "Selecionar" (árvore com caixas de marcação, só o marcado, sem filhos). Liberar documento isolado e revogar.
  - *Pronto quando:* PC novo não herda liberações, e revogar faz o nó sumir para o jogador.
- [x] **F6.4** Links com `/`: busca em índice local, com o caminho de cada nó, que também encontra NPCs, PCs e itens. Gravação como `lore:ID`, de modo que mover o nó não quebra o link. Teclado: setas e Enter. Celular: lista logo abaixo do cursor. Spec v1.39: a origem `maestria` do link aponta para `maestrias_personagem.id`.
  - *Pronto quando:* mover o nó não quebra o link, e o `/` encontra nomes repetidos pelo caminho.
- [x] **F6.5** Exibição dos links: nome do destino, "conteúdo não liberado" sem o nome, "conteúdo removido", e a lista "Referenciado por" no fim do documento. Link para PC mostra o nome, e abre a ficha só para o dono e o mestre. Na ficha de PC, a lista "Citado em" para o dono e o mestre. Um link não libera nada.
  - *Pronto quando:* o título de um nó não liberado não aparece para o jogador, e a lista "Referenciado por" só mostra nós visíveis.
  - *Backlog (pedido do usuário em 18/12/2026):* dar separação/etiqueta visual aos links — no seletor do `/` destacar o tipo do alvo (Lore/PC/NPC/Item) e, na exibição, um marcador de tipo junto ao nome do destino. **Entregue nesta tarefa:** etiqueta colorida por tipo no seletor do `/` e ao lado do nome resolvido.
  - *Situação:* Concluída em 19/12/2026. RPC `resolver_link` (security definer) aplica as regras de leitura de cada tipo e devolve nome só quando visível — "oculto" nunca traz título, "removido" cobre destino apagado; `LinkInterno` renderiza os três estados dentro do `MarkdownTexto` (schemes `lore:`/`personagem:`/`item:` liberados no sanitize/urlTransform); `ReferenciadoPor` ao fim do editor de documento e `CitadoEm` na ficha de PC (dono e mestre). Um link não libera nada — é só rótulo. 7 checks SQL novos; E2E `loreLinksExibicao.spec.ts` cobre os três estados, "Citado em" e "Referenciado por".
- [x] **F6.6** Ícone de pasta (pixel art, 32 × 32) e capa de documento (até 1600 px). Capa aparece no topo, com toque para ampliar em tela cheia. Texto com imagens embutidas (`midia:ID`), com o botão "Inserir imagem".
  - *Depende de:* F3.4, F3.9.
  - *Pronto quando:* a capa amplia em tela cheia, e o texto guarda `midia:ID`.
  - *Situação:* Concluída em 19/12/2026. `ImagemNoEditor` (mesmo padrão do item: enviar ou biblioteca, lado maior 32 para ícone de pasta e 1600 para capa) grava `nos_lore.midia_id`; trigger `trg_referencia_imagem_no` registra `midia_referencias` origem `no_lore`, então a imagem segue a visibilidade do nó (segredo não vaza). Ícone 32×32 pixelado na árvore; capa no topo do editor de documento com toque para tela cheia (`.lore-capa-ampliada`); "Inserir imagem" no editor abre o `SeletorImagens` e grava `![nome](midia:ID)` via `ComandoLinkHandle.inserirMarkdown` (o `ComandoLink` virou `forwardRef`). 3 checks SQL novos; E2E `loreImagem.spec.ts` cobre ícone, capa, tela cheia e a inserção. De quebra: `pcDoJogador` dos specs de lore passou a filtrar `ativo=eq.true` — um PC inativo leftover fazia a suíte falhar de forma intermitente.
- [x] **F6.10** Barra de pesquisa na aba Lore, pelo título, com o mesmo índice local do `/` (F6.4). O resultado mostra o caminho de cada nó.
  - *Depende de:* F6.4, F0.9.
  - *Pronto quando:* a busca encontra documento em pasta aninhada, e não mostra nó não liberado ao jogador.
  - *Situação:* Concluída em 19/12/2026. Campo "Buscar na lore" no topo da aba (vale para as visões Árvore e Tempo): filtra `nos_lore` pelo título — a lista já vem filtrada pelo RLS, então nada não liberado aparece — e cada resultado mostra o caminho completo (`caminhoDoNo`) com tipo pasta/doc; documento abre o editor direto, pasta é só rótulo. Clicar no resultado usa o mesmo `edicao` da árvore. E2E `loreBusca.spec.ts` cobre documento em pasta aninhada, caminho e "nenhum resultado". De quebra: `EdicaoDocumento` ganhou `key` com conteúdo/ano/data — reabrir o documento antes do refetch da árvore mostrava o texto antigo (o `useState` inicial não acompanha props); e o `finally` do `npc.spec.ts` passou a apagar de verdade os NPCs de teste (a limpeza antiga usava `like.E2E NPC*` e falhava por FK em `itens`, entupindo a lista paginada do jogador).
- [x] **F6.11** Paginação nas listas da lore (documentos de uma pasta e lista "sem data").
  - *Depende de:* F0.9.
  - *Pronto quando:* pasta com mais de 20 documentos pagina, sem perder a ordem.
  - *Situação:* Concluída em 19/12/2026. Novo `Paginacao` compartilhado (`src/shared/Paginacao.tsx`, fatias de 20 via `obterPagina` — mesmo padrão de itens/imagens) aplicado em dois pontos: os filhos de cada pasta na árvore (`FilhosDaPasta`, estado de página por pasta, ordem `ordem`+`titulo` preservada) e a lista "Sem data" da linha do tempo. E2E `lorePaginacao.spec.ts` semeia 21 documentos e confere página 1/2, ordem e a paginação do "Sem data".
- [x] **F6.7** Linha do tempo: ano do mundo (aceita negativo), texto de exibição, posição fracionária, inserção "antes de" e "depois de", redistribuição quando as posições ficam próximas. Lista "sem data" separada, e o mestre preenche o ano para entrar na linha. Evento secreto não aparece para o jogador.
  - *Pronto quando:* inserir "antes de" calcula a posição sozinho, e documento sem ano fica só na lista "sem data".
  - *Situação:* Concluída em 19/12/2026. Nova visão "Linha do tempo" na aba Lore do mestre (toggle Árvore/Tempo): documentos com `ano_mundo` agrupados por ano (negativo vira "a.C."), ordenados por `posicao_ano` fracionária; "sem data" em lista separada com "Definir data". `calcularPosicionamento` em `lore.ts` calcula o ponto médio entre vizinhos (início/fim de ano quando não há referência) e redistribui o ano inteiro quando a folga fica abaixo de 1e-6. O formulário "Data" ganhou o seletor "Posição no ano" (manter/início/antes de/depois de/fim). 3 testes unitários novos; checks SQL cobrem ano negativo, posição sem ano recusada e escrita só do mestre; E2E `loreTempo.spec.ts` cobre grupos, sem data→data e posição. Evento secreto não aparece ao jogador pelo mesmo RLS de `nos_lore` (a visão do jogador entra na F7.2).
- [x] **F6.8** Arrastar um evento na linha do tempo, mudando só a posição dele.
  - *Pronto quando:* os outros eventos mantêm a posição.
  - *Situação:* Concluída em 19/12/2026. Linhas da linha do tempo são `draggable`; a metade da linha decide antes/depois e `calcularPosicionamento` grava só o `posicao_ano` do evento arrastado — os demais só mudam quando há redistribuição por posições apertadas (mesma regra da F6.7). E2E confirma a inversão de ordem ao arrastar.
- [x] **F6.9** Suíte de permissão de lore: links, liberação, linha do tempo e regra de "um link não libera nada".
  - *Pronto quando:* todos os testes passam.
  - *Situação:* feita em 19/12/2026. **Validada pelo dono em 19/12/2026.** Nova suíte `supabase/tests/testes_lore.sql`, com 34 verificações, todas passando no Supabase local. É reexecutável e limpa as próprias fixtures (prefixo `f69`) no início e no fim. Só testes: nenhuma regra mudou.
    - **Liberação:** a recursiva cobre filhos, netos e documentos criados depois. "Só o nó" mostra a pasta sem os filhos. Outra jogadora não vê a lore nem as liberações da dona. Revogar tira a subárvore na hora. Lore não é liberada para NPC.
    - **Escrita:** só o mestre. A jogadora não cria liberação nem documento, e não renomeia, reposiciona ou apaga documento liberado.
    - **Linha do tempo:** o evento secreto do mesmo ano não aparece para a jogadora, e o ano negativo aparece. O mestre vê os dois eventos.
    - **Links:** a jogadora lê o link que parte de um documento liberado, mas o destino secreto continua oculto. `resolver_link` devolve "oculto" sem título e "removido" para nó apagado. NPC não liberado fica oculto e PC mostra o nome. "Referenciado por" não mostra links que partem de um segredo. A jogadora não cria link com origem na lore nem linka um nó na própria anotação.
    - **Imagens:** a capa do documento secreto não vaza, e a capa liberada deixa de ser visível depois da revogação.

## F7. Conhecimentos

- [x] **F7.1** Conhecimentos criados pelo jogador, com texto e imagens embutidas. Imagens só pelo dono da ficha.
  - *Depende de:* F2.8.
  - *Pronto quando:* o dono edita, e o mestre lê.
  - *Situação:* Concluída em 19/12/2026. `AbaConhecimentosFicha` virou CRUD: "Novo conhecimento" + Editar/Apagar por item, só quando `papel === 'jogador'` (a ficha do jogador é sempre a dele; o mestre só lê). O formulário usa `EditorTextoImagem` (mesmo das anotações: `/imagem`, biblioteca, enviar) e grava `midia:ID` no markdown. Migração `20261221000000`: `sincronizar_referencias_midia` aceita origem `conhecimento` quando `pode_editar_ficha` da ficha dona, e trigger `trg_limpar_referencias_conhecimento` limpa `midia_referencias` no delete — `midia_visivel()` já cobria a origem, então a imagem só aparece para dono e mestre. 8 checks SQL novos; E2E `conhecimentos.spec.ts` cobre criar/editar/apagar.
- [x] **F7.2** Conhecimentos liberados pela lore, como referências vivas: o jogador vê a versão atual do documento, e a revogação faz o item sumir da aba.
  - *Depende de:* F6.3.
  - *Pronto quando:* a revogação remove o item da aba Conhecimentos do jogador.
  - *Backlog (pedido do usuário em 18/12/2026):* renomear a aba **Conhecimentos → Lore** para todos (hoje o mestre já vê "Lore" na tela inicial e o jogador vê "Conhecimentos" na ficha; padronizar como "Lore"). **Entregue nesta tarefa:** a aba da ficha virou "Lore" para todos os papéis.
  - *Situação:* Concluída em 19/12/2026. `buscarLoreLiberada` lista os documentos cobertos pelas `liberacoes_lore` **daquela ficha** — `so_no` só o nó, `recursivo` o nó e descendentes (`idsCobertosPorLiberacoes`, puro e testado; o RLS de `nos_lore`/`liberacoes_lore` já filtrava, mas por qualquer PC do jogador, então a cobertura é refinada por `personagem_id`). Cada item mostra título, caminho (`caminhoDoNo`) e data, com o `conteudo_md` atual renderizado — referência viva de verdade; revogar some com o item no próximo carregamento. Aba renomeada para "Lore" (rótulo, h2 e grupo "Liberados na lore" / "Seus textos"). E2E `loreVivaJogador.spec.ts` cobre liberar→ver→editar→revogar→sumir.

## F8. Guia e sistema de jogo

- [x] **F8.1** Guia da aventura: um guia por sessão, com título e data. Modelo de seções (sinopse, objetivos, cenas, NPCs envolvidos, lore relacionada, itens e recompensas, checklist), que o mestre pode editar, apagar e completar. Links com `/`.
  - *Depende de:* F6.4.
  - *Pronto quando:* o jogador não vê nenhum guia.
  - *Situação:* Concluída em 22/12/2026. Migração `20261222000000_guia_secoes.sql` cria `guia_secoes` (tipo fixo, `conteudo_md`, `ordem`, cascade) e `guia_itens` (checklist: `texto`, `feito`, `ordem`), ambas com RLS só do mestre — `guias_sessao` já existia com a mesma regra. `features/guia/guias.ts` faz CRUD de guia/seção/item; `criarGuia` já semeia as sete seções e todo guia novo abre sozinho na lista. `AbaGuiaMestre` (nova aba "Guia" na home do mestre) edita título/data, cada seção em markdown com `ComandoLink` (`/`) e "Inserir imagem", checklist com checkbox/marcar feito/editar/apagar, adicionar seção que falta e apagar guia com confirmação; links sincronizados com origem `guia` (schema `guia:` já previsto em `links`). SQL: 7 checks novos (mestre edita tudo, jogadora não lê/escreve, cascade no delete). E2E `guia.spec.ts`: fluxo completo na interface + jogadora recebe `[]` nas três tabelas via REST.
- [x] **F8.2** Lista de guias por data, com o mais recente em destaque, busca e paginação (F0.9), e opção de duplicar.
  - *Depende de:* F0.9.
  - *Pronto quando:* duplicar cria uma cópia editável com o mesmo conteúdo.
  - *Situação:* Concluída em 22/12/2026. `ListaGuias` em `AbaGuiaMestre`: busca por título sem diferenciar acentos, paginação de 20 via `Paginacao`/`obterPagina`, "· mais recente" no guia mais novo (ordem por `data` desc). `duplicarGuia` em `guias.ts` copia título+" (cópia)", data, todas as seções e os itens do checklist, e re-sincroniza os links `/` para a origem do guia novo. E2E `guiaLista.spec.ts`: 21 guias semeados via REST, duas páginas, destaque, busca, duplicar e conteúdo copiado conferido na interface.
- [x] **F8.3** Sistema de jogo: PDF de até 15 MB em pasta própria do Storage, e lista de atalhos com nome, link opcional, texto de referência opcional e ordem. Só o mestre envia e edita.
  - *Pronto quando:* só o mestre envia, e o jogador baixa o PDF e vê os atalhos.
  - *Situação:* Concluída em 22/12/2026. Sem migração — `pdfs_sistema` e `atalhos_sistema` já existiam com RLS (todos autenticados leem, só mestre escreve) e o bucket `sistema` já limita a PDF de 15 MB com path `sistema/%`. `features/sistema/sistema.ts`: `enviarPdf` valida MIME/tamanho, sobe em `sistema/<uuid>.pdf` com rollback do objeto se o insert falhar, e `urlPdf` gera URL assinada para abrir; `moverAtalho` troca `ordem` com o vizinho (subir/descer). `AbaSistema` virou aba "Sistema" nas duas homes: mestre envia/apaga PDF e gerencia atalhos (criar, editar, apagar, reordenar); jogador só vê e abre. SQL: 6 checks novos. E2E `sistema.spec.ts`: upload real de PDF, CRUD de atalhos, reordenação, jogador sem formulários e RLS bloqueando escrita direta.
- [x] **F8.4** Aba Sistema de jogo e ajuda, com o manual do papel de quem usa.
  - *Depende de:* F8.3, F11.1.
  - *Pronto quando:* o jogador vê a aba com os dois conteúdos, e o mestre também.
  - *Situação:* Concluída em 22/12/2026. `SecaoAjuda` ao fim da `AbaSistema` abre o manual do papel (`ajuda.ts`: `MANUAL_MESTRE`/`MANUAL_JOGADOR` em markdown renderizado por `MarkdownTexto`) — versão resumida de uso por aba; os manuais completos ficam para a F11.1 no README. E2E confere "Manual do mestre" e "Manual do jogador" na aba Sistema de cada papel.

## F9. Chat

- [x] **F9.1** Canal `mesa-chat` com Realtime, sem gravação no servidor. Chat da mesa só, sem conversas privadas.
  - *Pronto quando:* a mensagem chega a todos os usuários conectados, e a tabela de mensagens fica vazia.
  - *Situação:* Concluída em 22/12/2026. Sem migração — as políticas `rt_chat_*` já liberavam leitura e envio em `mesa-chat` para todo autorizado. `features/chat/`: `conectarChat` abre um canal privado com `broadcast.self` (o remetente vê o próprio eco) e `AbaChat` é a aba "Chat" nas duas homes (mensagens ao vivo, remetente, hora, auto-scroll, envio só após o join). **Dois ajustes reais:** (1) o Realtime precisa de `realtime.setAuth(token)` antes de assinar canal privado — mesmo problema da F5.3, resolvido igual; (2) sem `broadcast.self` a mensagem enviada não voltava nem para o remetente. E2E `chat.spec.ts`: duas páginas (mestre + jogador) conversam em tempo real.
- [x] **F9.2** Histórico local em Dexie, por aparelho.
  - *Pronto quando:* o histórico sobrevive a um recarregamento, e não é enviado ao servidor.
  - *Situação:* Concluída em 22/12/2026. `features/chat/historico.ts` — Dexie `chat-mesa`/`mensagens` (id, em, lida), últimas 200 mensagens, flag `lida` prepara a F9.3. `OuvinteChat` é montado nas duas homes e grava toda mensagem recebida no Dexie — é o que faz o histórico existir mesmo com o chat fechado e o contador da F9.3 funcionar. `AbaChat` passou a ler/gravar via Dexie (a tela aberta acompanha as gravações sem abrir outro canal) e seu canal próprio ficou só para envio. **Bug real encontrado:** `conectarChat` criava um canal por chamada — OuvinteChat + AbaChat na mesma página abriam dois canais no tópico `mesa-chat` e o segundo join falhava em silêncio (o E2E travava em "Conectando..."). `chat.ts` agora mantém um canal compartilhado com conjunto de ouvintes; o último `desconectar` fecha o canal.
- [x] **F9.3** Contador de não lidas e aviso visual ou sonoro com o app aberto.
  - *Pronto quando:* a mensagem chega com a aba em segundo plano e o contador aumenta.
  - *Situação:* Concluída em 22/12/2026. Badge `.chat-nao-lidas` no botão Chat das duas homes (o `OuvinteChat` segue gravando no Dexie com o chat fechado, então a contagem funciona em qualquer aba). `useNaoLidasChat` assina `ouvirMudancaNaoLidas` do `historico.ts`; abrir o chat chama `marcarTudoLido` e zera o badge. Aviso sonoro: bipe curto via WebAudio no `OuvinteChat` quando chega mensagem de outra pessoa com o chat fechado (falha em silêncio sem áudio). **Bug real:** `where('lida').equals(0)` não casava com o booleano no índice do Dexie — contador sempre zero; trocado por filtro em memória (máx. 200 linhas). E2E estendido: jogador sai da aba Chat, mestre envia, badge "1" aparece, abrir o chat zera e a mensagem aparece.
- [~] **F9.4** ⚠ Chaves de push (VAPID) geradas e guardadas como variáveis de ambiente da Edge Function.
  - *Pronto quando:* as chaves estão no painel, sem vazar para o repositório.
  - *Situação:* Par VAPID gerado com `npx web-push generate-vapid-keys` e guardado no `.env.local` (gitignored): `VITE_VAPID_PUBLICA` para o app e `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT` como referência. **Pendente manual:** cadastrar os três secrets no painel do Supabase (Edge Functions > Secrets) e fazer deploy da função — sem isso o push não é enviado.
- [x] **F9.5** Edge Function de push: envia "Nova mensagem no chat" sem o conteúdo, e não notifica quem enviou.
  - *Depende de:* F9.4.
  - *Pronto quando:* a notificação chega com o app fechado, e o texto não aparece nela.
  - *Situação:* Concluída em 22/12/2026 (código; entrega real depende dos secrets da F9.4). `supabase/functions/notify-chat`: autentica pelo JWT do gateway + `auth.getUser()` (o remetente vem do token, não do corpo — ninguém notifica em nome de outro), lê `inscricoes_push` com service_role excluindo o remetente e envia "Nova mensagem no chat" via `web-push` (payload sem conteúdo). Endpoints 404/410 são removidos. Cliente: `public/push-sw.js` dedicado (escopo `/push/`, sem conflitar com o sw.js do PWA) mostra a notificação e o clique foca/abre o app; `features/chat/push.ts` faz subscribe com a chave pública, grava em `inscricoes_push` (upsert por endpoint) e `AbaChat` chama a função após cada envio.
- [x] **F9.6** Preferência de notificação por usuário.
  - *Pronto quando:* o usuário que desliga não recebe push.
  - *Situação:* Concluída em 22/12/2026. Toggle "Receber notificações neste aparelho" na aba Chat: ligar pede permissão, assina o push-sw e grava a inscrição; desligar remove a linha de `inscricoes_push` e cancela a subscription — sem inscrição, a função não tem para onde enviar. Estado `sem_permissao` mostra aviso quando o navegador bloqueou.

## F10. Backup

- [x] **F10.1** Exportação do JSON com o escopo de cada papel (spec 10). Inclui recursos, bônus, maestrias, perícias e caminhos (spec v1.39).
  - *Pronto quando:* o JSON do jogador não contém dados de outros personagens nem de NPC não liberado.
  - *Situação:* Concluída em 22/12/2026. `features/backup/dados.ts` — `TABELAS_BACKUP` (30 tabelas: fichas, atributos, recursos, bônus, maestrias, perícias, caminhos, seções, textos, entradas, relações, notas, itens, mídias, lore, liberações, links, guias, versões, conhecimentos, sistema e configurações) e `montarJsonBackup` que faz `select *` em cada uma — **o RLS é o escopo**: o jogador recebe só o que pode ver, o mestre tudo. Ficam de fora `usuarios_autorizados` (login), `inscricoes_push` e `pendencias_mestre` (transitório). Tabelas com erro entram em `tabelas_com_erro` sem abortar o backup.
- [x] **F10.2** Exportação dos documentos e conhecimentos como `.md`, com as imagens em pasta ao lado, trocando `midia:ID` por caminho relativo.
  - *Depende de:* F3.7.
  - *Pronto quando:* o `.md` abre em um editor e as imagens aparecem.
  - *Situação:* Concluída em 22/12/2026. `features/backup/markdown.ts` — cada documento da lore e cada conhecimento vira `documentos|conhecimentos/<título>-<id8>.md` (nome sanitizado, acentos removidos, `# título` no topo); `midia:UUID` vira `imagens/<id8>.<ext>` (ext derivada do `caminho_storage`); referência sem imagem visível permanece como está.
- [x] **F10.3** Montagem do ZIP com a pasta de imagens, incluindo as que o usuário pode ver.
  - *Pronto quando:* o ZIP abre e as referências dos `.md` batem com os arquivos.
  - *Situação:* Concluída em 22/12/2026. `features/backup/zip.ts` — `zipSync` do `fflate`: `dados.json` + `.md` + `imagens/` com download de cada `midias` visível (RLS `midias_ler`/`midia_visivel` já filtra — imagem de segredo não entra). Falha de download de uma imagem não aborta o backup (conta em `imagensComErro`). Botão "Baixar backup (.zip)" na aba Sistema dos dois papéis, com resumo do que entrou. E2E `backup.spec.ts`: jogador exporta o liberado sem o segredo (e o `.md` confere), mestre exporta tudo.

## F11. Offline, acabamento e manuais

- [x] **F11.1** Manuais do jogador e do mestre no README, cobrindo a seção 11 da spec (inclui recursos, passivos e bônus manuais, maestrias e perícias estruturadas e a categoria de item). Incluir: o chat não entrega mensagem a quem estava offline, o iPhone está fora do escopo, e o projeto do Supabase pausa após 1 semana sem uso (como reativar).
  - *Pronto quando:* o README tem os dois manuais e os pontos de ênfase da seção 11.
  - *Situação:* Concluída em 22/12/2026. `README.md` tem "Manual do jogador" e "Manual do mestre" cobrindo recursos, passivos/bônus, maestrias/perícias e categoria de item, com as ressalvas pedidas: chat não entrega mensagem offline, iPhone fora do escopo e reativação do Supabase free após pausa.
- [x] **F11.2** Cache offline do shell e dos dados já carregados. Lore e fichas carregadas sob demanda, para abrir rápido.
  - *Pronto quando:* com o navegador sem rede, o app abre e mostra o último estado.
  - *Situação:* Concluída em 23/12/2026. `vite-plugin-pwa` migrado de `generateSW` para `injectManifest` com SW próprio em `src/sw.js`: precache do shell + fallback de navegação + cache de runtime manual das respostas GET de `/rest/v1/` (7 dias) e `/storage/v1/` (30 dias), com limpeza de entradas vencidas. Detalhe importante: o `cache.put` do workbox falhava silenciosamente porque o `clone()` da resposta acontecia depois de um `await`, quando a página já consumira o corpo ("Response body is already used") — o handler manual clona antes de devolver a resposta. E2E `offline.spec.ts`: ficha carrega online sob controle do SW, `setOffline(true)` + reload mostra "Passivos"/"Poder total" do cache.
- [x] **F11.3** Ajustes de toque (área de 48 × 48) e de layout para celular.
  - *Pronto quando:* a navegação funciona com o dedo em uma tela de 375 px, sem rolagem horizontal.
  - *Situação:* Concluída em 23/12/2026. CSS em `app.css`: alvos de toque de 48px em `pointer: coarse`, abas do app e da ficha quebrando linha, tabelas com rolagem interna, grades de coluna única em ≤700px e `overflow-x: hidden` no body como garantia. E2E `mobile.spec.ts` em viewport 375×812 percorre as 8 abas do mestre e as 4 do jogador conferindo `scrollWidth ≤ innerWidth`.
  - *Backlog (pedido do usuário em 22/12/2026) — editor de markdown unificado:* **entregue junto**
    1. **Cola de comandos** — `DicaMarkdown` (`<details>` discreto) embaixo dos editores: `EditorTextoImagem` (fichas, conhecimentos, anotações), documento da lore e seções do guia.
    2. **Editor unificado** — documento da lore e seções do guia ganharam alternância **Editar/Visualizar** no mesmo conteúdo (`MarkdownTexto` renderiza `midia:` e links internos); `EditorTextoImagem` já tinha prévia viva.
  - *Backlog (pedido do usuário em 22/12/2026) — ajuda contextual por aba:* **entregue junto**
    - `BotaoAjudaAba` ("?") após a nav das duas homes com guia por aba (`guias.ts`); sub-abas da ficha têm guia próprio via `BotaoAjudaSubAba` no `AbasFicha`.
    - Bug real pego pelo E2E: `<label>` envolvendo `EditorTextoImagem` em `AbaConhecimentosFicha` associava o botão "Inserir imagem" ao label — a cola com a palavra "Título" fez `getByLabel('Título')` casar com ele. Corrigido trocando o `<label>` externo por `<div>` (o editor já tem label próprio) e reescrevendo a linha de cabeçalhos da cola.

## F12. Fechamento

- [x] **F12.1** Testes unitários: lógica de permissão, itens, imagens, cor de ameaça, poder total e cálculo de passivos e recursos (spec 13).
  - *Pronto quando:* todos passam.
  - *Situação:* feita em 19/12/2026. **Validada pelo dono em 19/12/2026.**
    - **Já cobertos antes desta tarefa:**
      - cálculo de passivos, recursos, bônus e poder total (`regras.test`, `calculo.test`);
      - cor de ameaça (`paletaCorAmeaca.test`);
      - imagens (validação, ajuste, upload e biblioteca);
      - papel, cadastro e lore liberada.
    - **Nesta tarefa:** testes da camada que conversa com o banco, com um cliente Supabase falso (`src/shared/testes/supabaseFalso.ts`) que registra as consultas e as RPCs:
      - **itens:** criação no armazém ou na ficha; item comum sem dado nem bônus; reivindicar, transferir, retirar e entregar pelas RPCs; "sem permissão" quando o RLS filtra; destinos de transferência; armazém com imagem;
      - **ameaça:** poder total e cor pelas RPCs, com e sem PC de referência; nulo repassado; lista de PCs de referência;
      - **liberação de PC:** leitura por ficha; "para mim" sem filtro no app; conceder (upsert do par), mudar uma parte só e revogar só aquele jogador;
      - **liberação de NPC:** flags e visibilidade de cada parte; erro em qualquer leitura derruba a busca; cada flag e cada visibilidade vai para a coluna e a tabela certas.
    - A permissão de fato fica no banco e é coberta pelas suítes SQL (`testes_schema_v1.26`, `testes_fichas`, `testes_lore`, entre outras). Os testes do app conferem que ele pede ao banco o que deve.
    - **Checks:** 261 testes unitários (eram 234, são 27 novos), `tsc` e build.
- [ ] **F12.2** ⚠ Rodar a suíte de permissão no Supabase real, com login Google, Storage e Realtime de verdade.
  - *Pronto quando:* todos os testes passam no projeto real.
  - *Situação:* banco real montado em 20/12/2026 (projeto `uni-app-mvp`): 38 migrações e a da F12.6, as Edge Functions `validar-upload-imagem` (sem JWT) e `notify-chat`, os secrets do Web Push e as contas unipolaris@gmail.com (mestre) e pivolluz@gmail.com (jogadora). Falta rodar a suíte de permissão no projeto real.
- [x] **F12.3** Fluxos completos no navegador: login, criação de ficha, upload com formato inválido, texto com imagem na lore, liberação, versões e chat.
  - *Pronto quando:* todos passam no preview da Vercel.
  - *Situação:* fluxos completos no Supabase local em 19/12/2026. **Validada pelo dono em 19/12/2026.** **Falta rodar no preview da Vercel**, que depende da F0.7 (⚠).
    - **Já cobertos por E2E antes desta tarefa:**
      - texto com imagem na lore (`loreImagem.spec`: "Inserir imagem" grava `midia:ID`);
      - liberação (`loreLiberacao`, `loreVivaJogador`, `liberacaoPc`, `npc`);
      - versões (`ficha.spec`: salvar e restaurar);
      - chat em tempo real (`chat.spec`).
    - **Novos:**
      - `login.spec`:
        - sem sessão, o botão leva ao Google, com `provider=google` e retorno ao app;
        - e-mail que o mestre nunca cadastrou nem cria conta (a trigger da F1.1 recusa);
        - conta descadastrada pelo mestre é recusada, desconectada e não volta ao recarregar;
        - "Sair" em Mais > Sistema volta à tela de login.
      - `criacaoFicha.spec`: o mestre cadastra o e-mail em Fichas > Contas; a pessoa entra sem PC, vê "Crie seu personagem" e cria a ficha. O PC nasce ativo, é dela e continua ao recarregar.
      - `uploadInvalido.spec`:
        - o navegador recusa GIF e SVG com a mensagem do motivo, limpa o campo e não envia nada;
        - o servidor recusa GIF com nome `.png` e texto com nome de imagem (415), sem gravar mídia.
    - **Bug corrigido:** ao recusar uma conta descadastrada, o app desconecta. A tela de login voltava sem o aviso "Esta conta Google não foi cadastrada pelo mestre.", que só piscava. Agora o aviso continua depois de desconectar (`App.tsx`).
    - **Checks:**
      - E2E 70/71 na rodada completa; a falha era esse bug, e `login.spec` passou 12/12 depois da correção (3 repetições);
      - 261 testes unitários e build;
      - 2 nós de lore de teste apagados.
    - **Contas de teste:** `f123.novo` e `f123.descadastrado` ficam em `auth.users`, reaproveitadas a cada execução. A limpeza apaga o PC e os cadastros em `usuarios_autorizados`.
- [ ] **F12.4** Matriz de navegadores da spec 13: Chrome, Edge e Firefox (computador e Android), e Safari do macOS.
  - *Pronto quando:* os fluxos da F12.3 passam em cada um.
  - *Situação:* parte automatizável feita em 19/12/2026. **Validada pelo dono em 19/12/2026.**
    - **Como roda:** `npm run test:e2e:navegadores` roda os fluxos da F12.3 em quatro projetos do Playwright (`playwright.config.ts`):
      - **Edge** do Windows, o navegador instalado de verdade;
      - **Firefox** do computador;
      - **WebKit**, o motor do Safari;
      - **Android**: Chrome com tela, toque e user agent do Pixel 7, emulado.
    - Os fluxos são login, criação de ficha, upload inválido, texto com imagem na lore, liberação de lore e de PC, versões e chat. `npm run test:e2e` continua só no Chromium, com a suíte inteira.
    - **Resultado:** 52/52 nos quatro. A única falha da primeira rodada era do teste: no celular, "Relações" fica no menu Mais, e o `liberacaoPc.spec` passou a usar `irPara`.
    - **Pendente manual (⚠):** Firefox no Android, um Android real e o Safari no macOS. O WebKit aproxima o Safari, mas não o substitui.
- [x] **F12.5** Revisão final dos manuais e da spec.
  - *Pronto quando:* a spec e o README batem com o que está rodando.
  - *Situação:* revisão feita em 19/12/2026. **Validada pelo dono em 19/12/2026.** Conferido contra o código e as telas da UI.10.
    - **README:**
      - **Manual do jogador:**
        - navegação nova (barra e Mais);
        - a Ficha com cabeçalho (Vida, Estamina e PM) e as sub-abas Resumo, Habilidades, Itens, Anotações e Versões;
        - painéis, cadeado do layout e Liberação da ficha no fim;
        - Personagens e Relações em Mais;
        - criar e reivindicar itens;
        - Conhecimentos no lugar de "Lore";
        - Sistema com Aparência (eras e modo sóbrio, salva na conta) e Sair.
      - **Versões:** o texto dizia que só o mestre salvava. Na verdade o dono salva e restaura enquanto o PC está ativo, e ficam as 5 mais recentes.
      - **Manual do mestre:** navegação, abas PCs/NPCs/Contas, Referência de ameaça e selo de facção.
      - **Nova seção Testes:** unitários, E2E e a matriz de navegadores.
    - **Ajuda na tela (`ajuda.ts`):** o mesmo ajuste, em versão curta. Ficam os títulos e o texto que o `sistema.spec` confere.
    - **Spec de interface:**
      - Personagens entra no Mais do jogador;
      - Contas entra em Fichas do mestre;
      - Sair fica só em Sistema;
      - a sub-aba Anotações também mostra seções e "Citado em";
      - a Liberação fica no fim da ficha.
    - **Spec do produto v1.39:** sem mudança. A lista do que os manuais cobrem continua valendo.
    - **Pendente:** quando a F0.7 estiver feita, conferir o README contra o deploy da Vercel.

- [ ] **F12.6** Permissões dos papéis da API no banco real (pedido do dono, 20/12/2026).
  - *Pronto quando:* o app lê e grava no banco real como no local; a unipolaris@gmail.com entra como mestre em produção.
  - *Feito:* o login em produção parava em "Não foi possível verificar o acesso: [object Object]". Causa: projetos novos do Supabase não dão aos papéis da API acesso automático às tabelas do `public` (no real, o `authenticated` lia 1 de 35 tabelas). A migração `20261229000000_permissoes_papeis_api.sql` dá a `anon`, `authenticated` e `service_role` o mesmo acesso do local (tabelas, sequências e funções, também para as futuras) e mantém o `anon` sem `importar_ficha` e `gerar_id_item`. Quem filtra continua sendo a RLS, ligada nas 35 tabelas. O `App.tsx` mostra a mensagem do erro do Supabase em vez de "[object Object]".
  - *Checks:* no local, a migração não muda nada (35 de 35 tabelas, `anon` sem `importar_ficha`); suítes SQL passando (aparência 11, efeitos 23, facção 23, fichas 349, importação 41, layout 15, links e imagens 19, login 4, lore 34; a `testes_schema_v1.26`, do schema antigo de referência, já não batia); `tsc` e 337 testes unitários. No banco real, aplicada com a aprovação do dono: 35 de 35 tabelas para `authenticated`, `anon` sem `importar_ficha`, banco em dia. O dono entrou com unipolaris@gmail.com em https://uni-app-mvp.vercel.app e caiu como mestre.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**
- [ ] **F12.7** A importação ignora `visivel_ao_jogador` em PC (pedido do dono, 20/12/2026).
  - *Pronto quando:* um JSON de PC com partes marcadas como visíveis importa sem erro e grava tudo oculto, como o playbook promete.
  - *Feito:* um jogador, depois da morte do PC, importou o PC novo pelo playbook e recebeu "Só texto de NPC pode ser marcado como visível ao jogador": a IA marcou as anotações como visíveis, e a importação gravava o valor que o banco recusa em PC. A migração `20261230000000_importar_visibilidade_pc.sql` recria `importar_ficha` com a visibilidade só valendo em NPC (maestrias, perícias, cabeçalho, seções, anotações e itens). O playbook diz que, num PC, o app ignora a chave. O JSON do jogador foi corrigido à mão para não esperar o deploy.
  - *Checks:* `testes_importacao.sql` com 2 casos novos (PC de jogador com PC morto, tudo marcado como visível: importa e grava oculto); sem a migração os dois falham com a mesma mensagem do jogador, com ela 43 PASS; fichas 349, efeitos 23 e login 4 seguem passando; E2E `importacaoFicha` 3/3.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 22/12/2026.** Migração aplicada no banco real em 22/12/2026.
## F13. Interface (spec de interface v1.0)

**Base:** `spec/spec-interface-v1.0.md` (aprovada em 16/12/2026), `design/pixel/` e **`plano/contexto-interface.md` (leia antes de cada UI.x)**. Regras de produto, permissões e cálculo não mudam. Depende de F2R.11.
**Regra da fase:** ícones e emblemas pixel só via `IconePixel` e `src/ui/pixelArte.ts`. Uma branch `feature/f13-<n>-<nome>` por tarefa, a partir da `develop`.

- [x] **UI.1** Tokens Sol e Lua, tipografia (Cinzel e Inter), moldura pixel, emblemas e ícones aprovados. Arte e componente `IconePixel`.
  - *Pronto quando:* script de contraste passa para os tokens de texto; ícones e emblemas renderizam em 96, 48 e 24 px.
  - *Situação:* implementada em PR #106 (`feature/f13-1-tokens`). Correções em `feature/f13-1-correcoes-tokens`: `tokens.css` passa a ser importado em `main.tsx` (decisão do dono em 19/12/2026: tema escuro Sol e Lua em todas as telas); as 225 cores fixas do tema claro em `app.css` viraram tokens (só troca de valor, sem regra nova); `src/ui/base.css` dá aos campos nativos fora de `.campo` o visual escuro, com `:where()` para não vencer as regras das telas; retrato padrão da ficha com cores de token. O teste de tokens com `fs` compila (o `@types/node` vem pelas dependências), então ficou como está. Novo `IconePixel.test.tsx`: os 19 ícones e os 2 emblemas renderizam em 96, 48 e 24 px, com `viewBox` da grade, `crispEdges` e as quatro camadas. Rodados: `npm run build`, `npm test` e E2E completo. Conferência visual no navegador em 1024 e 375 px (Fichas, ficha aberta, Lore, Chat, Guia, Armazém, Sistema). **Validada pelo dono em 19/12/2026**, a partir dos checks e da conferência do tema escuro nas telas.
- [x] **UI.2** Shell de navegação: barra lateral no desktop, trilho no tablet, barra inferior com "Mais" no celular, contador de não lidas do chat. Destinos conforme a seção 4.1 da spec.
  - *Pronto quando:* todas as áreas atuais são alcançáveis em 390 px; E2E mobile percorre as abas do mestre e do jogador; ícones da barra são `IconePixel`; nome "UniPolaris" no título e no manifesto; página de amostra em rota de desenvolvimento mostra tokens, emblemas e ícones para conferência visual.
  - *Situação:* mesclada em PR #107. Ícones da barra em `IconePixel` e nome UniPolaris (título e manifesto) já tinham entrado em correções posteriores. Correções em `feature/f13-2-amostra`: página de amostra em `/amostra`, só no modo de desenvolvimento (`import.meta.env.DEV`, fora do pacote de produção), com os 13 tokens de cor, os pares de contraste calculados, a tipografia, os emblemas e os 19 ícones nas três famílias em 96, 48 e 24 px (`src/ui/amostra/`); cálculo de contraste em `src/ui/contraste.ts`, usado pela amostra e pelo teste de tokens; `icones-nav.svg` removido (nada o usava). O E2E mobile passa a rodar em 375 e 390 px, e o jogador percorre todos os destinos, inclusive Relações e Anotações. Rodados: `npm run build`, `npm test` (199, com 3 novos da amostra) e E2E completo 44/44. Alvos da barra inferior conferidos em 390 px (todos com 44 px ou mais). Fica fora: o botão de recolher a barra lateral ainda usa um SVG de contorno, porque não há ícone pixel para ele. **Validada pelo dono em 19/12/2026**, a partir dos checks e da página de amostra.
- [x] **UI.3** Componentes de seção: `Abas`, `Secao` expansível, `Gaveta` e `Estado` (vazio, carregando, erro), em `src/ui/`.
  - *Pronto quando:* navegação por teclado, atributos aria e `prefers-reduced-motion` testados.
  - *Situação:* componentes entregues junto com UI.4 (PR #110). Testes e correções em `feature/f13-3-componentes-teclado`: a página `/amostra` ganhou `Abas`, `AbasSimples`, `Secao` recolhível, `Gaveta` e `Estado` e passa a existir também no build do E2E (`vite build --mode e2e`, em `playwright.config.ts`); o build de produção continua sem ela (conferido no `dist`). Novo `tests/e2e/componentes.spec.ts` (7 casos): setas, Home, End, aba desabilitada pulada e um só `tabindex="0"`; `aria-selected`, `aria-controls` e `aria-labelledby`; seção com Enter e Espaço e `aria-expanded`; gaveta como diálogo `aria-modal`, foco preso no Tab, Esc fecha e o foco volta ao gatilho; estados com `status` e `alert`; `prefers-reduced-motion` zera transições e animações, e sem ele elas continuam ligadas. Em `fichaCabecalho.spec.ts`, sub-abas da Ficha pelo teclado. Correções que os testes acharam: `AbasSimples` (sub-abas da Ficha e de Fichas do mestre) não tinha navegação por setas, agora usa o mesmo hook do `Abas`; `--transicao-rapida` e `--transicao-normal` incluíam `ease`, o que tornava inválidas as transições dos componentes desde que `tokens.css` passou a ser importado (agora só a duração); a `Gaveta` pedia o foco antes de ficar visível e não o recebia com as transições ligadas (agora espera dois quadros). Rodados: `npm run build`, `npm test` (222) e E2E completo 52/52. **Validada pelo dono em 19/12/2026**, a partir dos checks e da página de amostra.
- [x] **UI.4** Registro de painéis e grade da Ficha, sem persistência: sub-abas (Resumo, Habilidades, Itens, Anotações, Versões), cabeçalho fixo com ajuste rápido de Vida, Estamina e PM.
  - *Pronto quando:* os 12 painéis da spec 5.2 renderizam nos três tamanhos de tela (inclui `caminhos`); sub-abas usam `IconePixel`, sem emoji; ajuste rápido não passa do máximo, Vida e PM não ficam abaixo de 0, Estamina aceita negativo.
  - *Situação:* mesclada em PR #110 com 11 painéis, sem `caminhos`, e sub-abas com emoji. Correções em `feature/f13-4-correcoes-ficha`: painel `caminhos` na sub-aba Habilidades (editor saiu do painel Energia para `EditorCaminhos`), ordem maestrias → perícias → caminhos; sub-abas e cadeado com `IconePixel` (três ícones novos, `habilidades`, `anotacoes` e `versoes`, desenhados em `gera_icones_v2.py` e regerados no rascunho e em `pixelArte.ts`); ajuste rápido com os máximos reais do cálculo (com bônus) e regra em `ajusteRapido.ts` (Vida e PM entre 0 e o máximo, Estamina negativa, vazio ou zero não faz nada, vazio no banco = no máximo). Rodados: `tsc`, `npm run build`, `npm test` (unitários do registro e do ajuste) e E2E completo 35/35 (inclui o novo `fichaCabecalho.spec.ts`). **Não validada pelo dono:** aprovar os três ícones novos e conferir os painéis em 390, 768 e 1280 px.
- [x] **UI.5** Modo cadeado e arrasto por alça (mouse, toque e teclado), com reducer testado. Layout em memória nesta etapa. Usa o registro da UI.4.
  - *Pronto quando:* testes unitários do reducer passam; E2E arrasta com mouse e teclado; o cadeado volta a travar ao recarregar e após 5 minutos sem interação no modo liberado.
  - *Situação:* implementada em `feature/f13-5-cadeado-arrasto`. Reducer puro em `layoutFicha.ts` (mover, redimensionar, recolher um ou todos, restaurar padrão) e trava automática de 5 minutos. `GradePainel` com `@dnd-kit`: arrasto só pela alça `alca-arrasto` (44 px, `touch-action: none` só nela), teclado (Espaço pega, setas movem, Espaço solta, Esc cancela, anúncios em português), botões S, M e L, "Subir" e "Descer" no celular, barra com "Restaurar padrão" e "Concluir", dica na primeira vez (guardada no aparelho). Cadeado com rótulo "Layout travado" ou "Layout liberado". `Secao` aceita `recolhida` controlado, para "Expandir tudo" e "Recolher tudo" funcionarem. Rodados: `tsc`, `npm run build`, `npm test` (183, com 12 novos do reducer e da trava) e E2E completo 40/40 (novo `fichaLayout.spec.ts`: mouse, teclado e Esc, recarga, 390 px e trava de 5 minutos com relógio do Playwright). Fora do escopo: botão "?" ao lado do cadeado e gravação ao sair do modo liberado (UI.6). Achados: `tokens.css` não é importado no app (contexto, seção 5, item 7); o cadeado e "Expandir/Recolher tudo" aparecem abaixo da grade, não junto das sub-abas (já era assim na UI.4). **Validada pelo dono em 19/12/2026**, a partir dos checks e das capturas em 1280 e 390 px.
- [x] **UI.6** ⚠ Persistência do layout por personagem e sub-aba: migração `preferencias_layout` (aprovada em 16/12/2026), RLS, hook com cache offline no Dexie e fila de escrita.
  - *Pronto quando:* suíte SQL com os quatro casos de permissão passa (mestre não lê layout de jogador; jogador grava o próprio; jogador não grava layout de ficha que não vê; NPC não liberado não aceita layout); o layout persiste entre aparelhos no E2E.
  - *Situação:* implementada em `feature/f13-6-persistencia-layout`. Migração `20261223000000_preferencias_layout.sql` (o prefixo sugerido `20261217090000` já era usado por `liberacao_pc`), com RLS por `usuario_email = email_atual()` e gravação só em ficha que o usuário vê; `atualizado_em` por trigger. Cliente em `src/features/fichas/layout/`: sincronizador testável (cache no Dexie `layout-ficha`, fila de escrita com versão por chave, banco Supabase), hook `useLayoutFicha` e `mesclarComRegistro` em `layoutFicha.ts` (id desconhecido ignorado, painel novo no fim). Grava ao travar o cadeado e, travado, a cada recolher ou expandir; layout igual ao padrão apaga a linha; falha mostra "Layout não salvo." com "Tentar de novo"; a fila sai quando a conexão volta. Rodados no Supabase local: suíte `supabase/tests/testes_layout.sql` 15/15 (reexecutável; quatro casos de permissão, gravar em nome de outro, NPC ocultado depois, formato), `testes_fichas.sql` sem falha, `npm run build`, `npm test` (196, com 15 novos) e E2E completo 42/42 (`fichaLayout.spec.ts`: persiste ao recarregar, entre dois navegadores, restaurar padrão apaga a linha, aviso de falha). **Validada pelo dono em 19/12/2026**, a partir dos checks.
- [x] **UI.7** Migração das telas restantes (itens, relações, conhecimentos, anotações, NPCs, lore, guia, armazém, sistema) para `src/ui/`, com ícones pixel, e remoção do CSS antigo de cada área.
  - *Pronto quando:* regressão E2E passa em todas as áreas; `app.css` não recebe estilo novo; nenhum emoji ou `icones-nav.svg` nas telas migradas.
  - *Situação:* dividida em uma PR por área (decisão do dono em 19/12/2026), migrando CSS, ícones e componentes. A tarefa só fica `[x]` quando a última área entrar.
    - **Itens e Armazém** (`feature/f13-7-itens`): CSS da área saiu de `app.css` para `src/features/itens/Itens.css` (113 linhas a menos em `app.css`; as regras compartilhadas com Conhecimentos e Relações perderam só o seletor de itens). Ativos/Inativos viraram `AbasSimples` (setas, ids únicos por lista); Equipamentos e Itens viraram `Secao` (novo `nivelTitulo` em `Secao`, para manter o `h3`); carregando, erro (com "Tentar de novo") e vazio usam `Estado` com ícone pixel; títulos com `IconePixel`. Título repetido nos painéis Itens e Equipamentos removido (a grade já mostra o título). E2E de itens cobre setas em Ativos/Inativos, o vazio e ids sem repetição. Rodados: `npm run build`, `npm test` (222) e E2E completo 52/52 (numa primeira rodada, `ficha.spec.ts` falhou uma vez e passou nas seis seguintes, sozinho e na bateria). **Validada pelo dono em 19/12/2026.**
    - **Relações e Conhecimentos** (`feature/f13-7-relacoes-conhecimentos`): CSS das duas áreas saiu de `app.css` para `src/features/fichas/Relacoes.css` e `Conhecimentos.css`, só com tokens (53 linhas a menos em `app.css`; as regras compartilhadas de lista e item saíram de vez). `.relacao-nova` ficou em `app.css` porque `PainelLiberacaoPc` também usa, e `.lore-form` é da área de lore. Os corações ♥♡ da afinidade viraram 10 `IconePixel` `vida` (cheios na cor da vida, vazios só com contorno), com nome acessível "Afinidade N de 10". Os grupos de Conhecimentos viraram `Secao` (`h3`); carregando, erro (com "Tentar de novo") e vazio usam `Estado` com ícone pixel; títulos com `IconePixel`. As duas telas não aparecem em painel da grade, então não havia título repetido. E2E de relações confere os corações pelo nome acessível e pela contagem. Rodados: `npm run build`, `npm test` (222) e E2E completo 52/52; conferência no navegador em desktop e 390 px (sem rolagem horizontal, botões de 44 px). **Validada pelo dono em 19/12/2026.**
    - **Anotações** (`feature/f13-7-anotacoes`): CSS do editor de textos (`.editor-textos`, cabeçalho e `.lista-textos`) saiu de `app.css` para `src/features/fichas/Anotacoes.css`, só com tokens (27 linhas a menos em `app.css`). `.bloco-texto` e `.editor-texto__previa` ficaram em `app.css` porque as notas do mestre e os editores de maestrias e perícias também usam. Carregando, erro de carregamento (com "Tentar de novo") e erro ao salvar usam `Estado`. No painel Anotações da ficha, o cabeçalho "Conteúdo do personagem / Textos" e o `h4` "Anotações" repetiam o título da grade e saíram (`mostrarTitulo`, falso no painel; o formulário mantém o nome "Anotações"). O destino Anotações do jogador, que ainda é só um aviso de "Em construção", ganhou `IconePixel` e `Estado`, com o mesmo texto. Testes unitários cobrem o título no painel e o erro com "Tentar de novo". Rodados: `npm run build`, `npm test` (224) e E2E completo 52/52; conferência no navegador em desktop e 390 px (sem rolagem horizontal). **Validada pelo dono em 19/12/2026.**
    - **NPCs e personagens** (`feature/f13-7-npcs`): inclui as listas de fichas do mestre (NPCs e, por usar as mesmas classes, PCs), a tela Personagens do jogador, a leitura de ficha de NPC e de PC liberado e os painéis de liberação de NPC e de PC. CSS da área saiu de `app.css` para `src/features/fichas/Personagens.css`, só com tokens (151 linhas a menos em `app.css`); as regras `.abas-mestre`, que só a tela Personagens usava (e com o nome de classe errado), saíram de vez. `.ficha-subtitulo`, `.editor-atributos`/`.atributo-card` e `.relacao-nova` ficaram, porque a ficha completa e Relações também usam. Jogadores e NPCs, na tela Personagens, viraram `AbasSimples` (setas, ids únicos por `useId`), com título e `IconePixel`; os itens com ícone ficaram em linha. Fichas ativas e arquivadas viraram `Secao` (`h3`). Carregando, erro (com "Tentar de novo") e vazio usam `Estado`; os painéis de liberação ganharam o ícone de cadeado. `ListaPaginada`, usada só nessas listas e até então sem estilo (marcadores e busca crua), ganhou `ListaPaginada.css` e `Estado` no vazio, com os mesmos textos. `EditorNotasMestre` não é usado em nenhuma tela e ficou como está. O E2E de NPC passa a clicar na aba "NPCs" (papel `tab`) em vez de botão. Rodados: `npm run build`, `npm test` (224) e E2E completo 52/52; conferência no navegador como jogador (Personagens e leitura de NPC, desktop e 390 px, sem rolagem horizontal, alvos de 48 px) e como mestre (listas de PCs e NPCs e painel de liberação). **Validada pelo dono em 19/12/2026.**
    - **Lore** (`feature/f13-7-lore`): inclui a aba Lore do mestre (árvore, busca, linha do tempo, liberação por ficha, ícone e capa de nó e editor de documento). CSS da área saiu de `app.css` para `src/features/lore/Lore.css`, só com tokens (321 linhas a menos em `app.css`; o fundo da capa ampliada passou a usar `--backdrop`). `.lore-form` foi junto, e `AbaConhecimentosFicha` importa `Lore.css`, porque o formulário de Conhecimentos usa a mesma classe; `.editor-md__*` ficou em `app.css` porque o Guia também usa. Árvore e Linha do tempo viraram `AbasSimples` (setas, ids únicos por `useId`); os anos e o grupo "Sem data" da linha do tempo viraram `Secao` (`h3`), com o mesmo estilo de título (antes "Sem data" era maior que os anos). Carregando, erro (com "Tentar de novo") e vazio (árvore, busca e linha do tempo) usam `Estado` com ícone pixel; título com `IconePixel` `lore`, alça de arrastar com `alca-arrasto` (no lugar de ⋮⋮) e painel de liberação com o cadeado. A busca e "Nova pasta" ficaram na mesma linha, e o formulário de pasta nova abre logo abaixo, e não mais no fim da árvore. Os rádios dos painéis de apagar pasta e de liberação ficaram na linha do texto (antes ocupavam a largura toda). O botão de recolher pasta tem 44 px de largura em tela de toque. Os testes E2E de lore não mudaram (já usavam `tab` para "Linha do tempo"). Rodados: `npm run build`, `npm test` (224) e E2E completo 52/52; conferência no navegador como mestre em desktop e 390 px (sem rolagem horizontal, alvos de 44 px). **Validada pelo dono em 19/12/2026.**
    - **Guia** (`feature/f13-7-guia`): inclui a aba Guia do mestre (lista com busca e paginação, novo guia, cabeçalho, seções e checklist). CSS da área saiu de `app.css` para `src/features/guia/Guia.css`, só com tokens (145 linhas a menos em `app.css`). `.editor-md__*` ficou em `app.css`, porque a Lore também usa. As seções do guia viraram `Secao` (`h3`, com "Apagar seção" nas ações). Carregando (lista e guia), erro (com "Tentar de novo") e vazio (sem guias e busca sem resultado) usam `Estado`; título com `IconePixel` `guia`. Os itens da lista têm 44 px de altura e quebram linha em tela estreita; a caixa de marcar do checklist passou de 13 para 24 px. Os testes E2E do guia não mudaram. Rodados: `npm run build`, `npm test` (224) e E2E completo 52/52 (numa primeira rodada, `fichaLayout.spec.ts` falhou uma vez, esperando o anúncio de teclado do arraste, e passou na repetição e na bateria seguinte); conferência no navegador como mestre em desktop e 390 px (sem rolagem horizontal, alvos de 44 px). **Validada pelo dono em 19/12/2026.**
    - **Sistema** (`feature/f13-7-sistema`): inclui a aba Sistema de jogo do mestre e do jogador (PDFs, atalhos de referência, backup e manual do papel). CSS da área saiu de `app.css` para `src/features/sistema/Sistema.css`, só com tokens (77 linhas a menos em `app.css`). PDFs, Atalhos, Backup e Ajuda viraram `Secao` (`h3`; a Ajuda, sem título, tem nome acessível). Carregando, erro (com "Tentar de novo") e vazio (PDFs e atalhos) usam `Estado`; o erro do backup também. Título com `IconePixel` `mais`, o mesmo do destino Sistema na barra (não há ícone pixel próprio de Sistema). Os itens das listas quebram linha em tela estreita, com as ações abaixo do nome. Os testes E2E de sistema e de backup não mudaram. Rodados: `npm run build`, `npm test` (224) e E2E completo 52/52; conferência no navegador como mestre em desktop e 390 px (sem rolagem horizontal, alvos de 44 px). **Validada pelo dono em 19/12/2026.**
    - Com esta parte, todas as áreas da UI.7 estão migradas. UI.7 concluída e marcada `[x]` com a validação do dono em 19/12/2026.
- [x] **UI.8** Facção Solar ou Lunar: campo `faccao` em `ficha_sistema` (`20261217093000_faccao_ficha.sql`), com lista fechada `solar` e `lunar`, inclusão em `salvar_versao` e `restaurar_versao`, e selo no cabeçalho da ficha com as cores do Sol e da Lua.
  - *Pronto quando:* suíte SQL cobre os quatro casos de permissão e recusa valor fora da lista; versão antiga restaura sem erro; o selo só aparece quando há facção.
  - *Situação:* feita em 19/12/2026. **Validada pelo dono em 19/12/2026.** Migration com o nome `20261224000000_faccao_ficha.sql` (o nome do plano, `20261217093000`, ficaria antes de migrations já aplicadas; o dono escolheu o novo nome). `salvar_versao` já guardava a linha inteira de `ficha_sistema`; `restaurar_versao` passou a aplicar a facção e mantém a atual quando a versão antiga não tem a chave. Selo `SeloFaccao` ao lado do nome, com ícone `sol` ou `lua`; a facção é editada no painel Recursos (lista fechada: sem facção, Solar, Lunar). Checks: `testes_faccao.sql` 23/23, `testes_layout.sql` 15/15, `testes_fichas.sql` 349 (ver PR: teste de atalhos alterna entre passar e falhar, anterior a esta tarefa), build, 229 testes unitários, E2E 53/53 (com o teste novo do selo), conferência visual no desktop e em 390 px.
- [x] **UI.9** Temas de era (`medieval` e `cosmico`) e modo sóbrio: troca de era pelos slots de ornamento de `tokens.css`, preferência salva em `preferencias_usuario`.
  - *Pronto quando:* trocar a era não exige editar nenhum componente; modo sóbrio remove molduras e ilustrações e mantém paleta e tipografia.
  - *Situação:* feita em 19/12/2026. **Validada pelo dono em 19/12/2026.** Decisões do dono: escolha na seção "Aparência" da aba Sistema; arte pelo gerador em Python (instalado nesta tarefa); moldura nas seções e no cabeçalho da ficha. Migration `20261225000000_aparencia_usuario.sql` (colunas `era`, lista fechada `medieval`/`cosmico`, padrão medieval, e `modo_sobrio` em `preferencias_usuario`; a RLS existente já cobre). Gerador `design/pixel/gera_eras.py` (moldura de 9 fatias, filete de título e ilustração: castelo na medieval, planeta com anel na cósmica) escreve `src/ui/eras.css` e o rascunho `design/pixel/eras-rascunho.html`. Componentes leem só os slots: `Secao` cartão, seções do Sistema e do Guia, cabeçalho da ficha e a ilustração na barra lateral (desktop, uma por tela). Checks: `testes_aparencia.sql` 11/11, build, 233 testes unitários, E2E 54/54 (com o teste novo da aparência), conferência visual nas duas eras e no modo sóbrio, em desktop e 390 px.
- [x] **UI.10** Auditoria final: axe no Playwright, desempenho no celular (LCP até 2,5 s em 4G intermediário), screenshots aprovados pelo dono.
  - *Pronto quando:* sem violação crítica ou séria nas telas principais; screenshots em 390, 768 e 1280 px aprovados.
  - *Situação:* feita em 19/12/2026. **Validada pelo dono em 19/12/2026.**
    - **Acessibilidade:** `tests/e2e/acessibilidade.spec.ts` roda o axe (WCAG 2.1 A e AA) no login, em 6 destinos do mestre (com uma ficha aberta) e em 8 do jogador, no desktop e em 390 px. Falha em violação crítica ou séria. Corrigidas 6:
      - lista do chat com item que não era `<li>`;
      - cor de ameaça sem `role="img"`;
      - `<small>` solto no `<dl>` de recursos;
      - campo "Resets" sem rótulo;
      - tabelas de passivos e da cola de mesa que rolam sem receber foco.
    - **Desempenho:** `tests/e2e/desempenho.spec.ts` mede em 390 px, no perfil móvel do Lighthouse (150 ms, 1,6 Mbps, CPU 4×), sobre o build. Resultados:
      - login a frio: cerca de 1,6 s (antes, 2,8 s);
      - ficha do jogador ao voltar ao app, com o código no cache do service worker: cerca de 1,3 s.
    - **O que mudou no carregamento:**
      - as telas de cada papel, o `Shell`, as abas fora da Ficha e de Fichas > PCs e o renderizador de markdown passaram a carregar sob demanda;
      - o pacote inicial caiu de 945 kB para 271 kB;
      - com sessão, o código da tela começa a baixar junto com a consulta do papel, usando o papel da última visita só como dica.
    - **Ficha a frio:** com sessão mas sem cache, ainda leva cerca de 3,5 a 4 s no Supabase local (HTTP/1.1, 6 conexões). A ficha dispara cerca de 20 consultas, com `ficha_sistema`, atributos, bônus e maestrias repetidos por painel. Deduplicar fica como melhoria futura.
      - **Melhoria feita em 19/12/2026. Validada pelo dono em 19/12/2026.**
        - **O que mudou:** as leituras em andamento da ficha passaram a ser compartilhadas (`leiturasFicha.ts`). Ao abrir, a ficha faz 13 requisições em vez de 27, sem nenhuma repetida. Não há cache: quem recarrega depois de salvar busca de novo, e toda gravação nessas tabelas (e a restauração de versão) descarta as leituras em andamento.
        - **Resultado no LCP:** sem cache, em 4G e com CPU 4×, a ficha continua em cerca de 3,6 s, com ou sem a mudança. As repetições não eram o gargalo.
        - **Para onde vai o tempo:** baixar e executar cerca de 200 kB de JavaScript comprimido em cadeia (`index`, `Shell`, tela do jogador e o bloco da ficha). Inclui o Dexie do chat, cerca de 32 kB comprimido, que carrega no início por causa do contador de não lidas e do ouvinte do chat.
        - **Antes de mexer no código:** medir no deploy da Vercel (F0.7). Com HTTP/2 e CDN, o número real deve ser outro.
        - **Checks:**
          - 266 testes unitários, 5 deles novos (`leiturasFicha.test.ts`);
          - E2E 70/71: o `fichaCabecalho.spec` (facção) contava duas leituras depois de salvar e agora espera uma. Depois do ajuste, 18/18 em 3 repetições;
          - build.
    - **Bug corrigido no tablet (768 px):** o menu "Mais" ficava embaixo do cabeçalho fixo da ficha e não fechava ao escolher um destino.
    - **Screenshots:** 14 telas em 390, 768 e 1280 px, em `plano/ui10-capturas/`, sem versionar.
    - **Checks:**
      - build e 234 testes unitários;
      - E2E 64/64 (os 8 testes novos e, em `fichaCabecalho.spec`, a proteção "Expandir tudo" contra o layout recolhido salvo por `fichaLayout.spec`);
      - dados de teste da lore apagados (67 nós).

**Backlog da F13 (fora desta fase):** modo claro, busca global e atalhos de teclado.

## F14. Pedidos do dono antes do deploy

- [x] **F14.1** Importar ficha de PC ou NPC por JSON, com um playbook `.md` para a IA montar o JSON a partir de fichas em qualquer formato (pedido do dono, 20/12/2026).
  - *Decisões do dono:* a importação sempre cria uma ficha nova e nunca substitui. O mestre importa PC (sempre atrelado ao e-mail de um jogador; ao entrar, o jogador já cai nessa ficha e não cria outra) ou NPC. Revisão de 20/12/2026: o jogador sem PC ativo também importa o próprio PC, mas nunca NPC.
  - *Pronto quando:* o mestre baixa o playbook, cola o JSON que a IA mandou no chat, confere o resumo e importa; JSON inválido mostra todos os problemas e não grava nada.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**
    - **Banco:** a migração `20261226000000_importar_ficha.sql` cria `importar_ficha(jsonb)` (security invoker, só o mestre, numa transação só) e `gerar_id_item()`.
      - Ela cria a ficha e preenche sistema, atributos, bônus, maestrias, perícias, caminhos, cabeçalho, seções com entradas, anotações, notas do mestre e itens.
      - PC exige um jogador cadastrado em Contas e sem PC ativo; nada é substituído.
      - Jogador: só PC, o dono é ele (e-mail em branco vira o dele; outro e-mail é recusado) e sem notas do mestre. O resto segue o RLS que já deixa o dono editar o próprio PC ativo.
    - **App:** `importacaoFicha.ts` confere o JSON antes de enviar e lista todos os problemas em português. Ele aceita o bloco com a cerca ` ```json ` da IA e recusa JSON com `duvidas` pendentes.
    - **Tela:** botão "Importar JSON" em Fichas > PCs e em Fichas > NPCs; para o jogador sem PC, "Importar ficha pronta (JSON)" na aba Ficha, abaixo de "Criar ficha", mostrando "A ficha será sua" no resumo. A gaveta tem o link do playbook, o campo para colar ou abrir `.json`, "Conferir" (resumo com contagens e o e-mail do dono, editável em PC) e "Importar ficha".
    - **Playbook:** `public/playbook-importacao-ficha.md`, servido pelo app.
      - Regras de ouro: não inventar, perguntar na dúvida, não importar valores calculados, não perder informação.
      - Passo a passo, referência de cada campo do sistema e dicionário de nomes comuns.
      - Exemplos de perguntas, o que fica fora do JSON, checklist, formato completo e um exemplo de ponta a ponta.
      - Um teste unitário garante que os JSONs do playbook passam no validador.
    - **Fora do JSON:** imagens, relações, conhecimentos, liberações e versões.
    - **Checks:**
      - suíte SQL `testes_importacao.sql`, 37 casos, reexecutável (inclui o jogador: NPC, PC alheio, notas do mestre e segundo PC recusados);
      - 14 testes unitários novos;
      - E2E `importacaoFicha.spec`: NPC pelo mestre, PC pelo jogador sem PC (NPC recusado), erro listado e playbook servido;
      - build, 280 testes unitários e E2E completo 74/74;
      - 390 px com alvos de 44 px.
- [x] **F14.2** Propostas de design mais próximas das referências do dono: fundo estrelado, molduras ornamentadas, cabeçalho ilustrado com Sol e Lua, abas com ícones e cartões com cantos decorados (pedido do dono, 20/12/2026).
  - *Pronto quando:* o dono escolhe uma das propostas para implementar.
  - *Escolha do dono (20/12/2026):* mistura. Do A, o acabamento dos componentes (molduras, abas, barra Lunari/Solari) e os quadros de atributo; do B, o radar dos atributos, as órbitas da energia e Vida/Estamina/PM em anéis com porcentagem; do C, os cartões redondos de itens e conhecimentos. Passivos do B ficaram simples demais: viram cartões com ícone, valor e origem.
  - *Aprovação (20/12/2026):* proposta D aprovada. Ilustrações liberadas (céu, cabeçalho ilustrado e Lunares/Solares na barra lateral), com os nomes corrigidos para **Lunares** e **Solares**. A D vira a base de todas as eras: a era troca só a ilustração do cabeçalho (castelo ou planeta) e a joia dos cantos (losango ou estrela).
  - *Feito:*
    - **Base:** céu estrelado no fundo; moldura dourada com filete interno e joias nos cantos (`--moldura-*`, `--ornamento-canto` gerado por `gera_eras.py`) nas seções em cartão, Sistema e Guia; pílulas redondas nas abas; barra lateral do desktop da Lua ao Sol, com os emblemas Lunares (alto) e Solares (pé); destino ativo em pílula também no tablet e na barra inferior.
    - **Cabeçalho da ficha:** céu do crepúsculo com a ilustração da era, retrato redondo com anel dourado, pílulas de classe e nível, e Vida/Estamina/PM em anéis com a porcentagem (`AnelRecurso`, mantém `progressbar` com o mesmo nome). No desktop o ajuste rápido vai numa linha só; no celular a faixa compacta mostra os três anéis pequenos.
    - **Atributos:** radar com a forma do personagem (`RadarAtributos`, segue o rascunho ao editar) ao lado dos quadros; quadro com o código, o valor grande e Dado/Sacrifício lado a lado; Principal ganha brilho da Lua e ✦.
    - **Passivos:** cartões redondos com ícone pixel, total grande e a conta (calculado + bônus); Poder total em destaque; reduções com barra. A tabela continua na tela de conferência (`FichaCalculo`).
    - **Energia:** órbitas acesas pelo nível energético, com categoria e teto de PM acima do formulário.
    - **Cartões redondos (estilo C):** itens (imagem em quadro dourado), conhecimentos, listas de PCs, NPCs, Personagens e Relações (a aura da ameaça continua pintando a borda).
  - *Fora:* cálculo, permissões e dados não mudaram. Lore e Armazém só ganham o acabamento geral (céu e molduras).
  - *Checks:* build; 297 testes unitários (6 novos, anéis e radar); E2E completo 75/75 (`ficha.spec` e `offline.spec` passaram a achar "Poder total" no cartão; `aparencia.spec` confere a joia do canto, que some no modo sóbrio, no lugar da moldura em `border-image`); 390 px sem rolagem horizontal; conferência visual no desktop, no celular e no modo sóbrio.
  - *Textos:* descrições das eras em Aparência, ajuda do jogador (anéis, radar, órbitas; modo sóbrio), spec e contexto de interface (a regra de uma ilustração por tela caiu).
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**

- [x] **F14.3** Nível de ameaça mais expressivo: em vez da bolinha de cor, uma leitura que represente o perigo (pedido do dono, 20/12/2026).
  - *Limite:* a fórmula da cor de ameaça não muda; o valor de −1 a 1 do banco vira faixas com nome, cor e caveiras.
  - *Pronto quando:* o dono escolhe entre brasão de caveiras, medidor e aura de perigo (ou uma combinação), aprova os nomes e limites das faixas, e o indicador aparece nas listas, nas relações e no cabeçalho da ficha.
  - *Escolha do dono (20/12/2026):* brasão de caveiras + aura no cartão, com as faixas sugeridas.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**
    - **Faixas:** `faixaAmeaca.ts` converte o valor do banco em Inofensivo (até −0,5), Fraco (até −0,15), Equilibrado (até 0,25), Perigoso (até 0,6) e Letal (acima), com 1 a 5 caveiras.
    - **Brasão:** `BrasaoAmeaca` (em `CorAmeaca.tsx`) desenha o escudo na cor da spec 5.8, as caveiras e o nome da faixa, com `role="img"` e rótulo "Ameaça: Letal (5 de 5)". Substitui a bolinha nas listas de PCs e NPCs do mestre, em Personagens, em Relações e nas fichas liberadas.
    - **Aura:** `Ameaca.css` pinta, via `:has()`, o cartão que contém o brasão: borda e fundo na cor da faixa; brilho em Perigoso e Letal; em Letal, fita no canto e borda que pulsa (sem pulso com menos movimento; o modo sóbrio tira brilho, pulso e fita). Cores novas em `tokens.css` (`--ameaca-*`).
    - **Resumo da ficha:** quadro "Nível de ameaça" com o brasão grande, o nome da faixa e o poder total.
    - Fórmula, permissões e liberação não mudaram.
    - **Checks:** build; 291 testes unitários (3 novos de faixas); E2E `nivelAmeaca.spec` (NPC Letal na lista com a aura e no resumo); capturas em 390 px e desktop com uma NPC em cada faixa; E2E completo 75/75.

- [x] **F14.4** Liberação da ficha do PC junto de Versões, em vez de embaixo de todas as sub-abas (pedido do dono, 20/12/2026).
  - *Pronto quando:* o painel Liberação da ficha do PC aparece só na sub-aba Versões, depois das versões.
  - *Feito:* `FichaCompleta` mostra `PainelLiberacaoPc` só com a sub-aba Versões ativa. A liberação do NPC (mestre) continua no fim de todas as sub-abas. Ajuda do jogador e README atualizados.
  - *Checks:* build; 297 testes unitários; E2E completo 75/75 (`liberacaoPc.spec` confere que o painel não aparece no Resumo e abre em Versões); 390 px sem rolagem horizontal. Versões de teste deixadas pelo E2E apagadas do banco local.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**

## F15. Equipamentos com efeitos calculados

Pedido do dono em 20/12/2026. Hoje o bônus do equipamento é texto livre ("+300 CON", "+1 dano") e não entra em nenhum cálculo; o bônus manual (`bonus_ficha`) só alcança os passivos. A spec já previa isso fora do MVP (seção 14: "itens com bônus automático" e "dano calculado").

**Decisões do dono (20/12/2026):**
- **Base:** todo efeito de equipamento entra em cima da base. Fixo soma na base; porcentagem é sobre a base, sem nenhum equipamento: atributo base, e passivo calculado com os atributos base, sem bônus (o +CON de outro equipamento não aumenta a base de um +10% de HP).
- **Dano:** o dado e os efeitos de dano da arma só valem na ação em que a arma é usada. Não somam na ficha. O dano e as rolagens são feitos fora do app: o app só mostra o dado, o atributo do dano e os efeitos de dano como informação da arma (dono, 20/12/2026).
- **Limites:** sem limite de equipamentos ativos, por enquanto.
- **Itens comuns:** não têm efeito. Item com efeito é equipamento.
- **Defesa:** vira efeito sobre a redução de dano (física ou mágica).
- **Atributo da arma:** cada arma escolhe o atributo do dano.
- **Vários efeitos:** um equipamento pode ter mais de um bônus.

- [x] **F15.1** Modelo e regra dos efeitos de equipamento.
  - *Escopo:* tabela de efeitos por item (alvo, tipo fixo ou porcentagem, valor), com RLS igual à do item; atributo do dano na arma. Alvos: os oito atributos, os passivos de `CAMPOS_BONUS` (inclui reduções física e mágica) e o dano da arma. Só equipamento ativo e na ficha conta. Regra pura em `regras/`, com testes: atributo base + efeitos de atributo → passivos → efeitos de passivo → bônus manuais → tetos já existentes.
  - *Pronto quando:* a regra e a migração (Supabase local) passam nos testes unitários e na suíte SQL, para mestre, dono, NPC liberado e NPC não liberado.
  - *Feito:* migração `20261227000000_efeitos_equipamento.sql`: coluna `itens.atributo_dano` (FOR a CAR, só equipamento) e tabela `efeitos_item` (alvo, tipo `fixo`/`percentual`, valor diferente de zero, ordem), com RLS igual à do item, triggers que só aceitam efeito em equipamento e impedem que equipamento com efeitos vire item, e efeitos apagados junto do item. Regra pura em `regras/efeitos.ts` (valores na unidade que a pessoa lê: 2 = 2%, 1,5 = 1,5 m/s; arredondamento meio para longe do zero) e `montarVisaoCalculo` com `efeitos` opcional: atributos com equipamento → recursos e passivos → efeitos de passivo (percentual sobre o calculado com os atributos base) → bônus manuais → teto de 80%. A visão ganha `atributos` (base, efeitos, total, origem) e, por linha, `efeitos` e `efeitosItens`. O poder total continua contando os atributos base. Efeitos de dano ficam fora da ficha (F15.3). Sem tela ainda: nenhum lugar passa `efeitos` (F15.2). Tipos do banco atualizados à mão (só `efeitos_item` e `atributo_dano`). Correção antiga, pedida pelo dono no mesmo dia: velocidade e reduções apareciam 10 vezes maiores (24,1 m/s como "241,0 m/s") e a barra da redução enchia até 100%. Agora `formatarPassivo` divide por 10 na tela (cartões, tabela e leitura de NPC), e o bônus manual vale na unidade da tela (2 em redução = 2%), como o playbook de importação já dizia. Só afetaria bônus de velocidade ou redução já salvos (antes, 2 somava 0,2%); o banco real começa zerado no deploy (dono, 20/12/2026).
  - *Checks:* `tsc`; 312 testes unitários (15 novos em `regras/efeitos.test.ts`); suíte SQL nova `testes_efeitos.sql` com 23 verificações (mestre, dona, outra jogadora, NPC liberado com item visível e oculto, NPC não liberado, armazém), reexecutável; `testes_importacao` 37 e `testes_fichas` 347 seguem passando; `npm run build`; 312 → 314 testes unitários depois da correção de unidades; E2E completo 75/75 depois da correção (antes, 73/75, com `desempenho.spec` (LCP) e o travamento por tempo de `fichaLayout.spec` falhando por tempo enquanto as suítes SQL rodavam juntas; os dois passaram sozinhos, 9/9).
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**

- [x] **F15.2** Tela dos efeitos.
  - *Escopo:* no formulário do equipamento (mestre), lista de efeitos com adicionar e remover, e o atributo do dano para arma. Na ficha, o quadro do atributo e os cartões de passivo mostram a origem ("+300, Anel de Vitalidade"); o texto livre do bônus continua como descrição.
  - *Pronto quando:* criar, editar e desativar um equipamento muda a ficha na hora; E2E e 390 px.
  - *Feito:* `EfeitosEquipamento` (itens): pílulas com os efeitos ("+300 CON", "+10% de HP máximo", "Dano com DES") para todos que veem o item e, só para o mestre (aba Itens da ficha e Armazém), "Editar efeitos" com alvo (atributos, passivos e dano), tipo (fixo ou % da base), valor, remover e atributo do dano. O formulário de criação ganhou "Atributo do dano". `efeitosItem.ts` lê e grava `efeitos_item`; `buscarEfeitosAtivos` traz os efeitos dos equipamentos ativos para os seis pontos que calculam a ficha (cabeçalho, recursos, atributos, passivos, `FichaCalculo` e leitura de NPC/PC liberado, onde a RLS só deixa ver os itens visíveis), e `useVersaoItens` refaz a conta quando um item muda. Na ficha, o cartão de passivo mostra "+ X de equipamento" e a origem ("Anel do Vigor +6.070"), a tabela ganhou a coluna Equipamento e o quadro do atributo mostra "Equipado: 830 (+300 Armadura)"; o campo Valor segue sendo a base. A RLS do banco deixa o dono do PC editar os efeitos, mas a tela só oferece ao mestre, como no plano.
  - *Checks:* `tsc`; `npm run build`; 317 testes unitários (3 novos em `efeitosItem.test.ts`); E2E novo `efeitosEquipamento.spec.ts` (mestre cria no armazém, adiciona e remove efeitos, entrega; jogador vê a origem no HP e na CON, não edita, e ao desativar os efeitos saem). E2E completo 76/76. Visual a 390 px sem rolagem lateral (editor do mestre no Armazém; HP 43.200 + 4.170 de equipamento; redução física 18,9% + 2,0%; CON equipada 630).
  - *Situação:* feita em 20/12/2026, **Validada pelo dono em 20/12/2026.**

- [x] ~~**F15.3** Dano por arma.~~ **Fora do app.**
  - *Situação:* descartada pelo dono em 20/12/2026: o dano da arma e as rolagens de dados são feitos fora do app e não mudam a ficha, então o app não calcula o dano. Continua como está: a arma mostra o dado, o atributo do dano e os efeitos de dano como informação (F15.2).

- [x] **F15.4** Migração dos textos de bônus e ajustes em volta.
  - *Escopo:* sugerir efeitos a partir dos textos que existem ("+300 CON", "+25%"), com confirmação do mestre item a item; o que não for lido fica como texto. Versões, importação por JSON (e o playbook), backup e liberação levam os efeitos. Ajuda, manuais e spec.
  - *Pronto quando:* nenhum dado some e os textos não lidos ficam listados.
  - *Feito:* `itens/leituraBonus.ts` lê o texto livre do bônus ("+300 CON, +10% de HP, +2% redução física, −1,5 m/s"; nomes por extenso e sem acento; nas reduções, "%" é ponto percentual e vira fixo) e separa o que não entendeu ("+25%" sem alvo, "+3 defesa", que é ambígua). No editor de efeitos do mestre, "Lido do bônus" mostra cada efeito sugerido com **Adicionar** (some quando o efeito já existe) e a linha "Não lido" com o resto; o texto do bônus nunca é apagado. Importação por JSON: itens de equipamento aceitam `atributo_dano` e `efeitos` (validação no app, com a contagem "Efeitos de equipamento" no resumo, e migração `20261228000000_importar_efeitos.sql` que regrava `importar_ficha` só mudando a inserção dos itens); playbook atualizado (efeitos de equipamento vão no item, nunca repetidos no `bonus` da ficha). Backup: `efeitos_item` entra em `TABELAS_BACKUP`. Liberação de NPC e de PC: os efeitos já seguem a RLS do item (F15.1), nada a mudar. Versões da ficha não guardam itens, então não guardam efeitos. Ajuda das abas Armazém e Itens, README (manuais do jogador e do mestre) e spec v1.39 (seção 6.10 e backlog da seção 14) atualizados.
  - *Checks:* `tsc`; `npm run build`; 334 testes unitários (5 novos em `leituraBonus.test.ts`, 2 novos em `importacaoFicha.test.ts`, playbook validado); suíte SQL `testes_importacao.sql` 41/41 (4 novas: atributo do dano, efeitos na ordem, efeito em item comum e alvo desconhecido recusados); `testes_efeitos.sql` 23/23; E2E novo em `efeitosEquipamento.spec.ts` (sugestões do texto a 390 px, aceitar uma a uma, "Não lido", texto do bônus intacto); E2E completo 77/78, com `desempenho.spec` (LCP da ficha) falhando só na rodada completa, como na F16.1; foto do editor a 390 px sem rolagem. `testes_fichas.sql` para em "mestre cria e reordena atalhos" (347 passam): falha antiga da F8.3, sem relação com esta tarefa (o teste espera 2 atalhos com "F8.3" no nome e só cria 1). Dados de teste apagados.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**

- [x] **F15.5** O dono do PC edita os efeitos do próprio equipamento (decisão do dono, 20/12/2026).
  - *Pronto quando:* o jogador abre "Editar efeitos" nos equipamentos do PC ativo, adiciona e remove efeitos, e a ficha recalcula; quem só vê a ficha (liberada, arquivada) continua só lendo.
  - *Feito:* `AbaItensFicha` libera o editor para quem pode ativar e desativar o item (o mestre e o dono do PC ativo), em vez de só o mestre. O banco já permitia (RLS do item, F15.1). Equipamentos ativos no Resumo, ficha liberada e NPC seguem só leitura. README, ajuda da aba Itens e spec v1.39 (6.10) atualizados.
  - *Checks:* `tsc`; 336 testes unitários; E2E `efeitosEquipamento.spec.ts` (o jogador adiciona e remove um efeito do próprio equipamento) e `liberacaoPc.spec.ts`; E2E completo 77/78, com `desempenho.spec` (LCP da ficha) falhando só na rodada completa, como na F16.1.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**

## F16. Perfumaria da interface

Pedido do dono em 20/12/2026.

- [x] **F16.1** Galáxia da energia: a categoria e a polaridade no desenho das órbitas.
  - *Escopo:* por trás das órbitas da sub-aba Energia, uma galáxia que cresce com a categoria: D, só as órbitas, como antes; C, núcleo aceso; B, dois braços em espiral e um disco de luz; A, braços cheios, braços menores e poeira de estrelas; S, galáxia inteira com halo além da última órbita. A polaridade muda as cores e o giro: positiva, toda do Sol, girando no sentido horário; negativa, toda da Lua, girando no anti-horário; sem polaridade, Sol no centro e Lua nas pontas. O nível continua acendendo órbitas e planetas. Sem nomes de estágio na tela (pedido do dono). Campo Polaridade continua texto livre.
  - *Pronto quando:* as cinco categorias e as três polaridades aparecem certas na ficha; some no modo sóbrio; não gira com "reduzir movimento"; texto acessível igual ao de antes; 390 px sem rolagem.
  - *Feito:* `galaxia.ts` (categoria → estágio 0 a 4; polaridade lida do texto: começa com "posit" ou "+" é positiva, "negat", "-" ou "−" é negativa, o resto fica sem polaridade) e `galaxiaArte.ts` (formas fixas, geradas por `design/energia/gera_galaxia.py` no modo `ts`, com semente fixa: o desenho é sempre igual). `OrbitasEnergia` recebe `polaridade` e desenha a galáxia num grupo `aria-hidden`, com degradês de id único (`useId`) que herdam as cores da polaridade do próprio desenho; `data-estagio` e `data-polaridade` no SVG. CSS só com tokens em `Energia.css` (a cor fixa antiga da órbita apagada virou `var(--borda)`): giro lento de 240 s só com `prefers-reduced-motion: no-preference`, e o modo sóbrio esconde a galáxia.
  - *Checks:* `tsc`; `npm run build`; 327 testes unitários (10 novos em `galaxia.test.tsx`: categorias, leitura da polaridade, desenho por estágio, texto acessível, planetas pelo nível, ids sem repetir); E2E novo `energiaGalaxia.spec.ts` (S positiva com halo, parada com "reduzir movimento", some no sóbrio, D negativa sem galáxia, 390 px sem rolagem; devolve categoria e polaridade originais); E2E completo 76/77, com `desempenho.spec` (LCP da ficha) falhando só na rodada completa e passando sozinho (2,1 s, limite 2,5 s); fotos da ficha a 390 px nas três polaridades. Dados de teste devolvidos ao original.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**

- [x] **F16.2** Playbook de ícones em pixel art no estilo da amostra de design (pedido do dono, 20/12/2026; o retrato saiu do escopo a pedido do dono).
  - *Escopo:* um playbook, baixado como o de importação, que uma IA usa para fazer o ícone de item e o ícone do personagem, a partir de uma imagem ou de uma descrição.
  - *Pronto quando:* o playbook cobre estilo, paleta do app, tamanho, quadro do ícone, passo a passo com perguntas, modelos de pedido e conferência; o envio de imagem oferece o download; teste com as correntes do personagem do dono.
  - *Feito:* `public/playbook-imagens.md`: regras de ouro; estilo (pixel art de JRPG de 16 bits com traço de anime, contorno de 1 pixel, 3 tons por material, luz dourada e violeta, paleta do app com até 16 cores; referências só como convenção, sem copiar); ícones 32 × 32 enviados em 128; quadro do ícone (moldura violeta com cantos dourados, fundo pelo elemento ou pela origem, sombra projetada, peças de vestir finas, correntes com 2 ou 3 elos); passo a passo; ajuste para quando a IA não faz pixel art de verdade; modelos de pedido (item e personagem); conferência; envio ao app; exemplo das correntes do selo. O envio de imagem (`UploadImagem`) ganhou o link de download, no texto do link do playbook de importação. Teste em `design/imagens/`: ícone das correntes 32 × 32 no quadro de selo, com algema fina (o dono aprovou o ícone e pediu a algema menos redonda). Retrato cancelado pelo dono.
  - *Checks:* `tsc`; `npm run build` (o playbook vai para `dist`); testes unitários de `playbookImagens.test.ts` (cores do playbook iguais às do app, modelos e tamanhos, sem modelo de retrato) e do link em `UploadImagem.test.tsx`; E2E completo 77/78, com `desempenho.spec` falhando só na rodada completa.
  - *Situação:* feita em 20/12/2026. **Validada pelo dono em 20/12/2026.**

**Pedidos do dono em 21 e 22/12/2026 (F16.3 a F16.11).** O que foi decidido, onde está no código e como fazer estão em `plano/proximas-atualizacoes.md`, no item indicado em cada tarefa. A pesquisa de interface está em `design/pesquisa-ui-ux.md`. Ordem sugerida: F16.8 e F16.10 primeiro (a F16.3 já foi feita); depois F16.9, F16.6, F16.5, F16.4 e F16.7; a F16.11 por último.

- [x] **F16.3** Ícone do app com o Sol e a Lua juntos (item 1 do plano).
  - *Escopo:* script `design/pixel/gera_icone_app.py`, com as mesmas cores e primitivas dos ícones do app, que gera uma página de rascunho com 3 composições (Abraço, Eclipse e Metades). Depois da escolha, o script exporta PNG 192 e 512, o maskable separado, o `apple-touch-icon` de 180, o favicon e o badge do push. `theme_color` e `background_color` passam para o fundo do app.
  - *Escolha do dono (23/12/2026):* o Abraço (a Lua crescente envolve o Sol, com a estrela polar no alto), com o Sol maior do que no primeiro rascunho.
  - *Pronto quando:* o app instalado no Android e no iPhone mostra o ícone novo, sem corte; a aba do navegador e a notificação também. É preciso reinstalar o app para ver.
  - *Feito:* `design/pixel/gera_icone_app.py` desenha o ícone numa grade de 64, com as primitivas de `gera_icones_v2.py`, e exporta os arquivos de `public/` (modo `exportar`); o modo `rascunho` gera `design/pixel/icone-app-rascunho.html`, com as três composições comparadas. Só usa a biblioteca padrão do Python. Em `public/`: `icon-192.png` e `icon-512.png` novos; `icon-maskable-512.png` separado, com a arte dentro do círculo central de 80%; `apple-touch-icon.png` (180 px, opaco); `favicon-32.png` e `icon.svg`; `badge-96.png` (silhueta branca) para a notificação. No manifesto (`vite.config.ts`) e em `index.html`, `theme_color` e `background_color` passaram do cinza antigo para o fundo do app (`#0C0A1D`), e o maskable aponta para o arquivo próprio. `public/push-sw.js` usa a silhueta como badge.
  - *Checks:* `npm run build` (o manifesto gerado lista os quatro ícones e as cores novas); 337 testes unitários; conferência dos arquivos exportados por script (tamanhos; no maskable, o ponto da arte mais longe do centro fica a 204,4 px, dentro dos 204,8 da zona segura; o `icon.svg` lido de volta dá a mesma grade da arte; o badge só tem branco e transparente). E2E não rodado.
  - *Situação:* feita em 23/12/2026. **Falta o dono conferir no aparelho** (Android e iPhone: tela inicial, aba do navegador e notificação); quem já tem o app instalado precisa reinstalar.

- [ ] **F16.4** Direção visual em pixel art: rascunho da Ficha e moldura nova (item 3).
  - *Escopo:* rascunho da Ficha em HTML (`design/`), a 390 px e no desktop, com a moldura de filigrana, a estrela de 4 pontas nos títulos, os botões e uma cena de fundo. Depois de aprovado: as cores fixas viram tokens (um componente de `src/ui` por vez), a moldura entra pelo `gera_eras.py` e o ícone `estrela-polar` entra nos títulos de `Secao` e nos botões principais. O modo sóbrio continua desligando ornamentos e movimento.
  - *Aprovado pelo dono (23/12/2026):* o rascunho da Ficha, em `design/modelos/ficha.html`, com as peças de `pecas.html` que ela usa. É a referência da implementação.
  - *Situação:* rascunho pronto em 23/12/2026, em `design/modelos/` (`index.html` mostra a Ficha a 390 px e no computador; `pecas.html` é a folha de peças, que já traz o frasco da F16.6, o céu da F16.7, a marca de morto da F17.1 e os corações da F17.3). O retrato é um desenho de marcação. Ajustes pedidos pelo dono em 23/12/2026: sai o castelo com o Sol e a Lua do alto (fica só o céu, por escolha do dono), sai o "Equilibrado" da ficha do PC (F17.2) e o ícone de Familiares passa a ser duas estrelas ligadas por uma órbita, não uma pata. Nada mudou no app ainda: falta implementar.
  - *Pronto quando:* a Ficha aprovada no rascunho está igual no app a 390 px, com contraste de 4,5:1 no texto e sem rolagem lateral; depois, tela por tela.

- [ ] **F16.5** Energia em movimento (item 4a).
  - *Escopo:* só CSS, sem lib. Cada planeta gira em volta do centro com período próprio (os de dentro mais rápidos), a galáxia gira mais rápido, o núcleo "respira", a órbita acesa ganha um traço de luz e o planeta novo entra com um brilho curto. Muda a decisão da F16.1, que deixava órbitas e planetas parados.
  - *Situação:* modelo aprovado pelo dono em 26/12/2026, em `design/modelos/energia.html` (montado por `gera_energia.py` em cima do desenho real da galáxia): planetas em 20, 32, 48, 70 e 100 s por volta, galáxia em 75 s, núcleo respirando a cada 5 s. Esses tempos são a referência da implementação. Nada mudou no app.
  - *Pronto quando:* os planetas e a galáxia se movem na ficha; com "reduzir movimento" o desenho é idêntico ao de hoje; o texto acessível não muda; 390 px sem rolagem; o E2E `energiaGalaxia.spec.ts` continua passando.

- [ ] **F16.6** Vida, Estamina e PM como líquido, no anel (item 5).
  - *Escopo:* cada anel vira um frasco redondo: líquido até a porcentagem (recortado por `clipPath`), duas ondas SVG no topo, transição quando o valor muda e uma marca do nível anterior. Estamina negativa: frasco vazio com a borda em alerta. Token novo `--pm`, no lugar do azul fixo. `role="progressbar"` e os `aria-*` ficam iguais.
  - *Pronto quando:* os três anéis mostram o líquido no nível certo (0%, 50%, 100% e acima do máximo), a onda se move e para com "reduzir movimento"; cabe a 390 px e no modo compacto; o leitor de tela lê o mesmo de hoje.

- [ ] **F16.7** ⚠ Céu estrelado e cenas de fundo por aba e por era (item 6).
  - *Escopo:* céu gerado por script, com 3 camadas de estrelas que não repetem em grade e uma nebulosa, no lugar dos 5 pontinhos de hoje. Estrutura de cena por aba e por era (faixa no alto e peça de canto), carregada só quando a aba abre. Playbook de fundos (`design/fundos/playbook-fundos.md`) e script que ajusta cada cena (grade de pixel, paleta do app, WebP de até 60 KB). Modo sóbrio: fundo liso.
  - *Situação:* modelo do céu feito em 23/12/2026, em `design/modelos/ceu.html`: compara o céu de hoje, o céu aprovado com a Ficha (3 camadas) e uma proposta "mais vivo" (nuvens de luz em pixel, mais estrelas, estrela cadente rara). O dono escolheu o "mais vivo" em 23/12/2026: é a referência do céu, e os modelos já usam esse céu. A faixa do alto e a peça de canto estão no modelo de Itens (`design/modelos/itens.html`), com um desenho de marcação no lugar da arte; o dono aprovou esse modelo em 23/12/2026.
  - *Depende de você:* gerar as cenas na IA, seguindo o playbook, e aprovar cada uma. Primeiro Itens na era medieval. A Ficha não tem cena: o dono não gostou do castelo com o Sol e a Lua e escolheu só o céu (23/12/2026).
  - *Pronto quando:* o céu novo não mostra padrão repetido; as abas com cena pronta mostram a cena certa para a era escolhida, a 390 px e no desktop; o texto passa no contraste sobre o pior trecho; o E2E de desempenho continua passando.

- [ ] **F16.8** Enquadramento: dado "D4" cortado e retrato torto (item 7).
  - *Escopo:* dois defeitos de CSS. No select do Dado, espaçamento lateral menor e seta própria. No retrato, `object-fit: cover`, `object-position: center 25%` e `display: block` no seletor certo.
  - *Pronto quando:* "D4" a "D100" aparecem inteiros a 390 px; fotos em pé, deitadas e quadradas aparecem sem esticar e centradas no círculo.

- [ ] **F16.9** Markdown num campo só, com Editar / Visualizar (item 8).
  - *Escopo:* componente `CampoMarkdown` com a barra "Editar | Visualizar", aplicado nos 9 pontos que hoje usam padrões diferentes; Lore e Guia passam a usar o mesmo componente. Abre em Visualizar quando já tem texto e em Editar quando está vazio. Os extras de cada lugar continuam ("/" para linkar e "Inserir imagem").
  - *Situação:* a barra "Editar | Visualizar" aparece na descrição do item, no modelo de Itens (`design/modelos/itens.html`), feito em 23/12/2026 e aprovado pelo dono no mesmo dia.
  - *Pronto quando:* todo campo de markdown do app tem os mesmos dois botões e nenhum mostra escrita e prévia ao mesmo tempo.

- [ ] **F16.10** Tirar o castelo e o planeta do cabeçalho da ficha (item 9).
  - *Escopo:* o gerador `design/pixel/gera_eras.py` deixa de emitir `--ilustracao-era`, e o cabeçalho perde essa camada de fundo nos 3 pontos do CSS. As formas ficam guardadas no script, para as cenas da F16.7.
  - *Pronto quando:* o cabeçalho não mostra castelo nem planeta em nenhuma das duas eras, a 390 px e no desktop.

- [ ] **F16.11** Cores de energia: a galáxia como núcleo do personagem (item 4b).
  - *Escopo:* três campos de cor em `ficha_sistema` (código hexadecimal, conferido pelo banco; vazios dão a galáxia de hoje): núcleo, braços e brilho. No painel de Energia da ficha de PC, três seletores com o desenho mudando ao vivo e "Voltar ao padrão". Cor escura demais é clareada só no desenho. Com cores próprias, a polaridade muda só o sentido do giro. Versões e backup levam as cores.
  - *Situação:* os três seletores, os atalhos e o "Voltar ao padrão" estão no modelo da F16.5 (`design/modelos/energia.html`), aprovado pelo dono em 26/12/2026. No modelo, a conta que clareia a cor escura é só um exemplo; a definitiva é desta tarefa. Nada mudou no app nem no banco.
  - *Pronto quando:* o dono de um PC escolhe até 3 cores e a galáxia muda na hora; a escolha fica guardada e volta ao reabrir; dois PCs com cores diferentes têm galáxias diferentes; nenhuma escolha deixa a galáxia invisível.

## F17. Conteúdo da ficha

Pedidos do dono em 21 e 22/12/2026 que mexem nos dados da ficha. O detalhe está em `plano/proximas-atualizacoes.md`, no item indicado em cada tarefa. Ordem sugerida: F17.5 (cria o diálogo de confirmação), F17.1 junto com a F17.6, F17.2, F17.4, F17.8 e F17.3. A F17.9 e a F17.7 esperam o documento de correções das regras.

- [ ] **F17.1** Aba de arquivados, marca de morto, desarquivar e apagar PC (item 2).
  - *Depende de:* F17.5 (diálogo de confirmação).
  - *Escopo:* ícone `caveira` em pixel art, sempre com a palavra "Morto" (cabeçalho da ficha, linhas das abas de arquivados e Relações). Jogador: pílula "Arquivados" em Personagens, e "Jogadores" só com os vivos. Mestre: pílulas "Ativas | Arquivadas". "Marcar como morto" pergunta na hora o que fazer com os itens, e uma RPC faz as duas coisas de uma vez. RPCs `desarquivar_pc` e `apagar_pc`, só do mestre; apagar só vale para arquivado, devolve os itens ao armazém e pede para digitar o nome do PC.
  - *Situação:* modelo aprovado pelo dono em 24/12/2026: `design/modelos/arquivados.html` (Personagens do jogador, com a pílula "Arquivados" e a marca de morto na linha, no cabeçalho da ficha e nas Relações) e `design/modelos/arquivados-mestre.html` ("Ativas | Arquivadas" e os diálogos de marcar como morto, desarquivar e apagar). As escolhas do modelo, aprovadas com ele, estão no item 2 do plano e fazem parte do escopo. Nada mudou no app nem no banco.
  - *Pronto quando:* um PC morto não aparece mais junto dos vivos para ninguém e é reconhecido de relance pela caveira; o mestre responde sobre os itens no próprio ato; desarquivar devolve a ficha ao jogador; apagar um arquivado devolve os itens ao armazém. Testes SQL: jogador não marca morte, não desarquiva nem apaga; desarquivar com outro PC ativo falha; apagar PC ativo falha.

- [ ] **F17.2** O PC não vê o próprio nível de ameaça (item 10).
  - *Escopo:* em `FichaCompleta`, o brasão e o nível só aparecem para o mestre ou quando a ficha não é o PC de quem está vendo; na lista de Personagens, o chip some no PC do próprio jogador. O "Poder total" continua.
  - *Pronto quando:* o jogador não vê cor nem nível de ameaça no próprio PC, em nenhuma tela; continua vendo nos outros; o mestre vê tudo.

- [ ] **F17.3** ⚠ Familiares: quem está ligado ao personagem (item 11).
  - *Depende de:* F17.4 (Raça), F17.5 (diálogo e devolução de item) e F17.8 (lista com busca e seletor de personagem).
  - *Ícone da aba:* duas estrelas ligadas por uma órbita, nunca uma pata (familiar não é pet). Desenho em `design/modelos/arte/icone-familiares-lua.png` e `-sol.png`.
  - *Escopo:* o familiar é um NPC com vínculo, sem tipo novo: coluna `vinculado_a_id` em `personagens` (só NPC, ligado a um PC ou a outro NPC, a um só por vez; quem já é familiar não tem familiares, e quem tem familiares não vira familiar). Só o mestre liga, passa e desfaz o vínculo, e só ele edita a ficha do familiar. Pílula "Familiares" nas Fichas do mestre. Aba "Familiares" no menu da ficha, com um cartão por familiar (ícone, nome, corações, nível, raça e anéis) e o atalho de Vida, Estamina e PM. O jogador do PC ligado lê a ficha inteira do familiar (função `eh_familiar_meu` nas regras de leitura) e usa o atalho por uma função própria (`ajustar_recurso_familiar`), e nada mais. O medidor de afinidade é a Relação entre o personagem e o familiar, criada ao ligar. A spec ganha uma seção de familiares.
  - *Situação:* modelo feito em 23/12/2026 e aprovado pelo dono em 24/12/2026: `design/modelos/familiares.html` (a aba da ficha, com os cartões, o atalho, "Mudar afinidade" e a ficha do familiar em leitura) e `design/modelos/familiares-mestre.html` (a pílula do mestre, com a lista e os diálogos de criar, ligar, passar e desfazer o vínculo). Regra que veio do modelo, aceita com a aprovação: um NPC que já tem familiares não pode virar familiar. Nada mudou no app nem no banco.
  - *Depende de você:* aprovar a seção de familiares na spec.
  - *Pronto quando:* o mestre liga um NPC a um PC ou a outro NPC, com a nota e a afinidade do vínculo; o jogador vê os familiares do seu PC na aba Familiares, com os corações, e desconta Vida, Estamina e PM por ali; só o mestre edita a ficha do familiar; o familiar aparece nos links e na Lore; desfazer o vínculo devolve o familiar à lista de NPCs. Testes SQL: o jogador do PC ligado lê tudo e não altera nada além dos três valores, pela função; outro jogador não usa o atalho; com o PC morto o atalho recusa.

- [ ] **F17.4** Campo Raça, em texto livre (item 12).
  - *Escopo:* coluna `raca` em `ficha_sistema` (até 40 letras), no molde da facção. Edição ao lado da facção e pílula ao lado da Classe, escondida quando vazia; aparece nas leituras de NPC e de PC liberado. Entra na importação (playbook, validação e RPC) e nas versões. O valor de quem já tem "Raça" em `campos_cabecalho` é copiado para a coluna nova.
  - *Pronto quando:* dá para escrever a raça na ficha, ela aparece no cabeçalho, entra nas versões, no backup e na importação.

- [ ] **F17.5** Apagar itens e equipamentos, com confirmação (item 13).
  - *Escopo:* `DialogoConfirmacao` em `src/ui`, que a F17.1 e a F17.3 também usam. Jogador: "Apagar" devolve o item ao armazém (RPC `devolver_item`), e ele pega de volta pelo ID. Mestre: "Apagar de vez" no Armazém. `itens_apagar` passa a ser só do mestre: hoje o banco deixa o jogador apagar de vez pela API. Confirmação também ao apagar efeito de equipamento.
  - *Situação:* modelo feito em 23/12/2026: o botão "Apagar" e o diálogo de confirmação, com o texto do plano, estão em `design/modelos/itens.html`; o diálogo também está na folha de peças. Aprovado pelo dono em 23/12/2026. Nada mudou no app nem no banco.
  - *Pronto quando:* o jogador apaga um item, ele aparece no armazém do mestre e pode ser pego de volta pelo ID; o mestre apaga de vez no armazém; toda exclusão pede confirmação no visual do app. Testes SQL: jogador não apaga de vez; devolver só o próprio item.

- [ ] **F17.6** O jogador não vê o próprio PC na aba Personagens (item 16).
  - *Escopo:* `listarPcsJogador` deixa de trazer o PC de quem está olhando. Vai na mesma branch da F17.1, que mexe na mesma consulta. A lista vazia diz "Nenhum outro personagem ainda".
  - *Situação:* aparece no modelo dos Arquivados (`design/modelos/arquivados.html`), feito em 24/12/2026: "Jogadores" sem o PC de quem olha, e o PC morto dele em "Arquivados", com "Seu personagem" ao lado. Aprovado pelo dono em 24/12/2026.
  - *Pronto quando:* o jogador abre Personagens e vê só os PCs dos outros jogadores e os NPCs liberados.

- [ ] **F17.7** ⚠ Botão "Cálculos": a cola das contas da ficha (item 17).
  - *Depende de:* F17.9. **Em espera:** o mestre está revisando as regras dos cálculos automáticos (aviso do dono em 23/12/2026), e a cola descreve cada regra em uma frase.
  - *Escopo:* botão "Cálculos" no cabeçalho da ficha, só para o mestre, que abre a gaveta de `src/ui/Gaveta.tsx` em modo não modal. Cada regra em uma frase, com os números vindos de `regras/tabelas.ts`, e "Nesta ficha" com a conta do personagem aberto. A Cola de mesa antiga (`ColaDeMesa.tsx`, sem uso desde a F13.4) volta como uma seção da gaveta.
  - *Pronto quando:* o mestre abre qualquer ficha, aperta "Cálculos" e lê cada regra com o número certo e com a conta daquela ficha; a gaveta fica aberta enquanto ele edita; mudar um número nas tabelas muda o texto da cola.

- [ ] **F17.8** Busca e paginação em todas as listas e seletores de personagens (item 18).
  - *Escopo:* a busca e a página ficam guardadas ao abrir uma ficha e voltar. A `ListaPaginada` ganha a contagem, um texto extra de busca e filtros (em NPCs: "Todos | Liberados | Não liberados"). Seletor de personagem com busca em "Relacionar com" e no destino de item. A aba Contas ganha a lista das contas cadastradas. A lista de relações da ficha passa a usar a mesma peça. Completa a regra do começo deste arquivo: toda lista tem barra de pesquisa e paginação.
  - *Situação:* o seletor de personagem e a lista com busca, contagem e paginação estão no modelo dos Familiares do mestre (`design/modelos/familiares-mestre.html`) e na folha de peças, feitos em 23/12/2026 e aprovados pelo dono em 24/12/2026. A lista do seletor abre por cima do que vem depois, sem empurrar o resto.
  - *Pronto quando:* toda lista de personagens tem busca e paginação; voltar de uma ficha mantém a busca e a página; todo lugar em que se escolhe um personagem tem busca; a aba Contas mostra as contas cadastradas.

- [ ] **F17.9** ⚠ Corrigir as regras de cálculo (item 19).
  - *Depende de você:* o documento com as correções das regras, que o mestre está preparando (aviso de 23/12/2026). **Em espera até ele chegar.**
  - *Escopo:* aplicar o documento no código (`src/features/fichas/regras/`), na spec, no playbook de importação e nos testes. Respondido pelo dono em 22/12/2026, a conferir com o documento: custo de Estamina das ações 100, 140 e 90; PM da classe Mágica 4 por nível, contando o primeiro; Estamina e PM contando os níveis de todos os ciclos, como a Vida (falta o número: a Estamina da Trafal iria de 8.280 para 15.730). O item 19 do plano lista onde cada regra mora.
  - *Pronto quando:* o código, a spec, o playbook e os testes dizem o mesmo que o documento; o PR mostra o que muda nas fichas que já existem.

## F18. Notificações e chat

Pedidos do dono em 22/12/2026. O detalhe está nos itens 14 e 15 de `plano/proximas-atualizacoes.md`. A F18.3 é independente. A F18.1 vem depois do ícone (F16.3), que aparece na notificação.

- [ ] **F18.1** ⚠ Notificações como coisa própria e aviso de sessão marcada (item 14, entrega 1).
  - *Depende de:* F9.4 (os três passos manuais do push) e, de preferência, F16.3.
  - *Escopo:* o código de push sai da pasta do chat. Data e hora opcionais no guia. Chave "Avisar os jogadores desta sessão", desligada por padrão, com título igual ao título do guia e corpo com a data e a hora; o guia guarda quando avisou. O service worker passa a ler título, corpo, assunto e destino. Cartão "Próxima sessão" para o jogador, por uma função do banco que devolve só o título, a data e a hora. Sistema > Notificações, com a chave do aparelho e uma chave por assunto (Sessão marcada, Lembrete da sessão e Chat), em `preferencias_usuario`.
  - *Situação:* modelo aprovado pelo dono em 25/12/2026: `design/modelos/notificacoes.html` (Sistema > Notificações, o cartão "Próxima sessão" e o texto dos popups) e `design/modelos/notificacoes-mestre.html` (data e hora opcionais no guia, a chave de avisar com a confirmação, "Jogadores avisados em …" e "Avisar a mudança"). As escolhas do modelo, aprovadas com ele, estão no item 14 do plano e fazem parte do escopo. Nada mudou no app.
  - *Depende de você:* fazer os passos da F9.4 e testar no Android e no iPhone, com o app fechado.
  - *Pronto quando:* o mestre cria guia com ou sem data; com data e hora, ele escolhe avisar e cada jogador com a chave ligada recebe o popup, com o título e o horário, mesmo com o app fechado; tocar abre o app na "Próxima sessão"; em Sistema cada um liga e desliga cada assunto; nada do conteúdo do guia aparece.

- [ ] **F18.2** Lembrete automático antes da sessão, no tempo que o mestre escolher (item 14, entrega 2).
  - *Depende de:* F18.1.
  - *Escopo:* no guia, junto da chave de avisar, o campo "Lembrete (horas antes da sessão)": o mestre escolhe o tempo de cada sessão, em horas inteiras de 1 a 72, e o número fica guardado com o guia (nasce em 6) e vale ao sair do campo, sem o botão Salvar. Um agendador no servidor roda a cada 15 minutos e manda o lembrete das sessões avisadas cuja hora do lembrete já chegou. A sessão é guardada com data, hora e fuso (horário de Brasília), e cada lembrete enviado fica marcado. Se a sessão começar em menos horas do que o escolhido, não há lembrete; se a data ou a hora mudar, o lembrete é refeito.
  - *Situação:* modelo aprovado pelo dono em 25/12/2026, com um pedido: o tempo do lembrete deixa de ser fixo em 6 horas. O dono decidiu que quem escolhe é o mestre, por sessão, digitando o número de horas. O campo já está em `design/modelos/notificacoes-mestre.html`, com a frase que diz quando o lembrete sai; `design/modelos/notificacoes.html` mostra o texto do popup e a chave "Lembrete da sessão" em Sistema, que só liga e desliga. Os detalhes do campo (horas inteiras de 1 a 72, vale ao sair do campo, o que acontece depois que o lembrete sai) foram confirmados pelo dono em 26/12/2026; estão no item 14 do plano e fazem parte do escopo. Nada mudou no app.
  - *Pronto quando:* o mestre escolhe o tempo do lembrete em cada sessão, e o lembrete chega nessa hora (6 horas antes, se ele não mexer), uma vez só, para quem tem a chave ligada.

- [ ] **F18.3** Chat com o nome do personagem, aviso na tela e histórico de 2 dias (item 15).
  - *Escopo:* a mensagem leva o nome de exibição (o PC vivo do jogador, ou "Mestre", em dourado) e o identificador do personagem; o e-mail deixa de aparecer e de ser enviado aos outros. O histórico é apagado do aparelho 2 dias depois do envio (ao abrir o app, a cada mensagem e de hora em hora), e as mensagens antigas, só com e-mail, saem na atualização. Aviso curto na tela quando chega mensagem com o app aberto em outra aba. O popup com o app fechado passa a dizer "Nova mensagem de *Nome*"; essa parte depende da F18.1.
  - *Situação:* modelo aprovado pelo dono em 24/12/2026: `design/modelos/chat.html` (a conversa com o ícone e o nome de cada personagem e o mestre como "Mestre", o aviso na tela com o app aberto em outra aba, o contador do menu e o texto do popup). As escolhas do modelo, aprovadas com ele, estão no item 15 do plano e fazem parte do escopo. Para a implementação: o aviso parte do `Toast` de `src/ui/Estado.tsx`, com o corpo inteiro como botão, e o contador é o `shell__badge` de hoje. Nada mudou no app.
  - *Pronto quando:* no chat ninguém vê e-mail, só nomes de personagem e "Mestre"; mensagem com mais de 2 dias não está mais no aparelho; com o app aberto em outra aba aparece o aviso na tela; com o app fechado o popup diz quem enviou.
