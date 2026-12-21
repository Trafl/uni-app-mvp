# Próximas atualizações do UniPolaris

Pedidos do dono em 21/12/2026. Este documento só **anota e planeja**: nada do app mudou. Cada item diz o que é, onde está no código hoje, o esforço estimado e as dúvidas que precisam do dono antes de virar tarefa em `plano/tarefas.md`.

A pesquisa de interface que apoia os itens visuais está em [`design/pesquisa-ui-ux.md`](../design/pesquisa-ui-ux.md).

**Esforço:** P = pequeno (até meio dia), M = médio (1 a 2 dias), G = grande (3 dias ou mais, ou mexe no banco e em várias telas).

**Numeração sugerida:** os pedidos visuais continuam a F16 (Perfumaria da interface, última F16.2); os que mexem em dados abrem uma **F17. Conteúdo da ficha**. Os IDs abaixo são só sugestão.

## Resumo

| # | Item | ID sugerido | Esforço | Mexe no banco? | Bloqueado por decisão do dono? |
|---|---|---|---|---|---|
| 1 | Ícone do app no celular | F16.3 | P (+ arte) | Não | Sim: arte do ícone |
| 2 | Arquivar PC e apagar arquivado | F17.1 | M | Sim | Sim: arquivar ≠ morte? |
| 3 | Visual "artificial" (direção cósmica) | F16.4 | M a G | Não | Sim: direção visual |
| 4 | Energia: galáxia e órbitas animadas | F16.5 | P a M | Não | Sim: quanto movimento |
| 5 | Vida, Estamina e PM como líquido | F16.6 | M | Não | Sim: anel ou barra |
| 6 | Fundos por aba e céu estrelado | F16.7 | M (+ arte) | Não | Sim: imagens |
| 7 | Enquadramento: dado "D4" e retrato | F16.8 | P | Não | Não (só o recorte opcional) |
| 8 | Markdown num campo só | F16.9 | M a G | Não | Sim: modelo de edição |
| 9 | Tema medieval sem castelo e lua | F16.10 | P | Não | Sim: confirmar a "lua" |
| 10 | PC não vê a própria ameaça | F17.2 | P | Opcional | Não |
| 11 | Aba Pets | F17.3 | G | Sim | Sim: o que é um pet |
| 12 | Campo Raça | F17.4 | P a M | Sim | Sim: onde e se é lista |
| 13 | Apagar itens e equipamentos | F17.5 | M | Não (RLS já deixa) | Sim: quem pode apagar |

**Ordem sugerida:** primeiro os rápidos e sem dúvida (7, 10, 1 assim que houver arte), depois 13 (cria o diálogo de confirmação que o 2 também usa), 2, 12, 9, e então o pacote visual (3, 6, 5, 4, 8) seguindo a direção aprovada na pesquisa. Pets (11) por último, porque é o maior e precisa de definição.

---

## 1. Ícone do app no celular (PWA)

**O que é:** ao instalar o app no celular aparece um ícone provisório (um quadrado cinza) ou nenhum.

**Onde está hoje:**
- `vite.config.ts:7-31`: o `VitePWA` declara no manifesto `icon-192.png` (any), `icon-512.png` duas vezes (any **e** maskable) e `icon.svg`. `theme_color #1f2937` e `background_color #111827` são cinzas antigos, fora dos tokens.
- `index.html:6-10`: `theme-color` cinza, `link rel=icon` para `/icon.svg` e `apple-touch-icon` para `/icon-192.png`.
- `public/icon-192.png`, `public/icon-512.png`, `public/icon.svg`: os três são placeholders (quadrado `#9ca3af` sobre `#1f2937`).
- `public/push-sw.js:14-15`: as notificações usam `icon-192.png` como ícone e badge.

**O que falta:**
- Arte real do ícone, em pixel art, no estilo do playbook de imagens (`public/playbook-imagens.md`).
- PNG 192 e 512 (`purpose: any`).
- PNG **maskable separado** (512), com o desenho dentro da zona segura (círculo central de 80%) e fundo cheio; hoje o Android corta o 512 normal.
- `apple-touch-icon` 180 × 180, opaco (o iOS ignora o manifesto e não aceita transparência).
- Favicon 32 px e SVG.
- `theme_color` e `background_color` alinhados ao fundo do app (`--noite-950`, `#0C0A1D`).
- Opcional: badge monocromático de 96 px para o push.
- Depois de publicar, reinstalar o app: Android e iOS guardam o ícone antigo.

**Esforço:** P no código; a arte é o que leva tempo.

**Dúvidas para o dono:**
1. Qual desenho? Sugestões: a estrela polar (Polaris) sobre o céu violeta, o Sol e a Lua do app, ou as órbitas da Energia.
2. A arte vem de você (gerada pelo playbook) ou eu desenho em pixel art com script, como os ícones de `pixelArte.ts`? O gerador do Gemini (`design/pixel/gerador/gerar.mjs`) não serve enquanto a chave estiver no plano gratuito, que não gera imagens.
3. O nome curto que aparece embaixo do ícone continua "UniPolaris"?

---

## 2. Mestre arquivar um PC (e apagar a partir dos arquivados)

**O que é:** o mestre arquiva um PC; ele some da lista principal, vai para "Arquivados", e de lá pode ser apagado de vez.

**Onde está hoje:**
- `src/features/fichas/AbaFichasMestre.tsx`: já tem as listas "Fichas ativas" e "Fichas arquivadas" (`:198-211`), divididas por `dividirFichasPorAtivo` (`fichasMestre.ts:15-20`). A única ação é **"Marcar como morto"** (`:76-87`, `:105-111`), com `window.confirm`, que chama a RPC `marcar_morte_pc`.
- **Não existe apagar PC** na interface. Apagar existe só para NPC (`npcsMestre.ts:42-43`, `AbaNpcsMestre.tsx:63-68`).
- Banco: `personagens.ativo boolean` é o "arquivado" (`supabase/migrations/20261212100000_tipos_tabelas.sql:83`). `pc_ativo_unico` (`:89`) deixa só um PC ativo por jogador. `marcar_morte_pc` (`20261212100500_funcoes_operacao.sql:50-74`) põe `ativo=false` e abre a pendência dos itens. Só o mestre muda `ativo` (trigger `proteger_campos_pc`, `20261212100200_triggers.sql:97-106`).
- RLS: `personagens_apagar` é só do mestre (`20261212100300_rls.sql:72-84`, com o comentário da decisão 86: "o certo é arquivar").
- **Atenção:** `pc_arquivado()` (`20261217091000_ficha_arquivada.sql`) deixa a ficha arquivada **legível por todos os jogadores, inteira**. Ou seja, hoje "arquivado" significa "morto e público".

**O que mudar (proposta):**
- Separar "arquivado" de "morto": coluna `situacao` (`ativo`, `arquivado`, `morto`) ou `arquivado_em` + `morto_em`, com RPCs `arquivar_pc`, `desarquivar_pc` e `apagar_pc`.
- Botões "Arquivar", "Desarquivar" e (só na lista de arquivados) "Apagar" em `AbaFichasMestre`, com o diálogo de confirmação do item 13. "Apagar" pede digitar o nome do PC, porque não tem volta.
- Desarquivar respeita `pc_ativo_unico` (se o jogador já tem outro PC ativo, avisa).
- Antes de apagar: o que acontece com itens, imagens, relações, versões e mensagens do chat do PC. Os itens podem cair na pendência, como na morte.
- Testes SQL (`supabase/tests`) e E2E do ciclo arquivar → desarquivar → arquivar → apagar.

**Esforço:** M (migração + RPCs + interface + testes).

**Dúvidas para o dono:**
1. Arquivar é diferente de morrer? Um PC arquivado (ex.: jogador saiu da mesa) deve continuar **público** para os outros jogadores, como o morto, ou ficar escondido?
2. O jogador dono continua vendo o próprio PC arquivado?
3. Apagar é definitivo (some do banco) ou basta sumir das listas? Se definitivo: os itens do PC voltam para o armazém do mestre ou somem juntos?
4. Pode apagar um PC morto também, ou só os arquivados?

---

## 3. Visual "artificial" para um tema cósmico

**O que é:** partes da interface parecem artificiais e não combinam com o tema cósmico. A proposta de direção está na pesquisa (`design/pesquisa-ui-ux.md`, seção "Direção visual").

**Onde está hoje:**
- Tokens: `src/ui/tokens.css` (paleta Sol e Lua `:3-16`, escalas `:50-94`, faixas de ameaça `:80-91`, ornamentos por era `:100-113`, moldura, céu e nebulosa `:115-134`, modo sóbrio `:143-155`).
- `src/ui/eras.css`: gerado por `design/pixel/gera_eras.py` (não se edita à mão).
- Componentes de `src/ui`: Abas, Secao (moldura com joias em `::before`/`::after`, `Secao.css:36-70`), Gaveta, MenuAcoes, Estado/Toast, Shell, IconePixel.
- O céu de fundo (`src/ui/Shell.css:4-12`) são 5 pontinhos em `radial-gradient` repetidos a cada 300 × 220 px: o olho percebe o padrão repetido, o que dá a sensação de "artificial".
- Cores fixas fora dos tokens: `Estado.css` (61), `Abas.css` (30), `CabecalhoFicha.css` (27), `Secao.css` (26), `Gaveta.css` (23), `GradePainel.css` (20). Isso deixa tons parecidos mas diferentes entre telas.
- `src/app.css` (2044 linhas) é legado; pela regra da F13, não recebe estilo novo.

**O que mudar (proposta):**
- Primeiro, um levantamento com prints a 390 px apontando **o que** parece artificial (o dono marca nos prints). Sem isso, o risco é refazer o que já agrada.
- Trocar o céu repetido por um céu em camadas (item 6).
- Migrar as cores fixas para tokens, por componente.
- Aplicar a direção visual aprovada (molduras finas, brilho em vez de sombra preta, tipografia, hierarquia), em passos pequenos, um componente de `src/ui` por vez.

**Esforço:** M a G, conforme o alcance.

**Dúvidas para o dono:**
1. Quais telas ou peças incomodam mais? Pode marcar num print.
2. Aprova a direção visual proposta na pesquisa?
3. O modo sóbrio continua como está (sem ornamentos e sem animação)?

---

## 4. Aba Energia: galáxia e órbitas animadas

**O que é:** a galáxia e as órbitas que mudam com o nível devem ficar se mexendo.

**Onde está hoje:**
- `src/features/fichas/OrbitasEnergia.tsx`: SVG puro (viewBox 170), 5 órbitas (`RAIOS` em `:14-17`). O nível acende órbitas e põe planetas em **ângulos fixos**.
- A galáxia por trás (F16.1, já feita) cresce com a categoria (`galaxia.ts`, formas em `galaxiaArte.ts`, geradas por `design/energia/gera_galaxia.py`) e muda de cor e sentido com a polaridade.
- Animação atual (`Energia.css:136-153`): **só a galáxia gira**, uma volta a cada 240 s (quase imperceptível), e as faíscas do estágio S piscam. Só com `prefers-reduced-motion: no-preference`; o modo sóbrio esconde a galáxia.
- **As órbitas e os planetas não se mexem.** O plano da F16.1 decidiu isso de propósito ("as órbitas e os planetas nunca giram"). O rascunho e o plano antigo estão em `design/energia/` na pasta principal, ainda não commitados.
- Aparece em `PainelEnergia.tsx` e `BlocoEnergia.tsx`.

**O que mudar (proposta):**
- Planetas orbitando: cada planeta num grupo `<g>` com `transform: rotate()` em CSS, período diferente por órbita (as de dentro mais rápidas, como Kepler: ex. 20 s, 32 s, 48 s, 70 s, 100 s), ponto de partida fixo para o desenho parado ser igual ao de hoje.
- Galáxia mais viva: giro de 240 s para algo entre 60 e 90 s, e um "respirar" suave do brilho do núcleo (opacidade).
- Órbitas acesas com um traço que corre (`stroke-dashoffset` animado) bem discreto.
- Ao subir o nível, o planeta novo entra com uma pequena animação.
- Tudo em CSS (`transform` e `opacity`, que o navegador anima na GPU), sem lib nova. Parado com "reduzir movimento" e no modo sóbrio; pausado quando a aba não está visível.

**Esforço:** P a M.

**Dúvidas para o dono:**
1. Os planetas podem girar? (Muda a decisão da F16.1.)
2. Velocidade: calma (giro lento, quase decorativo) ou visível (dá para acompanhar o planeta)?
3. O efeito de "subir de nível" vale a pena?

---

## 5. Vida, Estamina e PM com animação de líquido

**O que é:** as medidas de Vida, Estamina e PM devem se mexer como líquido.

**Onde está hoje:**
- **São anéis, não barras:** `src/features/fichas/AnelRecurso.tsx` desenha um círculo SVG com `stroke-dasharray` (raio 36) e `role="progressbar"`. Usado em `CabecalhoFicha.tsx:163-175`.
- CSS em `CabecalhoFicha.css:164-240`: Vida usa `--vida`; Estamina usa `--sol-500`; **PM usa `#74A8FF`/`#9EC3FF` fixos** (fora dos tokens); trilho `#2A2552`. Versão celular `:368-385`, compacto `:411-450`, reduzir movimento `:537-543`.
- Os valores se editam em `BlocoRecursos.tsx` (painel Recursos).

**O que mudar (proposta):** duas opções, a decidir.
- **(A) Manter os anéis e enchê-los de líquido:** cada anel vira um "frasco" redondo: um círculo recortado (`clipPath`) com uma onda SVG que sobe até a porcentagem e ondula devagar. Lembra os orbes de Vida e Mana de jogos de ação, combina com o cabeçalho atual.
- **(B) Trocar por barras horizontais** com a onda no topo do líquido e uma "barra fantasma" que desce atrasada quando a pessoa perde Vida (mostra quanto perdeu).
- Nas duas: a onda é um `path` SVG que se move só com `transform` (barato), a altura muda com transição suave, bolhas opcionais, cor por token (criar `--pm` para tirar o azul fixo). Com "reduzir movimento": sem onda, só a altura muda sem transição. Manter `role="progressbar"` e os `aria-*` (os testes E2E usam o nome acessível).

**Esforço:** M.

**Dúvidas para o dono:**
1. Anel cheio de líquido (A) ou barra (B)?
2. Quer a "barra fantasma" do dano?
3. Cores: Vida vermelha, Estamina dourada, PM azul continuam?

---

## 6. Imagens de fundo por aba e céu estrelado

**O que é:** cada aba com um fundo próprio (ex.: Armazém numa sala cheia de armaduras e baús) e um céu estrelado que passe a ideia da imensidão do universo.

**Onde está hoje:**
- **Um fundo só para tudo:** o céu do `.shell` (`src/ui/Shell.css:4-12`, os 5 pontinhos repetidos) mais o brilho do `body` (`src/app.css:13-20`). `FichaCompleta` é transparente (`FichaCompleta.css:7`). O cabeçalho da ficha tem céu próprio e a ilustração da era (`CabecalhoFicha.css:15-18`).
- Destinos (abas principais) em `src/ui/destinos.ts`, rótulos em `Shell.tsx:19-32`:
  - Jogador: ficha, itens, conhecimentos, chat, relações, anotações, personagens, sistema.
  - Mestre: fichas, lore, chat, guia, armazém, sistema.
- Sub-abas da ficha: `SUB_ABAS` em `src/features/fichas/widgets/registro.ts:191-197` (resumo, habilidades, itens, anotações, versões).

**O que mudar (proposta):**
- `data-destino` no `.shell` (o `Shell` já recebe `destinoAtual`, `Shell.tsx:137,166,211,221`) e `data-subaba` na ficha, com tokens `--fundo-aba-<destino>`.
- Fundo da aba **atrás** do conteúdo, com véu escuro por cima (scrim) para o texto manter contraste de 4,5:1, e trocado com um fade curto.
- Céu estrelado em camadas: 2 ou 3 camadas de estrelas de tamanhos diferentes (perto, meio, longe) em imagens pequenas que se repetem sem padrão visível, uma nebulosa grande e um parallax leve ao rolar (só com movimento permitido). Opção mais rica: um `<canvas>` com estrelas que cintilam, pausado quando a aba está oculta. Detalhes e custos na pesquisa.
- Imagens em WebP/AVIF, carregadas sob demanda por aba (fora do carregamento inicial, para não piorar o LCP, que já está perto do limite de 2,5 s no `desempenho.spec`), e cacheadas pelo service worker.
- No modo sóbrio: fundo liso.

**Sugestão de fundo por aba** (a confirmar):

| Aba | Fundo |
|---|---|
| Ficha | Céu estrelado com nebulosa (o padrão) |
| Itens (jogador) e Armazém (mestre) | Sala de armas: armaduras, baús, prateleiras |
| Conhecimentos | Biblioteca ou observatório |
| Chat | Taverna ou fogueira sob as estrelas |
| Relações | Constelação ligando pontos |
| Anotações | Escrivaninha com mapas e velas |
| Lore e Guia (mestre) | Mapa estelar antigo |
| Sistema | Céu liso, sem distração |

**Esforço:** M no código; a arte é a parte longa.

**Dúvidas para o dono:**
1. Os fundos seguem a era (medieval × cósmica) ou são os mesmos nas duas?
2. Pixel art (combina com os ícones) ou pintura/foto (ex.: imagens do Webb para o céu)?
3. A lista de fundos por aba acima está boa?
4. Fundo também nas sub-abas da ficha, ou só nas abas principais?

---

## 7. Enquadramento: dado "D4" cortado e retrato torto

**O que é:** no card do atributo, o "D4" aparece com o 4 meio cortado; o retrato no círculo do cabeçalho da ficha fica torto.

**Dado cortado — onde está:**
- É um `<select>` em `src/features/fichas/EditorAtributos.tsx:139-153` (lista `DADOS` em `importacaoFicha.ts:16`).
- O card tem duas colunas; o Dado divide a linha com Sacrifício (`Atributos.css:51-56` e `:73-80`). A grade usa `minmax(132px, …)` (`:46-50`), então cada coluna fica com uns 50 px.
- O select herda `padding: 8px 12px` de `src/ui/base.css:4-10`, mais a seta nativa: sobram poucos pixels para o texto. `app.css:2039-2044` só põe `width:100%`.
- **Correção:** padding horizontal menor só no select do card e `appearance: none` com uma seta própria pequena (ou pôr o Dado numa linha inteira). Conferir a 390 px e no tablet.

**Retrato torto — onde está (bug confirmado):**
- `ImagemFichaOuPadrao.tsx:35-37` põe a classe `imagem-ficha imagem-ficha--retrato` **no próprio `<img>`**.
- A regra `object-fit: cover` está em `.imagem-ficha img` (`app.css:989-993`), ou seja, num `img` **dentro** de `.imagem-ficha`. No retrato ela não vale, e o `img` fica com `object-fit: fill`: a foto **estica e deforma**.
- `CabecalhoFicha.css:34-46` força `aspect-ratio: 1` e `width: 100%`, o que deforma qualquer foto que não seja quadrada.
- `.imagem-ficha` é `display: inline-grid` (`app.css:970`): dentro do `.cabecalho-ficha__retrato` (padding 4 px, borda e fundo radial) sobra a folga da linha de base, e o retrato sai do centro.
- **Correção:** `object-fit: cover`, `object-position: center 25%` (o rosto costuma ficar no terço de cima) e `display: block` aplicados no seletor certo (`img.imagem-ficha`). Opcional (M): escolher o recorte ao enviar a imagem, salvando um ponto focal.

**Esforço:** P (cada um). O recorte no envio é M.

**Dúvidas para o dono:**
1. Quer escolher o recorte do retrato ao enviar a imagem, ou basta centralizar no rosto automaticamente?

---

## 8. Campos de markdown num campo só

**O que é:** vários campos ainda têm escrita e visualização separadas. Juntar num campo só.

**Levantamento (nenhum campo é unificado hoje):**

| Padrão | Onde |
|---|---|
| (A) Caixa de texto com quadro "Prévia" sempre embaixo | `texto/EditorTextoImagem.tsx:329` e `:413-419`, usado em Anotações (`EditorTextos.tsx:96`), entradas das seções (`EditorSecoes.tsx:454`) e Conhecimentos (`AbaConhecimentosFicha.tsx:379`); textos antigos de maestrias e perícias (`EditorTextos.tsx:109-121`); efeito de maestria (`EditorMaestrias.tsx:192-202`); efeito de perícia (`EditorPericias.tsx:136-146`); notas do mestre (`EditorNotasMestre.tsx:56-71`) |
| (B) Botões Editar / Visualizar, um modo por vez | Lore (`AbaLoreMestre.tsx:1046-1075`), Guia (`AbaGuiaMestre.tsx:488-515`) |
| (C) Leitura numa tela e edição em outra | Conhecimentos: `MarkdownTexto` (`:248`, `:283`) e botão Editar que abre o (A) |
| (D) Markdown sem prévia | Descrição de item (`itens/FormularioItem.tsx:112`, lida em `AbaItensFicha.tsx:107`); item não se edita depois de criado |

Só leitura (não mudam): `MarkdownTexto` em BotaoAjuda, Sistema, FichaNpcLeitura, FichaPcLiberada, BlocosNpcLeitura, TextoAntigo.

**O que mudar (proposta):** um componente único em `src/ui`, `CampoMarkdown`, aplicado nos 9 pontos. Três modelos possíveis:
- **Ver e tocar para editar:** o texto aparece formatado; tocar (ou o lápis) vira caixa de texto no mesmo lugar; sair do campo volta a mostrar formatado. Leve, sem lib nova, bom no celular.
- **Editor visual (WYSIWYG):** escreve já formatado, como num editor de documentos. Precisa de lib (TipTap, Milkdown), dezenas de KB a mais e cuidado com imagens e links internos (`ComandoLink`).
- **Abas Escrever / Ver** no mesmo quadro (como o GitHub): simples, mas continua separado.

A recomendação é o primeiro: resolve o pedido sem lib nova e mantém o markdown que já está salvo.

**Esforço:** M (componente + 9 trocas + testes); G se for editor visual.

**Dúvidas para o dono:**
1. Qual dos três modelos?
2. A barra de ferramentas (negrito, lista, imagem, link) deve aparecer?
3. A descrição de item entra junto, e o item passa a poder ser editado depois de criado?

---

## 9. Tema medieval: tirar o castelo e a lua da ficha

**O que é:** no tema medieval, um castelo estranho e uma lua aparecem na ficha.

**Onde está hoje:**
- **Castelo:** pixel art em SVG dentro do CSS (data URI), gerado por `design/pixel/gera_eras.py:188-207` (`forma_castelo`) e `:249-256`, que escreve `--ilustracao-era` em `src/ui/eras.css`. Usado **só** como `background-image` do `.cabecalho-ficha` (`CabecalhoFicha.css:15-18`; celular `:347-348`; `:459`). Na era cósmica vira um planeta com anel. Some no modo sóbrio (`tokens.css:148`). A era vem de `data-era` (`index.html:2`, `aparencia/aparencia.ts`, padrão medieval).
- **Lua:** não existe uma forma de lua no código. O candidato mais provável é o **disco roxo atrás do retrato** (`.cabecalho-ficha__retrato`, `radial-gradient(circle at 50% 35%, #5B44C9, #1E1645)` com anel `--lua-300`, `CabecalhoFicha.css:24-32`), que parece uma lua cheia. Outros candidatos: o brilho `--lua-800` do `body` (`app.css:18`) ou as joias da moldura (`Secao.css:46-70`).

**O que mudar:** zerar `--ilustracao-era` na era medieval pelo gerador (`gera_eras.py`, nunca à mão no `eras.css`) e trocar o disco do retrato por uma moldura simples; ou trocar o castelo por outra ilustração.

**Esforço:** P.

**Dúvidas para o dono:**
1. A "lua" é o disco roxo atrás do retrato? Um print marcando ajuda.
2. Tira e deixa vazio, ou troca por outra coisa (ex.: estandarte, brasão da facção)?
3. O planeta com anel da era cósmica fica?

---

## 10. O PC não vê o próprio nível de ameaça

**O que é:** o jogador não deve ver o nível de ameaça do próprio PC (comparado com ele mesmo é sempre "Equilibrado").

**Onde está hoje:**
- `ResumoAmeaca.tsx` aparece em `FichaCompleta.tsx:247-251` **sem filtro de papel** (brasão e "Poder total").
- `CorAmeacaChip` (`CorAmeaca.tsx:66-90`) nas listas: `AbaFichasMestre:142`, `AbaNpcsMestre:168`, `AbaPersonagensJogador:92`, `AbaRelacoesFicha:128`, `FichaNpcLeitura:76`, `FichaPcLiberada:92`.
- A RPC `cor_ameaca` (`20261212100500_funcoes_operacao.sql:211-260`) usa o PC ativo do jogador como referência; para o próprio PC compara com ele mesmo.
- A lista de PCs do jogador (`npcsJogador.ts:85-88`) também mostra o chip no próprio PC.

**O que mudar:** em `FichaCompleta`, mostrar `ResumoAmeaca` só quando o papel é mestre ou a ficha não é o PC do jogador; em `AbaPersonagensJogador`, pular o chip do PC ativo. Opcional: `cor_ameaca` devolve nulo quando alvo e referência são o mesmo PC e quem pede não é mestre. Teste E2E com o jogador.

**Esforço:** P.

**Dúvidas para o dono:**
1. O "Poder total" do próprio PC também some, ou só a cor/nível de ameaça?

---

## 11. Nova aba Pets

**O que é:** uma aba nova na ficha para pets, cada um com informações próprias (atributos, habilidades etc.).

**Onde está hoje:**
- Sub-abas registradas em `src/features/fichas/widgets/registro.ts` (tipo `subAba`, `:11` e `:61`; `REGISTRO_PAINEIS` `:84-188`; `SUB_ABAS` `:191-197`, cada uma com ícone de `src/ui/pixelArte.ts`, gerado por `design/pixel/gera_icones_v2.py`). Usado por `SubAbasFicha.tsx:26`, `layoutFicha.ts:21,125`, `layout/useLayoutFicha.ts:28`.
- **O banco limita as abas:** `preferencias_layout.aba check (aba in ('resumo','habilidades','itens','anotacoes','versoes'))` (`20261223000000_preferencias_layout.sql:12`). Precisa de migração para aceitar `pets`.
- **Não existe nada de pets, companheiros ou invocações** no modelo de dados, na spec ou no plano. `tipo_personagem` é só `('PC','NPC')` (`tipos_tabelas.sql:32`).

**Opções:**
- **(a) Tabela `pets` própria** (`personagem_id`, nome, espécie, imagem, descrição em markdown, atributos simples em JSON, habilidades em texto), com RLS no molde de `itens` e `pode_editar_ficha`. Mais simples e independente.
- **(b) Pet como um `personagens`** com `dono_personagem_id`: reaproveita a ficha inteira (atributos, perícias, maestrias, recursos), mas mexe nas regras `pc_tem_dono`, `pc_sem_liberacao`, no enum, no RLS, na ameaça e nas listas.
- Nas duas: backup (`backup/dados.ts`), versões, importação (playbook), ícone novo em pixel art, testes SQL e E2E. Precisa também atualizar a spec.

**Esforço:** G.

**Dúvidas para o dono:**
1. O que um pet tem? Os mesmos atributos do PC (com dado e sacrifício), Vida/Estamina/PM, perícias, maestrias, itens? Ou uma ficha resumida?
2. Quem cria e edita o pet: o jogador, o mestre, ou os dois?
3. Um PC pode ter vários pets? Pets podem ser NPCs soltos do mestre também?
4. O pet aparece no chat, nas relações e na ameaça?
5. Prefere (a) ficha resumida e rápida de fazer, ou (b) ficha completa?

---

## 12. Campo Raça

**O que é:** os personagens não têm um campo Raça.

**Onde está hoje:**
- Só existe como chave/valor livre em `campos_cabecalho` (`tipos_tabelas.sql:125-132`; a spec v1.39 cita "raça" na `:107`), usado em testes, fixtures e importação (`importacaoFicha.test.ts:39`).
- `EditorCabecalho.tsx` existe mas **não é usado em nenhuma tela** (órfão); os campos de cabeçalho só aparecem na liberação de NPC e nas leituras.
- Lugar natural: `CabecalhoFicha.tsx:152-160` (`.cabecalho-ficha__detalhes`), junto das pílulas Classe e Nível e do `SeloFaccao`.

**Caminhos:**
- **(a) Coluna `raca text` em `ficha_sistema`**, no molde da facção (`20261224000000_faccao_ficha.sql`): herda RLS e versões; ajustar `restaurar_versao`, a importação (`importacaoFicha.ts:306-312`, e o playbook `public/playbook-importacao-ficha.md`) e a edição em `BlocoRecursos.tsx:149`, como a facção. Migrar o valor de quem já tem "Raça" em `campos_cabecalho`.
- **(b) Usar `campos_cabecalho` com a chave "Raça"** e reativar o `EditorCabecalho`.

Recomendação: (a), porque é um campo de primeira classe, como Classe e Facção.

**Esforço:** P a M.

**Dúvidas para o dono:**
1. Texto livre ou lista fechada de raças do sistema (que o mestre cadastra no Guia)?
2. Vale para PC e NPC?
3. Aparece no cabeçalho como pílula, igual à Classe?
4. A raça dá algum efeito (bônus de atributo)? Se sim, vira um item maior.

---

## 13. Apagar itens e equipamentos, com confirmação

**O que é:** poder apagar itens e equipamentos, sempre com uma confirmação antes.

**Onde está hoje:**
- Telas: `itens/AbaArmazemMestre.tsx` e `itens/GradeItens.tsx` (armazém do mestre); `fichas/AbaItensFicha.tsx` (ações em `:156-180`: Desativar/Ativar e "Visível ao jogador"); `itens/AcoesItemFicha.tsx` (entregar e transferir); `fichas/EquipamentosAtivos.tsx`, `widgets/PainelItens.tsx`, `PainelEquipamentos.tsx`.
- **Não há apagar item** (`itens.ts` não tem função de exclusão). Só se apaga *efeito* de equipamento (`EfeitosEquipamento.tsx:101-104`, `efeitosItem.ts:72-76`), e **sem confirmação**.
- O banco já permite: `itens_apagar` para o mestre ou quem `pode_editar_ficha` (`20261212100300_rls.sql:151-152`); os efeitos caem em cascata (`20261227000000_efeitos_equipamento.sql:23`); o trigger de mídia já trata a exclusão (`20261217095000_item_imagem.sql:31`).
- **Não existe diálogo de confirmação em `src/ui`.** O app usa `window.confirm` em 14 lugares (ex.: `AbaNpcsMestre.tsx:63-64`, `EditorMaestrias.tsx:331`, `SeletorImagens.tsx:220`), que no celular aparece como a caixa cinza do sistema.

**O que mudar:**
- `DialogoConfirmacao` em `src/ui` (com `<dialog>` nativo: foco preso, Esc fecha, título, texto, botão perigoso em vermelho), no visual do app. Depois, trocar os 14 `window.confirm` aos poucos.
- `apagarItem()` em `itens.ts`; botão "Apagar" no menu de ações (`MenuAcoes`) do item no armazém e na ficha; confirmação com o nome do item.
- Confirmação também ao apagar efeito de equipamento.
- Testes unitários do diálogo e E2E de apagar (cancelar não apaga; confirmar apaga).

**Esforço:** M.

**Dúvidas para o dono:**
1. O jogador pode apagar itens da própria ficha, ou só o mestre? (O banco hoje deixa os dois.)
2. Um item equipado pode ser apagado direto, ou precisa desequipar antes?
3. Quer "desfazer" por alguns segundos (aviso com botão Desfazer) em vez de, ou além de, a confirmação?
4. Trocar todos os `window.confirm` pelo diálogo novo entra junto?

---

## Observações encontradas no caminho (fora destes pedidos)

- `EditorCabecalho.tsx` está órfão (item 12).
- A ficha arquivada é pública para todos os jogadores (item 2): confirmar se é intencional.
- O E2E `desempenho.spec` (LCP da ficha) já falha na rodada completa (2,1 s sozinho, limite 2,5 s). Fundos e animações (itens 4, 5, 6) não podem entrar no carregamento inicial.
- Há cerca de 190 cores fixas fora dos tokens nos CSS de `src/ui` e da ficha (item 3).
