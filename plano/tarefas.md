# Tarefas do MVP

**Base:** `plano/plano-tecnico.md` e spec v1.35.
**Como usar:** cada fase vira uma branch `feature/fN-nome` a partir da `develop`, com um PR para a `develop`. Uma tarefa só é concluída quando o critério de pronto dela passa.
**Marcação:** ⚠ indica tarefa que depende de você (conta, painel ou decisão). Todas as outras eu faço.

Legenda de status: `[ ]` pendente, `[x]` concluída.

---

## F0. Fundação

- [x] **F0.1** Mover `db/` e `tests/` para a estrutura da seção 2 do plano (schema em `supabase/referencia/`, testes em `supabase/tests/`, diagrama em `plano/`).
  - *Pronto quando:* a estrutura da seção 2 do plano existe e o histórico do git é preservado (`git mv`).
- [x] **F0.2** Criar o projeto Vite, React e TypeScript na raiz, com `package.json`, `tsconfig` e `.gitignore`.
  - *Pronto quando:* `npm run build` gera a pasta de saída sem erro.
- [x] **F0.3** Configurar lint, Vitest e Playwright, com um teste de exemplo em cada.
  - *Pronto quando:* `npm test` e o teste de navegador passam.
  - *Nota:* o lint ainda não foi configurado. Fica para quando houver código de verdade.
- [ ] **F0.4** Configurar o PWA com `vite-plugin-pwa`: manifest, ícones e service worker básico.
  - *Pronto quando:* o Chrome do computador oferece instalação do app.
- [ ] **F0.5** ⚠ Criar o projeto no Supabase (plano gratuito) e me passar a URL e a `anon key`. A `service_role` não sai do painel.
  - *Pronto quando:* a URL e a `anon key` estão configuradas no app, em `.env.local` ignorado pelo git.
- [ ] **F0.6** Subir o Supabase local com a CLI (`supabase start`) e confirmar que as migrações rodam do zero.
  - *Depende de:* F0.1.
  - *Pronto quando:* `supabase db reset` termina sem erro.
- [ ] **F0.7** ⚠ Conectar o repositório à Vercel (plano Hobby), com preview por branch.
  - *Pronto quando:* cada PR gera uma URL de preview.
- [ ] **F0.8** Gerar os tipos TypeScript do banco com `supabase gen types` e colocar em `src/tipos`.
  - *Depende de:* F0.6.
  - *Pronto quando:* o build passa usando os tipos gerados.

## F1. Acesso e identidade

- [ ] **F1.1** Migração com a tabela de e-mails autorizados e a trigger que recusa contas não cadastradas.
  - *Depende de:* F0.6.
  - *Pronto quando:* teste SQL confirma que um e-mail fora da lista não cria usuário.
- [ ] **F1.2** ⚠ Configurar o login com Google no Supabase Auth (client ID e secret do Google Cloud).
  - *Pronto quando:* o botão de login abre a tela do Google e volta autenticado.
- [ ] **F1.3** Tela de login e leitura do papel (mestre ou jogador) a partir do banco.
  - *Depende de:* F1.2, F0.8.
  - *Pronto quando:* mestre e jogador veem o próprio papel, e a sessão persiste ao reabrir o navegador.
- [ ] **F1.4** Tela inicial do jogador: botão para criar ficha, e entrada direta na ficha do PC ativo (spec 5.5). Desenho visual fora da spec.
  - *Depende de:* F1.3.
  - *Pronto quando:* jogador sem PC vê o botão, e jogador com PC ativo cai na ficha.
- [ ] **F1.5** Cadastro de jogadores pelo mestre (e-mail e papel).
  - *Depende de:* F1.3.
  - *Pronto quando:* o mestre cadastra um e-mail e esse e-mail consegue entrar.

## F2. Fichas

- [ ] **F2.1** Migração e tipos de identidade de PC e NPC, com criação dos nove atributos por trigger.
  - *Depende de:* F1.1.
  - *Pronto quando:* toda ficha nova tem exatamente nove atributos.
- [ ] **F2.2** Cabeçalho em linhas (`campos_cabecalho`), com visibilidade campo a campo em NPC.
  - *Pronto quando:* teste confirma que campo oculto não sai do banco para o jogador.
- [ ] **F2.3** Atributos: valor, dado (até 20 caracteres) e destaque, com poder total pela função SQL.
  - *Pronto quando:* o poder total aparece só para o mestre e o dono, e o jogador não recebe o número de outra ficha.
- [ ] **F2.4** Cor de ameaça: função SQL com o logaritmo de base 3 e o limite do extremo.
  - *Pronto quando:* todos os exemplos da tabela da spec 5.8 batem com o valor calculado.
- [ ] **F2.5** Paleta de dez pontos e interpolação em LAB com chroma-js, no front.
  - *Depende de:* F2.4.
  - *Pronto quando:* testes unitários confirmam as cores nos pontos da paleta e na transição de 1,3 para 1,6.
- [ ] **F2.6** Seções e entradas, com apagar seção mostrando a contagem de entradas.
  - *Pronto quando:* apagar uma seção remove as entradas, e o app pede confirmação com a contagem.
- [ ] **F2.7** Blocos de texto (`textos_personagem`) para anotações, maestrias e perícias, com o mesmo editor.
  - *Pronto quando:* os três blocos salvam, e o bloco de NPC só aparece para o jogador quando marcado.
- [ ] **F2.8** Editor de markdown com react-markdown e rehype-sanitize, sem HTML embutido.
  - *Pronto quando:* um texto com `<script>` é exibido como texto, sem executar.
- [ ] **F2.9** Notas do mestre (`notas_mestre`), lidas e editadas só pelo mestre.
  - *Pronto quando:* teste de permissão confirma que o jogador não lê nem grava.
- [ ] **F2.10** Versões: salvar, restaurar com salvamento prévio e limite de 5 por ficha.
  - *Pronto quando:* a sexta versão apaga a mais antiga, e a restauração cria a versão "Antes de restaurar".
- [ ] **F2.11** Morte de PC pelo mestre: arquiva a ficha e abre a pendência de itens.
  - *Depende de:* F4.5 (decisão de itens). Pode ser feita antes com a pendência só registrada.
  - *Pronto quando:* a ficha vira somente leitura para o jogador, e o mestre vê o aviso.
- [ ] **F2.12** Suíte de permissão de fichas, incluindo textos, atributos, versões e morte.
  - *Pronto quando:* todos os testes de fichas passam no Supabase local.
- [ ] **F2.13** Aba Fichas do mestre: lista de fichas de PC, ativas e arquivadas. Abrir, criar e editar qualquer ficha (spec 5.5 e 4).
  - *Pronto quando:* o mestre abre a ficha de qualquer PC, e a lista mostra as arquivadas separadas.
- [ ] **F2.14** Aba NPC do mestre: lista de todos os NPCs, criar NPC com nome obrigatório, editar a ficha completa e apagar NPC (só o mestre, spec 4).
  - *Depende de:* F2.1.
  - *Pronto quando:* o NPC criado aparece na lista, e o jogador não o vê antes da liberação.
- [ ] **F2.15** Controles de liberação de NPC para o jogador: nome da ficha, ícone e retrato, campos do cabeçalho, seções, anotações e maestrias, cor de ameaça, atributos. Cada um separado, como na spec 5.1 e 15.
  - *Depende de:* F2.14, F2.2, F2.7, F3.8.
  - *Pronto quando:* liberar só o nome não mostra mais nada da ficha ao jogador, e a cor e os atributos continuam separados.
- [ ] **F2.16** Aba NPC do jogador: lista só os NPCs liberados, com nome e ícone. Abrir mostra só o que foi liberado.
  - *Depende de:* F2.15.
  - *Pronto quando:* NPC não liberado não aparece na lista, nem por busca.
- [ ] **F2.17** Aba Ficha do jogador: mostra a ficha do PC ativo com a visibilidade da spec 5.3. Sem PC ativo, leva à tela inicial (F1.4).
  - *Depende de:* F2.2, F2.3, F2.6, F2.7.
  - *Pronto quando:* o jogador não vê atributo, ficha ou poder total de outro PC.
- [ ] **F2.18** Suíte de permissão e fluxos de NPC: criação, liberação em partes e visualização do jogador.
  - *Depende de:* F2.15, F2.16.
  - *Pronto quando:* testes de permissão e o fluxo no navegador passam para NPC liberado e não liberado.

## F3. Imagens e biblioteca

- [x] **F3.1** Decidir o formato de entrada e de armazenamento (plano, seção 7, decisão 3).
  - *Pronto quando:* a decisão está registrada no plano. Aprovada pelo mestre.
- [ ] **F3.2** Migração que reduz o limite do arquivo guardado (`midias.bytes` e bucket) de 15 MB para 2 MB. O limite de 15 MB do original continua no navegador.
  - *Depende de:* F0.6.
  - *Pronto quando:* teste SQL recusa um arquivo guardado acima de 2 MB.
- [ ] **F3.3** Ajuste no navegador: redimensiona na decodificação, mantém a proporção, sem cortar, e converte para WebP (ou PNG, se o Safari exigir).
  - *Pronto quando:* testes unitários confirmam as dimensões das faixas da spec 12.7.
- [ ] **F3.4** Componente de upload: nome, etiquetas obrigatórias, pré-visualização, aviso de resolução e marcação de pixel art.
  - *Depende de:* F3.3.
  - *Pronto quando:* imagem sem etiqueta não é enviada, e o aviso aparece antes do envio.
- [ ] **F3.5** Recusa no navegador de formato não aceito e de arquivo acima de 15 MB, com a mensagem do motivo.
  - *Pronto quando:* teste de fluxo mostra a mensagem certa para cada caso.
- [ ] **F3.6** Edge Function de validação: confere o tipo real do arquivo (pelos bytes), o tamanho e as dimensões antes de gravar em `midias`.
  - *Depende de:* F3.2.
  - *Pronto quando:* um arquivo com extensão `.webp` que é um PNG renomeado, ou um SVG, é recusado pelo servidor.
- [ ] **F3.7** Deduplicação por hash do conteúdo, reaproveitando a imagem já guardada.
  - *Pronto quando:* o mesmo arquivo enviado duas vezes gera uma linha só em `midias`.
- [ ] **F3.8** Biblioteca de pixel art compartilhada e seletor com as abas Biblioteca, Minhas imagens e Enviar nova.
  - *Pronto quando:* o seletor só lista imagens que o usuário pode ver.
- [ ] **F3.9** Comando `/imagem` com busca por nome e etiqueta.
  - *Depende de:* F3.8, F6.4 (mecanismo do `/`). Pode ser feito antes com a busca só por imagens.
  - *Pronto quando:* `/imagem cidade` lista as imagens com etiqueta "cidade".
- [ ] **F3.10** Registro de referências (`midia_referencias`) ao salvar texto, e apagar imagem só pelo mestre, com aviso de uso.
  - *Pronto quando:* imagem em uso não é apagada sem confirmação.
- [ ] **F3.11** Suíte de permissão de imagens: imagem oculta de NPC não gera link para o jogador.
  - *Pronto quando:* teste confirma o caso, e o link temporário não é gerado.

## F4. Itens

- [ ] **F4.1** Migração e tipos de item, com ID de 10 caracteres gerado no cliente e validado no banco.
  - *Pronto quando:* ID com menos de 10 caracteres é recusado.
- [ ] **F4.2** Criação: jogador cria na própria ficha, mestre cria no armazém.
  - *Pronto quando:* o teste confirma o destino de cada papel.
- [ ] **F4.3** Reivindicar item pela função SQL, em uma única operação.
  - *Pronto quando:* duas reivindicações simultâneas do mesmo item deixam só uma vencedora.
- [ ] **F4.4** Transferir entre PCs e retirar, por funções SQL com permissão.
  - *Pronto quando:* PC arquivado não transfere nem reivindica, e retirada só é feita pelo mestre.
- [ ] **F4.5** Pendência de itens de PC arquivado: retirar ou deixar com o personagem.
  - *Pronto quando:* a pendência fica aberta até o mestre decidir, mesmo offline.
- [ ] **F4.6** Ativar e desativar itens, aba de inativos e flag de visibilidade em NPC.
  - *Pronto quando:* item oculto de NPC e a imagem dele não aparecem para o jogador.
- [ ] **F4.7** Suíte de permissão de itens, incluindo armazém, ativo e inativo, e PC arquivado.
  - *Pronto quando:* todos os testes de itens passam.

## F5. Relações e afinidade

- [ ] **F5.1** Migração e tipos de relação, com afinidade de 1 a 10 e nota curta.
  - *Pronto quando:* afinidade fora de 1 a 10 é recusada.
- [ ] **F5.2** Tela de relações: nome, ícone e afinidade, com edição conforme a permissão.
  - *Depende de:* F5.1.
  - *Pronto quando:* jogador vê só as próprias relações, e não as de NPC não liberado.
- [ ] **F5.3** Avisos de afinidade pelo canal privado `afinidade:<id>`, sem gravação.
  - *Pronto quando:* o aviso chega ao mestre e não chega a outro jogador.
- [ ] **F5.4** Avisos de transferência pelo canal `transferencia:<origem>:<destino>`, sem gravação.
  - *Depende de:* F4.4.
  - *Pronto quando:* o aviso chega ao mestre e aos dois jogadores, sem nomear o item.
- [ ] **F5.5** Suíte de permissão de relações e canais privados.
  - *Pronto quando:* todos os testes passam.

## F6. Lore

- [ ] **F6.1** Migração e tipos de nós da lore, com ciclo bloqueado pela trigger.
  - *Pronto quando:* mover uma pasta para dentro dela mesma é recusado.
- [ ] **F6.2** Árvore de pastas e documentos, com criar, renomear, mover e apagar pelo mestre.
  - *Pronto quando:* apagar pasta com documentos pede destino ou confirmação digitando o nome.
- [ ] **F6.3** Liberação por ficha: recursiva ou só o nó, com allowlist em `liberacoes_lore`.
  - *Pronto quando:* PC novo não herda liberações, e revogar faz o nó sumir para o jogador.
- [ ] **F6.4** Links com `/`: busca em índice local, caminho do nó, e gravação como `lore:ID`.
  - *Pronto quando:* mover o nó não quebra o link.
- [ ] **F6.5** Regras de exibição de link: "conteúdo não liberado" e "conteúdo removido", e a lista "Referenciado por".
  - *Pronto quando:* o título de um nó não liberado não aparece para o jogador.
- [ ] **F6.6** Texto com imagens embutidas (`midia:ID`) e capa de documento.
  - *Depende de:* F3.4.
  - *Pronto quando:* a imagem aparece no texto, e o caminho gravado é `midia:ID`.
- [ ] **F6.7** Linha do tempo: ano do mundo, posição fracionária e redistribuição de posições próximas.
  - *Pronto quando:* inserir "antes de" e "depois de" calcula a posição sozinho.
- [ ] **F6.8** Arrastar um evento na linha do tempo, mudando só a posição dele.
  - *Pronto quando:* os outros eventos mantêm a posição.
- [ ] **F6.9** Suíte de permissão de lore, incluindo links, liberação e linha do tempo.
  - *Pronto quando:* todos os testes passam.

## F7. Conhecimentos

- [ ] **F7.1** Conhecimentos criados pelo jogador, com texto e imagens.
  - *Depende de:* F6.6.
  - *Pronto quando:* o dono edita, e o mestre lê.
- [ ] **F7.2** Conhecimentos liberados pela lore, como referências vivas.
  - *Depende de:* F6.3.
  - *Pronto quando:* o jogador vê a versão atual do documento, e a revogação faz o item sumir.

## F8. Guia e sistema de jogo

- [ ] **F8.1** Guia da aventura: modelo de seções, lista por data, duplicar e links com `/`.
  - *Depende de:* F6.4.
  - *Pronto quando:* o jogador não vê nenhum guia.
- [ ] **F8.2** Sistema de jogo: PDF de até 15 MB em pasta própria do Storage, e atalhos.
  - *Pronto quando:* só o mestre envia, e o jogador baixa o PDF.
- [ ] **F8.3** Aba Sistema de jogo e ajuda, com o manual do papel de quem usa.
  - *Depende de:* F8.2, F11.1.
  - *Pronto quando:* o jogador vê a aba com os dois conteúdos.

## F9. Chat

- [ ] **F9.1** Canal `mesa-chat` com Realtime, sem gravação no servidor.
  - *Pronto quando:* a mensagem chega a todos os usuários conectados, e a tabela de mensagens fica vazia.
- [ ] **F9.2** Histórico local em Dexie, por aparelho.
  - *Pronto quando:* o histórico sobrevive a um recarregamento, e não é enviado ao servidor.
- [ ] **F9.3** Contador de não lidas e aviso visual ou sonoro com o app aberto.
  - *Pronto quando:* a mensagem chega com a aba em segundo plano e o contador aumenta.
- [ ] **F9.4** ⚠ Chaves de push (VAPID) geradas e guardadas como variáveis de ambiente da Edge Function.
  - *Pronto quando:* as chaves estão no painel, sem vazar para o repositório.
- [ ] **F9.5** Edge Function de push: envia "Nova mensagem no chat" sem o conteúdo, e não notifica quem enviou.
  - *Depende de:* F9.4.
  - *Pronto quando:* a notificação chega com o app fechado, e o texto não aparece nela.
- [ ] **F9.6** Preferência de notificação por usuário.
  - *Pronto quando:* o usuário que desliga não recebe push.

## F10. Backup

- [ ] **F10.1** Exportação do JSON com o escopo de cada papel (spec seção 10).
  - *Pronto quando:* o JSON do jogador não contém dados de outros personagens nem de NPC não liberado.
- [ ] **F10.2** Exportação dos documentos e conhecimentos como `.md`, com as imagens em pasta ao lado.
  - *Depende de:* F3.7.
  - *Pronto quando:* o `.md` abre em um editor e as imagens aparecem.
- [ ] **F10.3** Montagem do ZIP com a pasta de imagens.
  - *Pronto quando:* o ZIP abre e as referências dos `.md` batem com os arquivos.

## F11. Offline e acabamento

- [ ] **F11.1** Manuais do jogador e do mestre no README, cobrindo as seções 11 da spec.
  - *Pronto quando:* o README tem os dois manuais e os itens de ênfase da seção 11.
- [ ] **F11.2** Cache offline do shell e dos dados já carregados.
  - *Pronto quando:* com o navegador sem rede, o app abre e mostra o último estado.
- [ ] **F11.3** Ajustes de toque (área de 48 × 48) e de layout em celular.
  - *Pronto quando:* a navegação funciona com o dedo em uma tela de 375 px, sem rolagem horizontal.

## F12. Fechamento

- [ ] **F12.1** ⚠ Rodar a suíte de permissão no Supabase real, com login Google, Storage e Realtime.
  - *Pronto quando:* todos os testes passam no projeto real.
- [ ] **F12.2** Fluxos completos no navegador: login, ficha, upload com formato inválido, texto com imagem na lore, liberação, versões e chat.
  - *Pronto quando:* todos passam no preview da Vercel.
- [ ] **F12.3** Revisão final dos manuais e da spec.
  - *Pronto quando:* a spec e o README batem com o que está rodando.
