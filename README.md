# UniPolaris

Aplicativo web (PWA) para conduzir uma campanha de RPG de mesa: fichas de
personagens, lore com linha do tempo, itens, guia da aventura, chat da
mesa e sistema de jogo — tudo com permissões definidas no banco (RLS),
não apenas escondidas na interface.

## Stack

- **Interface:** React + TypeScript + Vite, PWA com `vite-plugin-pwa`
- **Backend:** Supabase (Postgres + RLS, Auth Google, Storage,
  Realtime, Edge Functions)
- **Markdown:** react-markdown + rehype-sanitize (sem HTML embutido)
- **Histórico do chat:** Dexie (IndexedDB), só no aparelho
- **Backup:** ZIP gerado no navegador (`fflate`)

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY
supabase start               # banco local em http://127.0.0.1:54321
npm run dev
```

Login com a conta Google autorizada pelo mestre (ou as contas de teste
`UNI_EMAIL`/`UNI_PASSWORD` em `.env.local` para os testes E2E).

---

# Manual do jogador

## Login

Entre com sua conta Google. O mestre cadastra o seu e-mail na aba
**Fichas > Contas**; sem cadastro, o acesso é negado. O botão **Sair** fica
no fim de **Mais > Sistema**.

## Minha ficha

Sua ficha de PC com abas internas:

- **Atributos e recursos:** edite os campos liberados pelo mestre.
  Recursos como vida, energia e foco têm controle de valor atual e
  máximo; passivos são calculados automaticamente a partir dos seus
  atributos, bônus e maestrias.
- **Bônus:** bônus percentuais e fixos aplicados sobre atributos e
  recursos.
- **Maestrias e perícias:** marcadas individualmente; em NPCs, o mestre
  decide quais o jogador vê.
- **Caminhos:** progressões da sua classe/fação.
- **Seções e entradas:** blocos de texto livres que o mestre pode
  liberar campo a campo.
- **Versões:** o mestre pode salvar versões da ficha; você pode
  restaurar uma versão anterior quando ele permitir.

Se o mestre **arquivar** a ficha, ela fica somente leitura para você e
os itens ficam bloqueados até ele decidir.

## Personagens

- **Jogadores:** fichas dos outros PCs. Você vê só as partes que cada
  dono liberou para você.
- **NPCs:** fichas de NPC liberadas pelo mestre, com os blocos
  marcados como visíveis.
- **Relações:** adicione relações de afinidade com PCs e NPCs
  visíveis. Elas aparecem para o mestre em tempo real, e quedas de
  afinidade geram aviso.

## Itens

Veja e gerencie os itens da sua ficha: abas de ativos/inativos, busca,
e transferência para outro PC seu ou para um NPC, quando permitido.
Transferências geram aviso para o destinatário e para o mestre — sem
expor o nome do item.

## Lore

Documentos do mundo que o mestre **liberou para a sua ficha**, sempre
com o conteúdo atual — não é cópia. O caminho (`Mundo > Reino > Doc`)
aparece em cada item. Revogar a liberação remove o documento na hora.
Na mesma aba ficam os seus **conhecimentos** (notas com texto e
imagens, só suas) e anotações.

## Chat

Canal único da mesa, em tempo real, para todos os conectados. O
histórico fica **só no aparelho** (IndexedDB) — nada é gravado no
servidor. O botão **Chat** mostra um contador de mensagens não lidas e
toca um aviso sonoro quando chega mensagem com o chat fechado. Você
pode ligar/desligar **notificações push** neste aparelho pela aba Chat.

## Sistema

PDFs do sistema de jogo e atalhos de referência cadastrados pelo
mestre. Você abre os PDFs e segue os links, mas não edita nada.

## Backup

Na aba **Sistema**, baixe um arquivo ZIP com tudo o que você pode ver:
dados em JSON, documentos e conhecimentos em Markdown e a pasta de
imagens.

## Limitações conhecidas

- **Chat offline:** mensagens enviadas com você desconectado **não**
  são entregues depois — o chat não grava nada no servidor. Quem estava
  offline perde a mensagem (o push só avisa que houve mensagem nova).
- **iPhone:** fora do escopo do MVP.
- **Supabase free:** o projeto pausa após ~1 semana sem uso; reative no
  painel do Supabase (Project Settings → General → Restore project) e
  os dados continuam lá.

---

# Manual do mestre

Tudo do manual do jogador, mais:

## Cadastrar jogadores

Aba **Fichas > Contas**: cadastre pelo e-mail Google. Gerencie pendências de
itens de PCs arquivados (retirar para o armazém ou deixar).

## Fichas de PC e NPC

Crie, edite, arquive e restaure fichas. Em NPCs, controle a visibilidade
de cada seção, campo, anotação, imagem e item. A **cor de ameaça** é
calculada por ficha e pode ser comparada entre elas e liberada.

## Estrutura da lore

Aba **Lore** — o coração da campanha:

- **Árvore de pastas e documentos** sem limite de profundidade; cada
  pasta pode ter **ícone** (pixel art 32×32) e cada documento **capa**
  (até 1600 px) com toque para tela cheia.
- **Linha do tempo:** documentos ganham `ano_mundo` (negativo = a.C.)
  e `posicao_ano` fracionária; visualize por tempo, posicione
  "antes/depois" de outro documento e arraste para reordenar.
- **Imagens embutidas:** botão "Inserir imagem" grava
  `![nome](midia:ID)` no texto — renderiza no app e vira caminho
  relativo no backup.
- **Liberação:** cada nó pode ser liberado para uma ficha como
  **recursivo** (cobre o conteúdo futuro) ou **selecionado** (só os
  nós marcados). Revogar remove na hora. O jogador vê só o liberado,
  como referência viva.
- **Busca:** ache documentos pelo título com o caminho completo.
- **Paginação:** listas longas paginam de 20 em 20.

## Links entre conteúdos (comando `/`)

Digite `/` em qualquer editor markdown (documentos da lore, seções do
guia, conhecimentos, anotações) para buscar e inserir links para nós
da lore, PCs, NPCs e itens — salvos como `[Título](esquema:ID)`.

- Na exibição, o rótulo gravado **nunca aparece**: o nome atual do
  destino é resolvido na hora, com etiqueta de tipo
  (Lore/Personagem/Item).
- Conteúdo **oculto** mostra "conteúdo não liberado" sem vazar o
  título; destino apagado mostra "conteúdo removido".
- Ao fim do documento, **"Referenciado por"** lista o que aponta para
  ele; na ficha do PC, **"Citado em"** mostra onde ele é mencionado.
- Link **não libera nada** — a visibilidade continua sendo o RLS.

## Seletor de imagens e etiquetas

A biblioteca única guarda pixel art e ilustrações. Ao enviar imagem,
**etiquetas são obrigatórias**; o comando `/imagem` dentro do texto
insere uma imagem da biblioteca. Toda imagem só é visível onde o
conteúdo que a usa é visível.

## Notas do mestre

Bloco de notas só seu, com markdown e imagens, vinculado à ficha.

## Guia da aventura

Aba **Guia** — um guia por sessão (título + data), só você vê. Seções
prontas: sinopse, objetivos, cenas, NPCs, lore, itens e checklist
(checkbox, edição inline). Duplicar cria "(cópia)" editável com os
links `/` ressincronizados.

## Itens e armazém

O armazém guarda itens sem dono. Entregue itens do armazém para fichas,
retire itens de PCs arquivados quando decidir a pendência, e transfira
entre fichas. Transferências avisam os envolvidos sem nomear o item.

## Sistema de jogo

Aba **Sistema**: envie PDFs do sistema (até 15 MB, bucket próprio) e
cadastre atalhos de referência com link e ordem. Todo usuário abre os
PDFs e vê os atalhos; só você envia e edita. A mesma aba tem a seção
de **ajuda** com o manual resumido do papel.

## Backup completo

Baixe o ZIP na aba **Sistema**: todas as tabelas da campanha em JSON,
documentos e conhecimentos em Markdown, e **todas** as imagens que o
sistema permite ver — inclusive pixel art e capas/ícones, porque faz
parte da lore. Versões salvas das fichas entram no JSON.

## Limitações conhecidas

- Chat offline e iPhone: mesmas ressalvas do manual do jogador.
- Supabase free pausa após ~1 semana sem uso — reative no painel.
