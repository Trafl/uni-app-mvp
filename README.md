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
- **Histórico do chat:** Dexie (IndexedDB), só no aparelho, por 2 dias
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

## Testes

```bash
npm test                      # testes unitários (Vitest)
npm run test:e2e              # fluxos no navegador (Playwright, Chromium)
npm run test:e2e:navegadores  # fluxos principais no Edge, Firefox, WebKit e Android emulado
```

A matriz precisa dos navegadores do Playwright (`npx playwright install
firefox webkit`) e do Edge instalado. Os E2E usam o Supabase local. As
suítes de permissão do banco ficam em `supabase/tests/*.sql`.

## Chaves do Supabase

O app leva só a chave publicável (`sb_publishable_...`). As Edge Functions leem as
chaves novas, que o Supabase entrega em `SUPABASE_PUBLISHABLE_KEYS` e
`SUPABASE_SECRET_KEYS`; sem elas, valem as antigas (`anon` e `service_role`), que o
Supabase vai descontinuar no começo de 2027.

Os passos abaixo mexem em produção: só na publicação final, com o projeto local
completo e validado. Nesta ordem:

1. No painel, em **Settings > API Keys**, crie as chaves novas, se ainda não
   existirem. As antigas continuam valendo.
2. Confira na Vercel se `VITE_SUPABASE_PUBLISHABLE_KEY` começa com
   `sb_publishable_`. Se não, troque e publique o app de novo.
3. Publique de novo todas as funções.
4. Teste o login, o envio de uma imagem, o aviso do chat e o de sessão.
5. Dê alguns dias para os aparelhos pegarem o app novo e só então desative as
   antigas. Se algo parar, dá para reativar no mesmo lugar.

## Lembrete da sessão (servidor)

O `pg_cron` do banco roda `disparar_lembretes()` a cada 15 minutos. Havendo
lembrete na hora, ela chama a Edge Function `notify-lembrete` pelo `pg_net`. A
função é publicada sem conferir o login (`verify_jwt = false`, em
`supabase/config.jsonc`): quem a protege é uma chave que a migração sorteia e
guarda no Vault. Uma vez por banco, no SQL Editor, guarde o endereço do projeto
(em produção, só na publicação final):

```sql
select vault.create_secret('https://SEU-PROJETO.supabase.co', 'url_do_projeto');
```

Para ver se está funcionando:

```sql
-- As rodadas do agendador, e o erro, se faltar o endereço.
select start_time, status, return_message from cron.job_run_details order by start_time desc limit 10;
-- O que a função respondeu, nas últimas 6 horas.
select created, status_code, content, error_msg from net._http_response order by created desc limit 10;
```

---

# Manual do jogador

## Login

Entre com sua conta Google. O mestre cadastra o seu e-mail na aba
**Fichas > Contas**; sem cadastro, o acesso é negado. O botão **Sair** fica
no fim de **Mais > Sistema**.

## Navegação

A barra (no celular, embaixo; no computador, na lateral) tem **Ficha**,
**Itens**, **Conhecimentos** e **Chat**. O botão **Mais** abre
**Relações**, **Anotações**, **Personagens**, **Facções**, **Biblioteca** e
**Sistema**.

## Ficha

Na primeira entrada, sem personagem, você cria a sua ficha só com o
nome. No topo ficam o nome, o retrato, a ascensão, a classe, a raça e os frascos de
**Vida**, **Estamina** e **PM**, com botões para somar ou tirar valor. A
ascensão (Solar ou Lunar) é um estandarte pendurado na moldura. Ao rolar, o topo vira uma faixa
baixa, com o nome e os frascos. O líquido enche até a porcentagem. Quando você perde, uma faixa mais clara mostra
por um instante onde o nível estava. Com a Estamina abaixo de zero, o frasco
fica vazio, com o vidro vermelho. O movimento para com "reduzir movimento"
ligado no aparelho e no **Modo sóbrio**.
O botão pequeno ao lado do nome troca o ícone e o retrato.

A ficha tem sub-abas:

- **Resumo:** recursos (com a **Raça**, texto livre de até 40 letras), atributos, passivos (calculados), bônus
  manuais e energia. Na energia, cada nível acende uma órbita com um planeta
  girando, e a categoria completa a galáxia do fundo. A polaridade positiva
  gira no sentido horário; a negativa ou sem polaridade, no contrário. Com
  "reduzir movimento" ou no **Modo sóbrio**, tudo fica parado.
- **Habilidades:** maestrias, perícias e caminhos. Cada maestria e cada
  perícia é um cartão só para ler, com **Ver mais** no efeito longo.
  **Editar** abre os campos no lugar do cartão, com a alça de mudar a ordem.
  **Fechar** guarda o que você digitou, e o cartão avisa **Mudança não
  salva** até você salvar ou descartar; o texto some ao fechar o app ou sair
  da conta.
- **Itens:** itens e equipamentos da ficha, com a descrição de cada um à
  vista: é nela que costuma estar o poder especial. Os equipamentos ativos
  mostram também o ícone; sem imagem, aparece uma armadura apagada.
- **Anotações:** anotações, seções com entradas e **Citado em** (onde
  a ficha é mencionada).

**Escrever e ler textos:** todo campo de texto com markdown tem dois
botões, **Editar** e **Visualizar**. O campo abre em **Visualizar** quando
já tem texto e em **Editar** quando está vazio. Trocar de um para o outro
não salva: use o botão de salvar da tela.
- **Versões:** salve uma versão da ficha e restaure uma anterior. Ficam
  as 5 mais recentes.
- **Familiares:** quem está ligado ao seu personagem e anda com ele. Só
  aparece quando há alguém. Cada cartão mostra os corações da afinidade, a
  nota do vínculo e a Vida, a Estamina e o PM, que você ajusta ali.
  **Abrir ficha** mostra a ficha inteira, só para leitura. A afinidade é o
  mestre quem muda. O cartão mostra também o bônus de afinidade, que vale em
  combate juntos e que o app não soma sozinho, e o que você recebe do
  familiar, se o mestre ligou a divisão de status.

O app calcula tudo pelo Códice. A Vida e o PM sobem por nível; a Estamina, só
com CON e resets. A carga é de 0,75 kg por ponto de FOR. Velocidade
e reduções contam centenas fechadas: 99 pontos não dão nada, 100 dão o
primeiro degrau. O PM para no teto do nível
energético e da categoria, e o que passa vira **excedente**, com um bônus na
ação de energia.

**Registrar reset**, no painel Recursos, guarda na base o que a ficha ganhou por
nível, soma um reset e volta para o nível 1. Antes de confirmar, você vê os
números. Os pontos de atributo e a maestria do reset você coloca à mão.

Cada painel pode ser recolhido; **Expandir tudo** e **Recolher tudo**
valem para a sub-aba. Abra o cadeado (**Layout travado**) para arrastar
e redimensionar os painéis; o layout fica salvo para você.

Na sub-aba **Versões** da ficha, **Liberação da ficha** escolhe, por jogador, quais
partes ele vê: nome, nível de ameaça, atributos e cálculo, imagens,
seções, anotações, maestrias, perícias e itens. Revogar vale na hora.

Se o mestre **marcar o seu PC como morto**, a ficha vai para
**Personagens > Arquivados**, só para leitura. Ele decide na hora se os itens
voltam ao armazém ou ficam na ficha, bloqueados.

## Personagens (em Mais)

- **Jogadores:** fichas dos outros PCs vivos. Você vê só as partes que cada
  dono liberou para você. O seu PC fica na aba **Ficha** e não aparece
  aqui.
- O **nível de ameaça** aparece nos outros personagens, nunca no seu. É uma
  insígnia que compara o poder deles com o do seu PC ativo: Inofensivo,
  Fraco, Equilibrado, Desafio, Perigoso, Letal ou Deus. Toque nela, ou em
  **Entenda os níveis**, para ver quanto poder cada uma significa. Só os
  atributos contam.
- **NPCs:** fichas de NPC liberadas pelo mestre, com os blocos
  marcados como visíveis.
- **Arquivados:** os PCs mortos, com a caveira e a palavra **Morto**. Um PC
  que foi seu aparece com **Seu personagem** ao lado, para você reler a ficha.

## Facções (em Mais)

As facções que você já descobriu. Uma facção aparece quando algo dela já está
visível para você: um documento da lore liberado para a sua ficha, um NPC
liberado ou um PC. Abra a facção para ver juntos os **Assuntos** e os
**Personagens**, com busca e filtro, e toque em cada um para ler. A lista e as
contagens mostram só o que você já pode ver, e crescem conforme o mestre
libera mais.

## Relações (em Mais)

Adicione relações de afinidade (1 a 10, com nota curta) com PCs e NPCs
visíveis. Elas aparecem para o mestre em tempo real, e quedas de
afinidade geram aviso. Quando o dono do PC liberou a ficha para você,
**Ver ficha** abre as partes liberadas. Em **Relacionar com**, digite parte
do nome e escolha na lista. Na linha com a marca **familiar**, você muda só
a nota. Com mais de 8 relações, a lista ganha um campo
de busca.

## Itens

Crie itens na sua ficha, reivindique um item pelo código de 10
caracteres que o mestre passar e gerencie os seus: ativos e inativos,
busca e transferência para o personagem ativo de outro jogador.
Transferências geram aviso para o destinatário e para o
mestre, sem expor o nome do item.

**Apagar** tira o item da sua ficha e o manda de volta para o armazém do
mestre, depois de uma confirmação. Ela mostra o ID do item: com ele, você
pega o item de volta em **ID do item para reivindicar**, enquanto ele
estiver no armazém. Se o equipamento estiver ativo, os efeitos dele deixam
de valer.

**Efeitos de equipamento:** você (na aba Itens, com **Editar efeitos**)
e o mestre cadastram os bônus de cada equipamento ("+300 CON", "+10% de HP", "+2% Redução física"). Eles
aparecem em pílulas no item e entram sozinhos na ficha enquanto o
equipamento estiver ativo. A porcentagem é sobre a base, sem
nenhum equipamento. A **CON** de equipamento não aumenta a Vida nem a Estamina,
a não ser que o efeito tenha a marca **Conta para Vida e Estamina**. Efeitos de dano e o atributo do dano da arma são só
informação: o dano e as rolagens são feitos fora do app. O texto do
**Bônus** fica como está; o editor sugere efeitos lidos dele, para você
confirmar um a um.

**De onde veio cada valor:** na ficha, tudo o que soma ou tira aparece
numa pílula com o nome da origem: o equipamento, a maestria ou a nota do
bônus manual. O atributo que muda ganha uma linha **Total**. Nos passivos,
**Calculado** é o que a ficha dá sozinha, com os atributos base, e
**Bônus** é tudo o que vem de fora. O que sobe porque um atributo subiu
diz isso: "+500 pela CON de Anel do Vigor".

## Conhecimentos (lore)

Documentos do mundo que o mestre **liberou para a sua ficha**, sempre
com o conteúdo atual — não é cópia. O caminho (`Mundo > Reino > Doc`)
aparece em cada item. Revogar a liberação remove o documento na hora.
Na mesma tela ficam os seus **conhecimentos** (notas com texto e
imagens, só suas).

## Chat

Canal único da mesa, em tempo real, para todos os conectados. O
histórico fica **no aparelho** (IndexedDB), e cada mensagem some
**2 dias** depois de enviada. O servidor guarda cada uma por **12 horas**,
só para entregá-la a quem estava com o app fechado ou sem conexão: ao
abrir o app, ela aparece no Chat.

Cada jogador aparece com o **nome e o ícone do personagem**, e o mestre
como **Mestre**, em dourado; o e-mail não aparece nem é enviado. Sem
personagem vivo, vale o nome do último, com o selo de morto. Para
escrever, é preciso já ter criado um personagem.

Em outra aba do app, a mensagem nova toca um som, soma no contador do
botão **Chat** e mostra um aviso com o começo do texto; toque nele para
abrir o Chat. Com o app fechado, o celular mostra "Nova mensagem de" e o
nome do personagem, sem o texto da mensagem (veja **Notificações**).

## Biblioteca (em Mais)

As imagens que você pode ver: a pixel art compartilhada, as que você enviou e
as de conteúdo liberado para você. Há busca por nome ou etiqueta, tipo, ordem
(**Recentes** ou **Maiores**) e páginas de 20. Toque numa imagem para ver o
tamanho e as dimensões.

**Enviar imagem** guarda uma nova. A pixel art enviada fica disponível a todos.
Só o mestre apaga imagens. No alto, dois medidores mostram quanto espaço resta
no banco de imagens e no banco de dados.

## Sistema (em Mais)

PDFs do sistema de jogo e atalhos de referência cadastrados pelo
mestre. Você abre os PDFs e segue os links, mas não edita nada. Na
mesma tela ficam o backup, a aparência, a ajuda e o botão **Sair**.

**Versão nova do app:** o app se atualiza sozinho, sem reinstalar. Ele
procura versão nova ao abrir, ao voltar para a tela e de hora em hora, e
troca ao abrir ou quando sai da tela. Se houver texto não salvo, aparece
**Versão nova disponível**: salve e toque em **Atualizar**. Em **Sobre o
app** ficam a data e o código da versão deste aparelho e o botão
**Procurar versão nova**.

Quem tem o app de antes desta melhoria precisa, uma vez só, abrir o app,
esperar alguns segundos, fechá-lo na lista de apps recentes e abrir de
novo. Mudança no ícone ou no nome do app ainda pode pedir reinstalação.

## Notificações

Em **Sistema > Notificações**, ligue **Receber notificações neste
aparelho** para receber avisos no celular mesmo com o app fechado. A
permissão só é pedida nessa hora. Essa chave vale só para o aparelho em
uso; em **O que avisar**, as chaves valem para todos os seus aparelhos:

- **Sessão marcada:** quando o mestre marca uma sessão ou muda a data.
  Chega só o título, a data e a hora.
- **Lembrete da sessão:** antes da sessão, no tempo que o mestre escolher.
  Diz "Hoje às 20h", "Amanhã às 20h" ou o dia, com o título embaixo.
- **Novo familiar:** quando o mestre liga um familiar ao seu personagem. Diz os
  dois nomes, e o toque abre a sub-aba **Familiares**.
- **Chat:** mensagem nova no chat da mesa.

Tocar na notificação abre a aba do assunto. No iPhone, ela só chega com o
app na Tela de Início (iOS 16.4 ou mais novo); a seção mostra os passos.

Quando o mestre avisa uma sessão, o alto da aba **Ficha** mostra o cartão
**Próxima sessão**, com ou sem notificações ligadas.

## Aparência

Em **Sistema > Aparência**, escolha a era visual **Medieval** (joias em
losango nos cantos das molduras) ou **Cósmica** (joias em estrela) e ligue o
**modo sóbrio**, que troca as molduras por uma borda lisa, tira ilustrações e
brilhos e mantém cores e letras. A
escolha fica salva na sua conta e vale em qualquer aparelho.

Atrás de todas as telas fica um céu estrelado, com nebulosas. Na era
**Cósmica**, planetas aparecem no alto e no fim das abas. Uma aba com cena
pronta mostra a cena no lugar deles; sem a cena da sua era, vale a da outra.
Com "reduzir movimento" ligado no aparelho, as estrelas param de piscar. No
**modo sóbrio**, o fundo é liso.

Para criar uma cena, siga `design/fundos/playbook-fundos.md`: ele traz o pedido
para a IA de imagem e o comando que põe o desenho no app.

## Backup

Em **Sistema**, baixe um arquivo ZIP com tudo o que você pode ver:
dados em JSON, documentos e conhecimentos em Markdown e a pasta de
imagens.

## Limitações conhecidas

- **Chat offline:** quem fica mais de **12 horas** sem abrir o app perde
  as mensagens enviadas antes disso, mesmo que o aviso tenha chegado.
- **iPhone:** o app não é testado no iOS. As notificações pedem o app na
  Tela de Início.
- **Supabase free:** o projeto pausa após ~1 semana sem uso; reative no
  painel do Supabase (Project Settings → General → Restore project) e
  os dados continuam lá.

---

# Manual do mestre

Tudo do manual do jogador, mais:

## Navegação

A barra tem **Fichas**, **Lore**, **Chat** e **Guia**. O botão **Mais**
abre **Armazém**, **Facções**, **Biblioteca** e **Sistema**.

## Cadastrar jogadores

Aba **Fichas > Contas**: cadastre pelo e-mail Google. Embaixo ficam as
**Contas cadastradas**, com busca pelo e-mail.

## Fichas de PC e NPC

Em **Fichas**, as abas **PCs** e **NPCs** listam as fichas, com busca, a
contagem e páginas de 20; em **NPCs**, dá para ver só os liberados ou só os
não liberados. Ao abrir uma ficha e voltar, a busca, o filtro e a página
continuam como estavam. Crie e edite fichas. Na ficha, a **ascensão** (Solar
ou Lunar) aparece como selo no cabeçalho, e a **raça** (texto livre, até 40
letras) como pílula ao lado da classe. A raça segue a liberação dos atributos. Em NPCs, controle a
visibilidade de nome, nível de ameaça, atributos, cada seção, anotação,
imagem e item. O **nível de ameaça** é calculado por ficha contra a
**Referência de ameaça** (um PC que você escolhe) e pode ser liberado. Ele
aparece como uma insígnia, e o cartão da ficha ganha a cor do nível. Tocar na
insígnia, ou em **Entenda os níveis**, abre a legenda, com os números do PC de
referência:

| Nível | Poder da ficha em relação à referência |
|---|---|
| Inofensivo | menos da metade |
| Fraco | de 50% a 80% |
| Equilibrado | quase o mesmo (de 80% a 125%) |
| Desafio | de 1,25 a 2 vezes |
| Perigoso | de 2 a 3 vezes |
| Letal | de 3 a 5 vezes |
| Deus | 5 vezes ou mais |

Preencha o nível energético e a categoria no painel **Energia**: sem eles, o teto
de PM da ficha é 100.

**Cálculos**, no cabeçalho de qualquer ficha, abre a cola das contas: cada regra
do Códice numa frase e, em **Nesta ficha**, a conta com os números daquele
personagem. A gaveta fica aberta enquanto você edita, e a conta muda a cada vez
que você salva. No fim está a **Consulta de mesa**, com os dados, os custos de
Estamina, o custo real de PM, o dano mágico com o Fator do Nível e a recuperação
de PM. Só você vê o botão.

## Familiares

Familiar é quem está ligado a um personagem e anda com ele: um NPC ou outro
PC. Em **Fichas > Familiares**:

- **Novo familiar** cria um NPC já ligado; **Ligar personagem** liga quem já
  existe. Nos dois, escreva a nota do vínculo e escolha a afinidade.
- **Passar vínculo** liga a outro personagem; **Desfazer vínculo** devolve o
  NPC à lista de **NPCs**, que mostra só quem não tem vínculo. A relação
  entre os dois continua.
- A busca acha pelo nome do familiar e pelo nome de quem ele está ligado.

Um familiar pode ter os próprios familiares; só não dá para fechar um
círculo. O jogador lê a ficha inteira do familiar do PC dele, mesmo com o
NPC não liberado, e mexe só na Vida, na Estamina e no PM. Na ficha do
personagem, a sub-aba **Familiares** mostra todos, e só você tem **Mudar
afinidade**. Um PC ligado continua com o jogador dele. Quando você liga um
familiar a um PC, ou passa o vínculo para ele, o jogador desse PC recebe um
aviso no celular, se tiver ligado.

**Cores de energia:** cada familiar tem as dele. No painel **Energia** da
ficha dele, escolha o núcleo, os braços e o brilho e use **Salvar energia**.
O jogador vê as cores na leitura da ficha. Desfeito o vínculo de um NPC, a
galáxia dele volta ao padrão, e as cores ficam guardadas para quando ele for
ligado de novo.

**Divisão de status**, no alto da ficha do familiar, só para você: ligue a
chave, escolha a porcentagem (1 a 100), se o familiar recebe, dá ou os dois, e
**O que divide**. A porcentagem começa em 0, e nada passa até você escolher. Vêm
marcados os oito atributos; Vida, Estamina e PM você marca se quiser. Quem
recebe ganha a porcentagem do valor base de quem dá, e quem cede não perde nada.
A CON recebida não aumenta Vida nem Estamina, e o recebido não é repassado. Cada
valor aparece na ficha com o nome de quem deu. Passar ou desfazer o vínculo
desliga a divisão.

**Bônus de afinidade:** a cada 2 de afinidade, +1,5% de dano em habilidade
conjunta e +2% nos multiplicadores de dano e de defesa, em combate juntos. O app
mostra no vínculo e em **Cálculos**, e não soma. Os bônus de familiares
diferentes não somam: vale o de um só.

## Importar ficha por JSON

Em **Fichas > PCs** ou **NPCs**, o botão **Importar JSON** cria uma ficha
nova a partir de um JSON. Nunca substitui uma ficha existente. PC sempre
vai atrelado ao e-mail de um jogador; quando ele entra, já cai nessa ficha.

O jogador sem PC ativo também importa: na aba **Ficha**, **Importar ficha
pronta (JSON)**. Ele importa só o próprio PC (o dono é ele), nunca NPC nem
notas do mestre.

1. Baixe o **playbook de importação** pelo link da gaveta e envie para uma
   IA junto com a ficha do personagem, em qualquer formato.
2. Responda às perguntas da IA. Ela não preenche o que não tiver certeza.
3. Cole o JSON que ela mandar no chat (ou abra o arquivo `.json`), toque
   em **Conferir** e revise o resumo. Em PC, confira o e-mail do jogador
   dono: ele precisa estar cadastrado em Contas e não ter PC ativo.
4. Toque em **Importar ficha**.

Se o JSON tiver problemas, o app lista todos e não grava nada. Imagens,
relações, conhecimentos e liberações não entram: ajuste na ficha depois.
Equipamentos podem vir com o atributo do dano e os efeitos
(`atributo_dano` e `efeitos`, ver o playbook). As bases de HP, Estamina e PM que
faltarem entram com o valor de ficha nova da classe.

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

## Facções

Em **Mais > Facções**, **Nova facção** cria uma com nome, cor (livre ou uma das
oito prontas) e, se quiser, descrição e ícone. Abra a facção e use **Adicionar
documento ou personagem** para ligar documentos da lore, NPCs e PCs; pastas não
entram. Dá para ligar também no próprio documento, na Lore, e no **Resumo** da
ficha, no bloco **Facções**.

- **Quem vê:** a facção aparece sozinha para o jogador quando algo dela já está
  liberado para ele. Ligar não libera nada. Na lista, "Nenhum jogador vê ainda"
  avisa que ela continua escondida. O nome dos PCs é visível a todos: ligar um
  PC sem segredo mostra a facção a todos os jogadores.
- **Ligação secreta:** o documento ou o personagem continua visível onde já
  era, mas nenhum jogador vê que ele é da facção, nem o dono do PC.
- **Descrição, cor e ícone** são lidos por quem vê a facção. O que é segredo
  fica num documento da lore.
- **Apagar** remove só a facção e as ligações; os documentos e os personagens
  continuam.

## Escrever textos (Editar e Visualizar)

Lore, guia, anotações, entradas, conhecimentos, efeitos de maestria e
perícia e a descrição de um item novo usam o mesmo campo, com **Editar** e
**Visualizar**. Ele abre em **Visualizar** quando já tem texto e em
**Editar** quando está vazio. Trocar de um para o outro não salva.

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

## Biblioteca

Em **Mais > Biblioteca**, você vê quanto espaço ainda resta. Os jogadores
também têm a aba, com os mesmos medidores, mas só com as imagens que cada um
pode ver, sem o uso e sem **Apagar**:

- **Banco de imagens:** imagens, miniaturas e PDFs do sistema, até 1 GB.
- **Banco de dados:** fichas, itens, lore, guias e versões, até 500 MB.

A barra fica dourada a partir de 80% e vermelha a partir de 95%, com um aviso
do que fazer. Embaixo ficam todas as imagens da campanha, com busca por nome ou
etiqueta, tipo, uso (**Em uso** ou **Sem uso**), ordem (**Recentes**,
**Maiores** ou **Mais usadas**) e páginas de 20.

Toque numa imagem para ver o tamanho, as dimensões, quem enviou e onde ela é
usada. **Apagar** pede confirmação e não tem volta: os lugares que usavam a
imagem continuam lá, sem ela. **Enviar imagem** guarda uma nova.

## Notas do mestre

Bloco de notas só seu, com markdown e imagens, vinculado à ficha.

### Marcar como morto, desarquivar e apagar um PC

Em **PCs**, **Ativas** mostra os vivos e **Arquivadas**, os mortos. A busca é
uma só e continua ao trocar de lado.

- **Marcar como morto** (dentro da ficha): a ficha vai para **Arquivadas**, com
  a caveira, e fica só para leitura do jogador. Se o PC tiver itens, o app
  pergunta na hora se eles voltam ao armazém ou ficam na ficha.
- **Desarquivar:** a ficha volta para as ativas, e o jogador volta a editar.
  Não dá se ele já tiver outro PC ativo: marque o outro como morto antes. Os
  itens que voltaram ao armazém não retornam sozinhos.
- **Apagar:** só para fichas arquivadas, e não tem volta. Os itens da ficha
  voltam ao armazém, e o app pede para você digitar o nome do PC.

Se sobrou da versão antiga alguma pendência de itens de PC arquivado, ela
continua na tela inicial, para você retirar ou deixar.

## Guia da aventura

Aba **Guia** — um guia por sessão, só você vê. A data e a hora são
opcionais; os guias sem data ficam no grupo **Sem data**. Seções
prontas: sinopse, objetivos, cenas, NPCs, lore, itens e checklist
(checkbox, edição inline). Duplicar cria "(cópia)" editável com os
links `/` ressincronizados.

**Avisar os jogadores desta sessão** manda uma notificação com o título do
guia, a data e a hora, e põe a sessão no cartão **Próxima sessão** da Ficha
deles. O conteúdo do guia não vai. A chave nasce desligada, só liga com a
data e a hora salvas e a sessão no futuro, e mostra o texto exato antes de
enviar. Se a data ou a hora mudar depois, o cartão muda sozinho, e a
notificação nova só sai em **Avisar a mudança**. Desligar tira a sessão do
cartão. Em **Sistema > Notificações**, você só tem a chave do Chat: os
avisos de sessão vão para os jogadores.

**Lembrete (horas antes da sessão)**, no mesmo cartão, é o tempo do lembrete
automático de cada sessão: horas inteiras, de 1 a 72, começando em 6. Vale ao
sair do campo, sem o botão Salvar, e a frase embaixo diz quando ele sai. O
lembrete vai uma vez só, com até 15 minutos de atraso, e só com o aviso
ligado. Mudar a data, a hora ou o tempo refaz o lembrete, sem mandar nada na
hora. Se a sessão começar em menos tempo do que o escolhido, não há lembrete.

## Itens e armazém

O armazém guarda itens sem dono. Entregue itens do armazém para fichas,
retire itens das fichas, também das arquivadas, e transfira
entre fichas. Para escolher o destino, digite parte do nome do PC ou NPC. Transferências avisam os envolvidos sem nomear o item.

O item que um jogador apaga volta para o armazém. Para apagar um item para
sempre, abra o menu **⋯** dele no armazém e escolha **Apagar de vez**: o app
pede confirmação, e não tem volta. Só o mestre apaga de vez. Um item que
está numa ficha precisa antes de **Retirar**.

Em cada equipamento (no armazém ou na aba Itens da ficha), **Editar
efeitos** abre o editor: atributo do dano, alvo (atributo, passivo ou
dano), tipo (**Fixo** ou **% da base**) e valor. Se o item tiver texto
no **Bônus**, o editor mostra o que conseguiu ler dele ("+300 CON, +10%
de HP") com um botão **Adicionar** para cada efeito; confirme um a um.
O que não foi lido ("+25%" sem alvo) fica listado para você cadastrar à mão.
"Defesa" vira dois efeitos: redução física e redução mágica. O texto do bônus nunca é apagado. Os efeitos vão junto
no backup e na importação por JSON e seguem a permissão do item
(liberação de NPC e de PC incluída).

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
