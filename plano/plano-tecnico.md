# Plano técnico do MVP

**Base:** spec v1.39 (`spec/spec-rpg-mvp-v1.39.md`), schema v1.26 mais as migrações da reforma da ficha (`plano/plano-reforma-ficha.md`).
**Status:** rascunho para revisão. Define a ordem de construção e as decisões técnicas que a spec deixou abertas. Não repete regras de produto: quando algo for regra, vale a spec.

---

## 1. Arquitetura

Resumo da seção 12 da spec:

- **Front:** SPA em React e TypeScript, com Vite, publicada na Vercel como PWA.
- **Dados e permissões:** Supabase (Postgres, Auth, Storage, Realtime e Edge Functions). O navegador fala direto com o Supabase, com o token do usuário logado.
- **Não existe servidor de aplicação próprio.** Toda regra de permissão fica no banco (RLS e funções SQL), e a interface só esconde o que o banco já bloqueia.
- **Chaves:** a `publishable key` (antes chamada de anon key) vai no app. A `secret key` (antes service_role) fica só nas Edge Functions, como variável de ambiente.

## 2. Estrutura do repositório

Proposta, no formato que o Supabase CLI espera:

```
uni-app-mvp/
├─ spec/                      spec do MVP (versões fechadas)
├─ plano/                     plano técnico e tarefas
├─ supabase/
│  ├─ referencia/             schema v1.26 de referência, sem execução
│  ├─ migrations/             migrações SQL versionadas (seção 4)
│  ├─ functions/              Edge Functions (validação de upload, push do chat)
│  └─ tests/                  testes de permissão em SQL
├─ src/
│  ├─ app/                    entrada, rotas, providers, barra de abas
│  ├─ features/               um diretório por área
│  │  ├─ auth/
│  │  ├─ fichas/              identidade, atributos, cor de ameaça, seções, textos, versões
│  │  ├─ itens/
│  │  ├─ relacoes/
│  │  ├─ lore/                árvore, linha do tempo, liberações, links
│  │  ├─ conhecimentos/
│  │  ├─ guia/
│  │  ├─ sistema/             PDF e atalhos
│  │  ├─ imagens/             upload, biblioteca, seletor
│  │  ├─ chat/
│  │  ├─ backup/
│  │  └─ ajuda/               manuais
│  ├─ shared/                 cliente Supabase, markdown, tipos gerados, cor, componentes
│  └─ tipos/                  tipos gerados do banco (não editar à mão)
├─ public/                    ícones e manifest do PWA
├─ tests/                     testes unitários e fluxos no navegador (Playwright)
├─ README.md                  manuais do jogador e do mestre (decisão 91)
└─ package.json
```

As pastas `db/` e `tests/` atuais foram movidas: o schema de referência vai para `supabase/referencia/`, os testes para `supabase/tests/`, e o diagrama para `plano/`. `supabase/migrations/` fica vazia até a F0.6, quando o schema for dividido em migrações com nome de data. Assim a CLI do Supabase não tenta rodar o arquivo de referência.

## 3. Stack

Conforme a tabela da seção 12.2 da spec, com estas escolhas:

| Item | Escolha |
|---|---|
| Linguagem e build | TypeScript, Vite |
| Interface | React |
| Dados no cliente | TanStack Query |
| Markdown | react-markdown com rehype-sanitize, sem HTML embutido |
| Arrastar e soltar | dnd-kit |
| PWA | vite-plugin-pwa (Workbox) |
| Histórico do chat | Dexie (IndexedDB) |
| Compressão de imagem | Canvas no navegador, saída em WebP |
| Cor de ameaça | chroma-js, para interpolar em LAB |
| Tipos do banco | `supabase gen types typescript`, gerado a partir das migrações |
| Testes unitários | Vitest |
| Testes de fluxo | Playwright |
| Testes de permissão | SQL, rodado contra o Supabase local (seção 6) |

## 4. Banco de dados como código

- O schema v1.26 é a referência. Ele vira migrações em `supabase/migrations/`, em ordem numerada.
- **Primeira migração:** o schema inteiro da v1.26, separado em arquivos por área (tipos e tabelas, funções, triggers, RLS, Realtime e Storage, funções de operação). Assim cada alteração futura gera uma migração nova, e o histórico fica legível.
- **Alterações depois:** nunca editar uma migração já aplicada. Toda mudança vira uma migração nova.
- **Stubs de teste (`pg_stubs_supabase.sql`):** servem só para rodar os testes em Postgres puro. No Supabase local, `auth`, `storage` e `realtime` já existem, e os stubs não entram nas migrações.
- **Tipos gerados:** cada mudança de schema regenera `src/tipos`. Se o código não acompanhar o banco, o build quebra (spec 12.6).

## 5. Fases de construção

Cada fase termina com o que está funcionando e testado. A ordem segue a dependência entre as partes: sem identidade e permissão, nada mais funciona.

### F0. Fundação
- Projeto Vite, React e TypeScript, com lint, Vitest e Playwright.
- PWA básico (manifest e service worker), com instalação na tela inicial.
- Projeto Supabase de desenvolvimento e Supabase local via CLI.
- Vercel conectada ao repositório, com um preview por branch.
- **Pronto quando:** o app abre na Vercel, o build passa e os testes de exemplo rodam.

### F1. Acesso e identidade
- Login com Google via Supabase Auth.
- Lista de e-mails autorizados e a trigger que recusa contas não cadastradas (spec seção 4).
- Papel de mestre ou jogador, lido do banco.
- Tela inicial do jogador: botão para criar ficha, ou entrada direta na ficha do PC ativo (spec 5.5). O desenho visual é decidido fora da spec.
- **Pronto quando:** e-mail não cadastrado é recusado; jogador cadastrado entra; mestre cadastra e vê a lista.

### F2. Fichas
- Identidade de PC e NPC, nome, cabeçalho em linhas, oito atributos fixos (v1.39), marcação Principal.
- Seções e entradas, com apagar seção mostrando a contagem de entradas.
- Blocos de texto (anotações, maestrias e perícias), com o mesmo editor e o comando `/` (spec 5.9).
- Cor de ameaça e poder total pelas funções SQL, e a paleta e a interpolação no front (spec 5.8).
- Notas do mestre, versões (5 por ficha, restauração com salvamento prévio).
- Morte de PC pelo mestre, com ficha arquivada e pendência de itens.
- **Pronto quando:** a suíte de permissão de fichas passa e a cor bate com a tabela de exemplos da spec 5.8.

### F2R. Reforma da ficha (spec v1.39)
- Ficha no novo modelo: oito atributos, dado escolhido, recursos, passivos e bônus efetivo calculados no navegador, bônus manuais, nível, resets e classe como campos próprios, maestrias e perícias estruturadas, caminhos de energia, categoria de item e cola de mesa.
- Tabelas novas: `ficha_sistema`, `bonus_ficha`, `maestrias_personagem`, `pericias_personagem` e `caminhos_personagem`. Colunas novas em `atributos_personagem` e `itens`. Versões e testes de permissão atualizados.
- Roteiro, schema alvo, módulo de cálculo e ordem em `plano/plano-reforma-ficha.md`. Tarefas F2R.1 a F2R.12 em `plano/tarefas.md`.
- **Pronto quando:** a ficha da Trafal mostra os valores calculados da spec 5.11 (HP 60.700, Estamina 8.280, carga 326 kg etc.) e a suíte de permissão passa com as tabelas novas.

### F3. Imagens e biblioteca
- Componente de upload: nome, etiquetas obrigatórias, pré-visualização, aviso de resolução, pixel art.
- Ajuste no navegador antes do envio, com saída em WebP (tabela da spec 12.7).
- Hash do conteúdo para não repetir imagens.
- Biblioteca de pixel art, seletor com três abas e comando `/imagem`.
- **Validação no servidor:** Edge Function que confere o tipo real do arquivo e o tamanho antes de gravar em `midias` (ver seção 7, decisão 2).
- Apagar imagem, somente o mestre, com aviso se estiver em uso.
- **Pronto quando:** formato inválido é recusado no navegador e no servidor; imagem oculta de NPC não gera link para o jogador.

### F4. Itens
- Criação (jogador vai para a própria ficha; mestre vai para o armazém), ID de 10 caracteres gerado no cliente.
- Reivindicar, transferir e retirar por funções SQL, em uma operação.
- Ativar e desativar, aba de inativos, flag de visibilidade de itens de NPC.
- Pendência de itens de PC arquivado (spec 6.9).
- Avisos de transferência pelo canal privado (ligado à F5).
- **Pronto quando:** dois jogadores não conseguem reivindicar o mesmo item; PC arquivado não transfere nem reivindica.

### F5. Relações e afinidade
- Relações, afinidade de 1 a 10 corações, nota curta.
- Avisos de afinidade e de transferência pelos canais privados `afinidade:<id>` e `transferencia:<origem>:<destino>`.
- **Pronto quando:** o jogador não recebe avisos de outros PCs, e o aviso não é gravado no servidor.

### F6. Lore
- Árvore de pastas e documentos, sem limite de profundidade. Mover e apagar pasta com destino ou confirmação.
- Liberação por ficha, recursiva ou só o nó, com allowlist em `liberacoes_lore`.
- Texto com imagens embutidas (`midia:ID`), capas e ícones.
- Links com `/`, índice local de títulos, "Referenciado por", "conteúdo não liberado" e "conteúdo removido".
- Linha do tempo: ano do mundo, posição fracionária, redistribuição quando as posições se aproximam, arrastar um evento.
- **Pronto quando:** a suíte de permissão de lore passa, e um segredo não aparece no título de um link.

### F7. Conhecimentos
- Conhecimentos criados pelo jogador, com texto e imagens.
- Conhecimentos liberados pelo mestre, como referências vivas à lore (spec 5.3 e 7.5).
- **Pronto quando:** a revogação de uma liberação faz o item sumir da aba do jogador.

### F8. Guia e sistema de jogo
- Guia da aventura: modelo de seções, duplicar, links com `/`, lista por data.
- Aba Sistema de jogo e ajuda: PDF de até 15 MB em pasta própria do Storage, atalhos com nome, link e texto.
- Manuais do jogador e do mestre no README, mostrados na aba Ajuda.
- **Pronto quando:** o jogador vê o PDF e os atalhos, mas não edita nem vê o guia.

### F9. Chat
- Canal único com Realtime (`mesa-chat`). O servidor guarda cada mensagem por 12 horas (`mensagens_chat`, F21.2), para quem estava com o app fechado.
- Histórico local em Dexie, por aparelho.
- Notificação push por Edge Function, que não grava a mensagem e não envia o conteúdo.
- Preferência de notificação por usuário. Quem envia não recebe a própria notificação.
- **Pronto quando:** a mensagem chega em tempo real, some do servidor logo após o envio e a notificação não traz o texto.

### F10. Backup
- ZIP com JSON, documentos da lore e conhecimentos em `.md` com as imagens ao lado, e a pasta de imagens.
- Escopo diferente para mestre e jogador (spec 10).
- **Pronto quando:** o backup do jogador não contém nada de outros personagens nem de NPC não liberado.

### F11. Offline e acabamento
- Cache do shell pelo service worker. Fichas, lore, notas, conhecimentos e imagens já carregadas ficam disponíveis sem internet.
- Ajustes de toque e de layout para celular.
- **Pronto quando:** o app abre sem internet e mostra o último estado carregado.

### F12. Fechamento
- Testes de permissão rodando no Supabase real, com login Google, Storage e Realtime de verdade.
- Fluxos completos no navegador da spec 13.
- README com os manuais completos.
- **Pronto quando:** todos os testes passam no ambiente real e a v1.39 é o que está rodando.

## 6. Testes

- **Permissão (SQL):** a suíte atual (`testes_schema_v1.26.sql`) cresce junto com cada fase. Hoje cobre leitura, escrita, morte, itens, lore, Storage, Realtime, versões e textos. Cada fase acrescenta os seus casos.
- **Regra de teste:** nenhuma verificação pode depender do resultado de um comando que a própria operação alterou no mesmo comando. Lição do teste de `apagar PC`, corrigida na v1.25.
- **Unitários (Vitest):** cálculo de cor e razão, cálculo de passivos e recursos, paleta e interpolação, validação de formato, montagem de caminho da lore e linha do tempo.
- **Fluxos (Playwright):** login, criação de ficha, upload com formato inválido, texto com imagem na lore, liberação de lore, versões e chat.

## 7. Decisões

Confirmadas pelo mestre:

1. **Pastas:** `supabase/migrations/` e `supabase/tests/`, como na seção 2.
2. **Validação de upload:** Edge Function para checar o tipo real e o tamanho antes de gravar em `midias`, na fase F3.
3. **Formatos e tamanho:**
   - Entrada: JPEG, PNG, WebP e GIF estático. SVG, GIF animado e vídeo são recusados.
   - Guardado: sempre WebP. Pixel art vai em WebP sem perda.
   - Limite de 15 MB para o arquivo original, checado no navegador. O original não é guardado.
   - Limite de 2 MB para o arquivo guardado, corrigindo o schema (tarefa F3.2).
   - Se o Safari do macOS não codificar WebP pelo Canvas, o fallback é PNG para pixel art (a verificar na F3.3).
4. **Primeira migração:** gerada do schema v1.26 em arquivos separados por área (seção 4).
5. **Testes de permissão:** SQL puro, sem pgTAP.


## 8. Próximo passo

As tarefas, com uma lista por fase, critério de pronto e dependências, estão em `plano/tarefas.md`. Cada fase vira uma branch `feature/...` a partir da `develop`, com PR para a `develop`.
