# Próximas atualizações do UniPolaris

Pedidos do dono em 21/12/2026, **revisados no mesmo dia com as respostas dele**. Este documento só anota e planeja: nada do app mudou. Cada item diz o que foi decidido, onde está no código hoje, como fazer, quando está pronto, o esforço e o que ainda falta decidir.

- Pesquisa de interface e direção visual: [`design/pesquisa-ui-ux.md`](../design/pesquisa-ui-ux.md).
- Imagens que o dono mandou como referência: [`design/referencias/`](../design/referencias/).

**Esforço:** P = pequeno (até meio dia), M = médio (1 a 2 dias), G = grande (3 dias ou mais, ou mexe no banco e em várias telas).

**Numeração sugerida:** os pedidos visuais continuam a F16 (Perfumaria da interface, última F16.2); os que mexem em dados abrem uma **F17. Conteúdo da ficha**.

## Resumo

| # | Item | ID sugerido | Esforço | Mexe no banco? | Situação |
|---|---|---|---|---|---|
| 1 | Ícone do app (Sol e Lua juntos) | F16.3 | P a M | Não | Pronto para virar tarefa (o dono escolhe entre 3 rascunhos) |
| 2 | Aba de arquivados e apagar PC | F17.1 | M | Sim | Pronto para virar tarefa |
| 3 | Direção visual em pixel art | F16.4 | M a G | Não | Direção aprovada; começa por um rascunho da Ficha |
| 4a | Energia em movimento | F16.5 | P a M | Não | Pronto para virar tarefa |
| 4b | Galáxia personalizada por personagem | F16.11 | M a G | Sim | Falta decidir (cores e forma) |
| 5 | Vida, Estamina e PM como líquido, no anel | F16.6 | M | Não | Pronto para virar tarefa |
| 6 | Cenas de fundo por aba e céu estrelado | F16.7 | M (+ arte) | Não | Falta decidir quem produz a arte |
| 7 | Enquadramento: dado "D4" e retrato | F16.8 | P | Não | Pronto para virar tarefa |
| 8 | Markdown com Editar / Visualizar | F16.9 | M | Não | Pronto para virar tarefa |
| 9 | Tirar o castelo e o planeta do cabeçalho | F16.10 | P | Não | Pronto para virar tarefa |
| 10 | PC não vê a própria ameaça | F17.2 | P | Não | Pronto para virar tarefa |
| 11 | Aba Pets | F17.3 | G | Sim | Conteúdo decidido; faltam regras (quem cria, quantos) |
| 12 | Campo Raça (texto livre) | F17.4 | P a M | Sim | Pronto para virar tarefa (depois da F12.7) |
| 13 | Apagar itens e equipamentos | F17.5 | M | Sim | Pronto para virar tarefa |

## O que o dono decidiu (21/12/2026)

| # | Decisão |
|---|---|
| 1 | O ícone junta o Sol e a Lua do app: "aqui é UniPolaris". |
| 2 | Arquivado e morto são a mesma coisa. O problema é que o morto ainda aparece como vivo e confunde os jogadores: quer uma aba só de arquivados. Ao arquivar, o mestre responde na hora se tira os itens. Ao apagar um arquivado, os itens voltam ao armazém. |
| 3 | Direção visual aprovada ("acho que sim"), em pixel art, viva e com artes, como o exemplo enviado. |
| 4 | Os planetas podem girar. A galáxia é o núcleo de cada personagem, e os personagens têm cores de energia: cada um deve poder personalizar a sua. |
| 5 | Quer o líquido. Fica no anel por enquanto. |
| 6 | Fundos em pixel art, como o exemplo. |
| 8 | Padrão do Obsidian: um botão para editar e outro para visualizar. |
| 9 | A "lua" é o desenho que aparece ao lado dos anéis de Vida, Estamina e PM. |
| 11 | O pet tem atributos, energia, habilidades, Vida (HP) e PM. |
| 12 | Raça é texto livre. |
| 13 | O jogador pode ativar, inativar ou apagar o próprio item. Quando ele apaga, o item vai para o armazém. |

## Suposições adotadas (corrija se alguma estiver errada)

O dono não respondeu estes pontos; o plano segue com a opção mais simples.

- **9:** o desenho sai nas duas eras (o castelo da medieval e o planeta com anel da cósmica).
- **10:** some só o nível e a cor de ameaça do próprio PC; o número "Poder total" continua.
- **7:** o retrato é centralizado no rosto automaticamente, sem tela de recorte.
- **8:** o campo abre em Visualizar quando já tem texto e em Editar quando está vazio.
- **12:** Raça vale para PC e NPC, aparece como pílula ao lado da Classe e não dá bônus.
- **13:** o mestre apaga de vez no armazém; um equipamento ativo pode ser apagado direto, com aviso de que os efeitos deixam de valer.
- **5:** as cores continuam (Vida vermelha, Estamina dourada, PM azul).

## Ordem sugerida

1. **Rápidos e sem dúvida:** 7 (dado e retrato), 10 (ameaça), 9 (tirar castelo e planeta), 1 (ícone).
2. **Dados:** 13 (cria o diálogo de confirmação, que o 2 também usa), 2 (arquivados), 12 (raça, depois que a F12.7 entrar, porque as duas mexem na importação).
3. **Visual:** 8 (markdown), 5 (líquido), 4a (energia em movimento), 3 e 6 (rascunho da Ficha, céu, cenas por aba).
4. **Grandes:** 4b (galáxia personalizada) e 11 (pets). O 4b vem antes: o pet reaproveita a galáxia.

---

## 1. Ícone do app no celular (PWA)

**Decidido:** o ícone junta o Sol e a Lua que o app já tem.

**Onde está hoje:**
- `vite.config.ts:7-31`: o manifesto declara `icon-192.png`, `icon-512.png` (usado duas vezes, como `any` e como `maskable`) e `icon.svg`. `theme_color #1f2937` e `background_color #111827` são cinzas antigos.
- `index.html:6-10`: `theme-color` cinza, `link rel=icon` para `/icon.svg`, `apple-touch-icon` para `/icon-192.png`.
- `public/icon-192.png`, `icon-512.png`, `icon.svg`: placeholders (quadrado cinza).
- `public/push-sw.js:14-15`: as notificações usam `icon-192.png`.
- **O Sol e a Lua já existem em pixel art:** `sol` e `lua` em `src/ui/pixelArte.ts` (grade de 48), gerados por `design/pixel/gera_icones_v2.py`, e aparecem como "Lunares" e "Solares" na navegação (`src/ui/Shell.tsx:142-155`; print em `design/referencias/2026-12-21-sol-e-lua-na-navegacao.png`).

**Como fazer:** a arte sai por script, sem depender de gerador de imagem.
- Novo `design/pixel/gera_icone_app.py`, com as mesmas primitivas e famílias de cor do `gera_icones_v2.py`. Ele gera uma página de rascunho com 3 composições para o dono escolher:
  - **Abraço:** a Lua crescente violeta abraçando o Sol dourado, com a estrela polar (4 pontas) no alto.
  - **Eclipse:** o disco do Sol com a Lua passando na frente, coroa de raios em volta.
  - **Metades:** um disco só, metade Sol com raios, metade Lua, dividido na diagonal.
- Depois da escolha, o mesmo script exporta: PNG 192 e 512 (`any`), PNG 512 **maskable separado** (desenho dentro do círculo central de 80%, fundo cheio), `apple-touch-icon` 180 opaco, favicon SVG e 32 px, e um badge de 96 px de uma cor só para o push.
- `theme_color` e `background_color` passam para o fundo do app (`--noite-950`, `#0C0A1D`).

**Pronto quando:** o app instalado no Android e no iPhone mostra o ícone novo, sem corte; a aba do navegador e a notificação também. É preciso reinstalar o app: os dois sistemas guardam o ícone antigo.

**Esforço:** P a M.

**Falta decidir:** qual das 3 composições (a escolha acontece no rascunho da própria tarefa).

---

## 2. Aba de arquivados, pergunta dos itens e apagar PC

**Decidido:** arquivado e morto são o mesmo estado. Os arquivados ficam numa aba só deles. Ao arquivar, o mestre responde na hora se tira os itens. Ao apagar um arquivado, os itens voltam ao armazém.

**Onde está hoje:**
- **Por que o morto parece vivo (lado do jogador):** `listarPcsJogador` (`src/features/fichas/npcsJogador.ts:83-92`) busca todos os PCs e nem lê o campo `ativo`. `AbaPersonagensJogador.tsx:84-94` mostra todos na mesma lista "Jogadores", sem marca. Ao abrir, `FichaPcLiberada.tsx:87-96` também não diz que a ficha está arquivada.
- **Lado do mestre:** `AbaFichasMestre.tsx:198-211` mostra "Fichas ativas" e "Fichas arquivadas" na mesma página, uma embaixo da outra. A única ação é "Marcar como morto" (`:76-87`), com a caixa cinza do sistema.
- **A pergunta dos itens já existe, mas não na hora:** `marcar_morte_pc` (`supabase/migrations/20261212100500_funcoes_operacao.sql:54-76`) arquiva e abre uma pendência em `pendencias_mestre`. `decidir_pendencia_itens` (`:80-100`) aceita `retirar` (voltam ao armazém) ou `deixar`. Só que a tela ignora o retorno (`AbaFichasMestre.tsx:81`), e a pergunta aparece depois, numa lista na tela inicial do mestre (`auth/TelaCadastroJogadores.tsx:165-195`).
- **Apagar PC não existe na interface.** O banco deixa o mestre apagar (`personagens_apagar`, `20261212100300_rls.sql:83-84`), mas falha se o PC tiver itens: `itens.personagem_id` é `on delete restrict` (`20261212100000_tipos_tabelas.sql:158`). As outras 19 tabelas ligadas ao personagem apagam junto (`on delete cascade`).
- A ficha arquivada é legível por todos os jogadores, inteira (`20261217091000_ficha_arquivada.sql`). Isso continua.

**Como fazer:**
- **Jogador:** terceira pílula **"Arquivados"** em `AbaPersonagensJogador`; "Jogadores" passa a mostrar só os ativos. A ficha arquivada abre com um selo "Arquivado" bem visível e o retrato esmaecido. As Relações já sabem se o alvo está ativo (`relacoes.ts:44-59`): mostrar a mesma marca lá.
- **Mestre:** pílulas **"Ativas | Arquivadas"** em `AbaFichasMestre`, no lugar das duas listas empilhadas.
- **Arquivar com a pergunta na hora:** o diálogo de confirmação (item 13) mostra quantos itens o PC tem e três saídas: "Arquivar e devolver os itens ao armazém", "Arquivar e deixar os itens na ficha", "Cancelar". Uma RPC nova `arquivar_pc(personagem, itens)` faz as duas coisas de uma vez (se o app fechar no meio, não sobra pendência). A lista de pendências da tela inicial continua para os casos antigos.
- **Apagar (só na aba Arquivadas):** RPC `apagar_pc(personagem)`: só o mestre, só PC arquivado; devolve os itens ao armazém (`personagem_id = null`) e apaga o personagem. Confirmação forte: digitar o nome do PC, com o aviso de que não tem volta.
- A decisão 86 da spec ("o certo é arquivar") ganha o complemento: apagar só a partir dos arquivados.
- Testes SQL (`supabase/tests`): jogador não arquiva nem apaga; apagar PC ativo falha; apagar devolve os itens. E2E: arquivar com cada resposta dos itens; o jogador vê o PC só em "Arquivados"; apagar some das duas listas.

**Pronto quando:** um PC arquivado não aparece mais junto dos vivos para ninguém; o mestre responde sobre os itens no próprio ato de arquivar; apagar um arquivado devolve os itens ao armazém.

**Esforço:** M (uma migração com 2 RPCs, 3 telas, testes).

**Falta decidir:**
1. O botão continua "Marcar como morto" ou vira "Arquivar"?
2. Quer um "Desarquivar", para corrigir um engano? Hoje não existe como voltar atrás. Se sim, ele respeita a regra de um PC ativo por jogador.

---

## 3. Direção visual em pixel art

**Decidido:** a direção "observatório estelar" da pesquisa está aprovada, em pixel art, viva e com artes, como o exemplo (`design/referencias/2026-12-21-exemplo-pixel-art.jpg`).

**O que o exemplo tem que o app não tem** (análise completa na pesquisa, seção 7):
- Arte de verdade nas bordas da tela: faixa de céu no alto com a Lua crescente e o Sol nascendo atrás de um castelo, nuvens violeta nos cantos, um baú brilhando ao lado do formulário de itens. O centro fica calmo, para o texto.
- Moldura dourada fina com filigrana nos cantos, em todo painel.
- A estrela dourada de 4 pontas como marca de título de seção e de botão principal.
- Botões em pílula violeta com borda dourada; campos com borda dourada fina.
- Estandarte com o emblema da facção no cabeçalho da ficha.

**Onde está hoje:**
- Tokens: `src/ui/tokens.css` (paleta Sol e Lua `:3-16`, ornamentos por era `:100-113`, moldura, céu e nebulosa `:115-134`, modo sóbrio `:143-155`).
- Molduras e filetes por era: `src/ui/eras.css`, gerado por `design/pixel/gera_eras.py` (não se edita à mão).
- Componentes de `src/ui`: Abas, Secao (joias nos cantos em `Secao.css:36-70`), Gaveta, MenuAcoes, Estado/Toast, Shell, IconePixel.
- O céu (`src/ui/Shell.css:4-12`) são 5 pontinhos repetidos a cada 300 × 220 px: é o que mais dá o ar "artificial".
- Cerca de 190 cores fixas fora dos tokens (`Estado.css` 61, `Abas.css` 30, `CabecalhoFicha.css` 27, `Secao.css` 26, `Gaveta.css` 23, `GradePainel.css` 20).
- `src/app.css` (2044 linhas) é legado e não recebe estilo novo (regra da F13).

**Como fazer, em passos pequenos:**
1. **Rascunho da Ficha a 390 px e no desktop** (`design/`, em HTML, como os outros rascunhos), com a moldura nova, a estrela nos títulos, os botões e uma cena de fundo. O dono aprova antes de espalhar.
2. Cores fixas viram tokens, um componente de `src/ui` por vez.
3. Moldura com filigrana: evolui o pacote de era no `gera_eras.py`.
4. Ícone novo `estrela-polar` em `pixelArte.ts` (via `gera_icones_v2.py`) nos títulos de `Secao` e nos botões principais.
5. Céu e cenas: item 6.

O modo sóbrio continua desligando ornamentos e movimento.

**Pronto quando:** a Ficha aprovada no rascunho está igual no app a 390 px, com contraste de 4,5:1 no texto e sem rolagem lateral; depois, tela por tela.

**Esforço:** M (rascunho e Ficha) a G (todas as telas).

**Falta decidir:** nada para começar; o rascunho é o ponto de aprovação.

---

## 4a. Aba Energia em movimento

**Decidido:** os planetas podem girar; o desenho deve ficar mais vivo. (Isso muda a decisão da F16.1, que deixava órbitas e planetas parados.)

**Onde está hoje:**
- `src/features/fichas/OrbitasEnergia.tsx`: SVG (viewBox 170), 5 órbitas (`RAIOS` em `:14-17`); o nível acende órbitas e põe planetas em ângulos fixos.
- A galáxia por trás cresce com a categoria (`galaxia.ts`, formas em `galaxiaArte.ts`).
- Animação (`Energia.css:136-153`): só a galáxia gira, uma volta a cada 240 s, quase imperceptível; as faíscas do estágio S piscam. Para com "reduzir movimento"; some no modo sóbrio.

**Como fazer:** só CSS, sem lib.
- Cada planeta num grupo que gira em volta do centro, com período próprio: os de dentro mais rápidos (ex.: 20, 32, 48, 70 e 100 s). O ponto de partida é o ângulo de hoje, então o desenho parado continua igual.
- Galáxia mais rápida (60 a 90 s por volta) e núcleo "respirando" (brilho que sobe e desce devagar).
- Órbita acesa com um traço de luz correndo, bem discreto.
- Ao subir o nível, o planeta novo entra com um brilho curto.
- Parado com "reduzir movimento" e no modo sóbrio; o navegador já pausa animação CSS fora da tela.

**Pronto quando:** os planetas e a galáxia se movem na ficha; com "reduzir movimento" o desenho é idêntico ao de hoje; o texto acessível não muda; 390 px sem rolagem; o E2E `energiaGalaxia.spec.ts` continua passando.

**Esforço:** P a M.

**Falta decidir:** nada. A velocidade fica "visível mas calma" e se ajusta com o dono vendo.

---

## 4b. Galáxia personalizada: o núcleo de cada personagem

**Decidido:** a galáxia representa o núcleo do personagem, e os personagens têm cores de energia. Cada um deve poder personalizar a sua.

**Onde está hoje:**
- Não existe cor de energia nos dados. `ficha_sistema` tem `nivel_energetico`, `categoria_energia` e `polaridade` (`supabase/migrations/20261216091000_ficha_sistema_bonus.sql:16-21`).
- As cores da galáxia já são 7 variáveis CSS (`Energia.css:17-23`: centro, meio, borda, ponta, halo e duas de estrelas), trocadas hoje pela polaridade (`:27-45`). Personalizar cor é preencher essas variáveis com as cores do personagem.
- As formas (braços, estrelas) são fixas e iguais para todos: saem de `design/energia/gera_galaxia.py` com semente fixa e ficam em `galaxiaArte.ts`.

**Como fazer, em duas etapas:**

*Etapa 1, cores (M):*
- Coluna nova em `ficha_sistema` (ex.: `galaxia jsonb`, nula = desenho de hoje) com até 3 cores: **núcleo**, **braços** e **brilho** (halo e estrelas). As 7 variáveis saem dessas 3 (mais claras e mais escuras, com `color-mix`).
- Editor "Minha galáxia" no painel de Energia, com o desenho mudando ao vivo enquanto se escolhe.
- Para a galáxia nunca ficar invisível no fundo escuro: escolhe-se o **tom** (roda de cores ou uma lista), e o app fixa a claridade numa faixa segura.
- Quem pode editar a ficha edita a galáxia (`pode_editar_ficha`); quem pode ler a ficha vê (mesma regra de `sistema_ler`). Entra sozinha nas versões (`salvar_versao` grava a linha inteira); `restaurar_versao` só aplica se a versão tiver o campo, como foi feito com a facção (`20261224000000_faccao_ficha.sql`).

*Etapa 2, forma (M):*
- O cálculo das formas sai do Python e vai para o app (TypeScript), com uma **semente**: a mesma semente dá sempre o mesmo desenho. A semente padrão vem do id do personagem, então **toda galáxia já nasce única**, mesmo sem ninguém mexer.
- Controles: número de braços (2 a 5), espiral mais aberta ou mais fechada, quantidade de estrelas, e um botão "sortear outra".
- A regra do jogo não muda: a **categoria** continua dizendo o quanto a galáxia está completa (D a S) e o **nível** continua acendendo órbitas. A personalização é só aparência.

**Pronto quando:** dois personagens com a mesma categoria têm galáxias visivelmente diferentes; o dono da ficha muda as cores e vê na hora; a cor escolhida sempre passa no contraste; versões e backup guardam a escolha.

**Esforço:** M (só cores) a G (cores e forma).

**Falta decidir:**
1. As cores são livres ou saem de uma lista de cores de energia do sistema? Se existe a lista, mande.
2. Uma cor só (o app deriva o resto) ou até três (núcleo, braços, brilho)?
3. Personalizar só as cores, ou a forma também (etapa 2)?
4. Hoje a polaridade muda as cores (positiva = toda do Sol, negativa = toda da Lua). Com cor própria, a polaridade passa a mudar só o sentido do giro?
5. A cor de energia aparece em mais algum lugar (ex.: brilho em volta do retrato, anel de PM)?

---

## 5. Vida, Estamina e PM como líquido, no anel

**Decidido:** líquido, mantendo os anéis.

**Onde está hoje:**
- `src/features/fichas/AnelRecurso.tsx`: círculo SVG com `stroke-dasharray` (raio 36), `role="progressbar"`, a porcentagem escrita no meio. Usado em `CabecalhoFicha.tsx:163-175`.
- CSS em `CabecalhoFicha.css:164-240`: Vida `--vida`, Estamina `--sol-500`, **PM com azul fixo** (`#74A8FF`/`#9EC3FF`, fora dos tokens), trilho `#2A2552`. Celular `:368-385`, compacto `:411-450`, reduzir movimento `:537-543`.
- A Estamina pode ficar negativa (regra do banco).

**Como fazer:** cada anel vira um frasco redondo.
- O interior do círculo enche de líquido até a porcentagem, recortado por `clipPath`. A borda fina continua, como o vidro.
- Duas ondas SVG no topo do líquido, em velocidades diferentes, andando só com `transform` (barato no celular). A onda pode ter degraus de 2 px, para combinar com o pixel art.
- Quando o valor muda, o nível sobe ou desce com uma transição suave, e uma **marca mais clara do nível anterior** desce atrasada, mostrando quanto se perdeu.
- A porcentagem continua no meio, com contorno escuro para ler sobre o líquido.
- Estamina negativa: frasco vazio com a borda em alerta.
- Token novo `--pm`, para tirar o azul fixo.
- Com "reduzir movimento" e no modo sóbrio: sem onda, o nível muda sem transição.
- `role="progressbar"` e os `aria-*` ficam iguais (os testes E2E usam o nome acessível).

**Pronto quando:** os três anéis mostram o líquido no nível certo (0%, 50%, 100% e acima do máximo conferidos), a onda se move, parada com "reduzir movimento"; cabe a 390 px e no modo compacto; leitor de tela lê o mesmo de hoje.

**Esforço:** M.

**Falta decidir:** nada. A marca do nível anterior entra por padrão; se incomodar, sai.

---

## 6. Cenas de fundo por aba e céu estrelado

**Decidido:** fundos em pixel art, vivos e com artes, como o exemplo.

**Onde está hoje:**
- Um fundo só para tudo: o céu do `.shell` (`src/ui/Shell.css:4-12`) e o brilho do `body` (`src/app.css:13-20`). `FichaCompleta` é transparente (`FichaCompleta.css:7`).
- Destinos em `src/ui/destinos.ts` (rótulos em `Shell.tsx:19-32`). Jogador: ficha, itens, conhecimentos, chat, relações, anotações, personagens, sistema. Mestre: fichas, lore, chat, guia, armazém, sistema.
- O `Shell` já recebe `destinoAtual` (`Shell.tsx:137,166,211,221`).

**Como fazer:** três camadas, da mais funda para a mais próxima.
1. **Céu (global, gerado por script, animado):** degradê violeta, 3 camadas de estrelas (muitas pequenas e frias ao fundo, poucas grandes e quentes na frente) que não repetem em grade, algumas cintilando, e uma nebulosa difusa. Substitui os 5 pontinhos.
2. **Cena da aba (arte em pixel):** como no exemplo, a arte fica **nas bordas**. Uma faixa no alto, atrás do título da aba (ex.: o horizonte com castelo, Sol e Lua), e uma peça de canto (ex.: o baú). No celular a 390 px quase não sobra margem, então a cena aparece na faixa do alto (uns 100 a 130 px) e, bem fraca, no fim da página. No tablet e no desktop a peça de canto aparece inteira.
3. **Nuvens** violeta nos cantos, passando devagar (opcional).

Os painéis ficam por cima, quase opacos, para o texto manter 4,5:1.

**De onde vem a arte.** Script desenha bem céu, estrelas, nuvens e silhuetas simples, mas não um baú como o do exemplo. Proposta:
- Um **playbook de fundos** (`design/fundos/playbook-fundos.md`, no molde do `public/playbook-imagens.md`): estilo, paleta do app, tamanho, onde a arte pode ficar (bordas) e onde não pode (centro), e um modelo de pedido por aba.
- Um script que **ajusta** cada arte recebida: reduz para a grade de pixel, limita às cores da paleta do app e exporta em WebP leve. Isso resolve o caso de a IA não fazer pixel art de verdade (o exemplo, visto de perto, tem pixels irregulares e letras borradas).
- Para objetos soltos, os pacotes CC0 da pesquisa (seção 5) são alternativa.
- O gerador do Gemini (`design/pixel/gerador/gerar.mjs`) não serve enquanto a chave estiver no plano gratuito.

**Peso e desempenho:** cada cena com até 60 KB, carregada só quando a aba abre, fora do carregamento inicial (o LCP da ficha já está perto do limite de 2,5 s), e guardada no cache do service worker. Troca de aba com um fade curto. Modo sóbrio: fundo liso.

**Cena sugerida por aba** (a confirmar):

| Aba | Cena |
|---|---|
| Ficha | Horizonte com castelo, o Sol nascendo e a Lua crescente (o topo do exemplo) |
| Itens e Armazém | Baú aberto brilhando, cristais e velas; no Armazém, sala com armaduras e baús |
| Conhecimentos | Estante e luneta de observatório |
| Chat | Fogueira sob as estrelas |
| Relações | Constelação ligando estrelas |
| Anotações | Escrivaninha com pena, mapa e vela |
| Personagens | Estandartes do Sol e da Lua |
| Lore e Guia (mestre) | Mapa estelar e globo |
| Sistema | Só o céu |

**Pronto quando:** o céu novo não mostra padrão repetido; cada aba tem a sua cena a 390 px e no desktop; o texto passa no contraste sobre o pior trecho; o E2E de desempenho continua passando.

**Esforço:** M no código (céu, estrutura por aba, script de ajuste); a arte depende de quem produz.

**Falta decidir:**
1. Com que ferramenta o exemplo foi feito? Ela consegue gerar as peças de cada aba seguindo o playbook? (Se sim, o caminho é esse.)
2. As cenas são as mesmas nas eras medieval e cósmica, ou cada era tem as suas?
3. A lista de cenas por aba acima está boa?

---

## 7. Enquadramento: dado "D4" cortado e retrato torto

Sem decisão pendente. São dois defeitos de CSS.

**Dado cortado:**
- É um `<select>` em `src/features/fichas/EditorAtributos.tsx:139-153`.
- O card tem duas colunas e o Dado divide a linha com Sacrifício (`Atributos.css:51-56`, `:73-80`); a grade usa `minmax(132px, …)` (`:46-50`), então cada coluna fica com uns 50 px.
- O select herda `padding: 8px 12px` de `src/ui/base.css:4-10`, mais a seta nativa. Sobram poucos pixels para o texto.
- **Correção:** espaçamento lateral menor só nesse select e seta própria pequena (`appearance: none`), ou o Dado numa linha inteira. Conferir "D100" também.

**Retrato torto:**
- `ImagemFichaOuPadrao.tsx:35-37` põe a classe `imagem-ficha imagem-ficha--retrato` no próprio `<img>`.
- A regra `object-fit: cover` está em `.imagem-ficha img` (`src/app.css:989-993`), que só vale para um `img` **dentro** de `.imagem-ficha`. No retrato ela não se aplica e a foto **estica**.
- `CabecalhoFicha.css:41-45` força `aspect-ratio: 1` e `width: 100%`, o que deforma toda foto que não é quadrada.
- `.imagem-ficha` é `display: inline-grid` (`app.css:970`): sobra a folga da linha de texto e o retrato sai do centro do círculo.
- **Correção:** `object-fit: cover`, `object-position: center 25%` (o rosto fica no terço de cima) e `display: block` no seletor certo.

**Pronto quando:** "D4" a "D100" aparecem inteiros a 390 px; fotos em pé, deitadas e quadradas aparecem sem esticar e centradas no círculo.

**Esforço:** P.

---

## 8. Markdown num campo só, com Editar / Visualizar

**Decidido:** padrão do Obsidian: um campo só, com um botão para editar e outro para visualizar.

**Onde está hoje:** Lore e Guia **já fazem exatamente isso**, com o mesmo código repetido nas duas telas. Os outros campos usam padrões diferentes.

| Padrão | Onde | O que muda |
|---|---|---|
| Editar / Visualizar (o padrão escolhido) | Lore (`lore/AbaLoreMestre.tsx:1047-1075`), Guia (`guia/AbaGuiaMestre.tsx:488-515`) | Só passam a usar o componente único |
| Caixa de texto com "Prévia" sempre embaixo | `texto/EditorTextoImagem.tsx:329` e `:413-419` (Anotações em `EditorTextos.tsx:96`, entradas das seções em `EditorSecoes.tsx:454`, Conhecimentos em `AbaConhecimentosFicha.tsx:379`); textos antigos (`EditorTextos.tsx:109-121`); efeito de maestria (`EditorMaestrias.tsx:192-202`); efeito de perícia (`EditorPericias.tsx:136-146`); notas do mestre (`EditorNotasMestre.tsx:56-71`) | A prévia fixa sai; entram os dois botões |
| Leitura numa tela e edição em outra | Conhecimentos (`AbaConhecimentosFicha.tsx:248`, `:283`) | Fica no mesmo lugar |
| Markdown sem visualização | Descrição de item (`itens/FormularioItem.tsx:112`) | Ganha o Visualizar |

**Como fazer:**
- Um componente `CampoMarkdown` com a barra "Editar | Visualizar" (a `editor-md__barra` que já existe), aplicado nos 9 pontos. Os extras de cada lugar continuam: "/" para linkar (`ComandoLink`) e "Inserir imagem".
- Abre em Visualizar quando já tem texto e em Editar quando está vazio.
- Testes unitários do componente e ajuste dos E2E que procuram a "Prévia".

**Pronto quando:** todo campo de markdown do app tem os mesmos dois botões e nenhum mostra escrita e prévia ao mesmo tempo.

**Esforço:** M.

**Falta decidir:** nada.

---

## 9. Tirar o castelo e o planeta do cabeçalho da ficha

**Esclarecido:** a "lua" é o desenho ao lado dos anéis (print em `design/referencias/2026-12-21-ilustracao-da-era-no-cabecalho.png`). No código ele é o **planeta com anel** da era cósmica; o castelo é o da era medieval. Os dois ocupam o mesmo lugar.

**Onde está hoje:**
- `design/pixel/gera_eras.py:189-207` (`forma_castelo`), `:210-240` (`forma_planeta`) e `:248-265` (pacotes das eras) escrevem `--ilustracao-era` em `src/ui/eras.css`.
- O único uso é o fundo do cabeçalho: `src/features/fichas/CabecalhoFicha.css:15-18` (120 px no canto de baixo à direita), `:347-348` (celular, 72 px) e `:459` (desktop).
- A era vem de `data-era` (`index.html:2`, `src/features/aparencia/aparencia.ts`).

**Como fazer:** o gerador deixa de emitir a ilustração e o cabeçalho perde essa camada de fundo (as listas de posição e tamanho perdem o primeiro valor nos 3 pontos). O rascunho `design/pixel/eras-rascunho.html` é gerado de novo. As formas ficam guardadas no script, caso sirvam para as cenas do item 6.

**Pronto quando:** o cabeçalho não mostra castelo nem planeta em nenhuma das duas eras, a 390 px e no desktop.

**Esforço:** P.

**Falta decidir:** nada (ver a suposição sobre as duas eras, no começo).

---

## 10. O PC não vê o próprio nível de ameaça

**Onde está hoje:**
- `ResumoAmeaca.tsx` aparece em `FichaCompleta.tsx:247-251` sem olhar o papel (brasão e "Poder total").
- `CorAmeacaChip` (`CorAmeaca.tsx:66-90`) aparece em toda lista, inclusive no próprio PC em `AbaPersonagensJogador.tsx:92`.
- A RPC `cor_ameaca` (`20261212100500_funcoes_operacao.sql:217`) usa o PC ativo do jogador como referência: o próprio PC é comparado com ele mesmo e sempre dá "Equilibrado".

**Como fazer:** em `FichaCompleta`, o brasão e o nível só aparecem para o mestre ou quando a ficha não é o PC de quem está vendo; em `AbaPersonagensJogador`, o chip some no PC do próprio jogador. O "Poder total" continua (suposição). Teste E2E com o jogador.

**Pronto quando:** o jogador não vê cor nem nível de ameaça no próprio PC, em nenhuma tela; continua vendo nos outros; o mestre vê tudo.

**Esforço:** P.

---

## 11. Nova aba Pets

**Decidido:** o pet tem **atributos, energia, habilidades, Vida (HP) e PM**.

**Onde está hoje:**
- Não existe nada de pets no banco, na spec nem no plano. `tipo_personagem` é só `('PC','NPC')` (`20261212100000_tipos_tabelas.sql:32`).
- Tudo o que o dono pediu para o pet já existe **por personagem**, em tabelas ligadas por `personagem_id`, com linhas criadas sozinhas por gatilho: `atributos_personagem`, `ficha_sistema` (Vida, Estamina, PM, energia), `maestrias_personagem`, `pericias_personagem`, `caminhos_personagem`.
- A sub-aba "Habilidades" da ficha é Maestrias, Perícias e Caminhos (`src/features/fichas/widgets/registro.ts`, `REGISTRO_PAINEIS`).
- Sub-abas: `SUB_ABAS` em `registro.ts:191-197`. O banco limita os nomes das abas (`preferencias_layout.aba`, `20261223000000_preferencias_layout.sql:12`).

**Recomendação (mudou com a resposta do dono):** o pet é **uma ficha reduzida, ligada ao dono**: um registro em `personagens` com um tipo novo `PET` e uma coluna `dono_personagem_id`. Assim os atributos, a energia (com a galáxia), as habilidades e os recursos do pet usam as tabelas, os cálculos e os painéis que já existem. A alternativa (uma tabela `pets` separada) obrigaria a copiar tudo isso.

**Como fazer:**
- **Banco:** tipo `PET`; `dono_personagem_id` (apaga junto com o dono); as funções de permissão (`eh_dono`, `pode_editar_ficha`, `pc_arquivado`, `pc_liberado`) passam a "subir" do pet para o dono, então o pet segue as permissões e liberações do dono; `personagens_ler` e `preferencias_layout.aba` aceitam o pet e a aba nova.
- **Cuidado com vazamento:** as 7 consultas do app em `personagens` filtram por tipo (`PC` ou `NPC`), então o pet não entra nas listas de hoje. Conferir uma a uma, mais as funções SQL (`cor_ameaca`, backup, importação, `pc_ativo_unico`).
- **Interface:** sub-aba "Pets" com ícone novo em pixel art (pata); lista de cartões (retrato, nome, anéis pequenos de Vida e PM); abrir um pet mostra a ficha reduzida: Recursos, Atributos, Energia, Maestrias, Perícias e Caminhos. Criar, renomear e apagar, com o diálogo de confirmação do item 13.
- **Fica de fora:** itens, anotações, versões, relações e ameaça do pet.
- Backup inclui os pets. A spec ganha uma seção de pets (precisa da aprovação do dono, pela regra do projeto).

**Pronto quando:** numa ficha dá para criar um pet, preencher atributos, energia, habilidades, Vida e PM, e apagar; o pet não aparece em nenhuma lista de PCs ou NPCs; quem não pode ver a ficha do dono não vê o pet; o backup traz os pets.

**Esforço:** G.

**Falta decidir:**
1. "Energia, HP e PM": a **Estamina** entra também, ou o pet só tem Vida e PM?
2. Quem cria e edita o pet: o jogador, o mestre ou os dois?
3. Um personagem pode ter vários pets? NPC também pode ter pet?
4. O pet tem nível e classe próprios (a Vida e o PM da ficha são calculados a partir deles), ou os valores são digitados direto?
5. O pet tem retrato?

---

## 12. Campo Raça

**Decidido:** texto livre.

**Onde está hoje:**
- Só existe como chave e valor solto em `campos_cabecalho` (`tipos_tabelas.sql:125-132`), usado em testes e na importação (`importacaoFicha.test.ts:39`).
- `EditorCabecalho.tsx` existe mas não é usado em tela nenhuma.
- A Classe e a Facção ficam em `ficha_sistema` (`classe_tipo`, `faccao`) e aparecem em `CabecalhoFicha.tsx:150-156`.

**Como fazer:** no molde da facção (`20261224000000_faccao_ficha.sql`).
- Coluna `raca text` em `ficha_sistema` (vazia por padrão, limite de 40 letras). Herda permissões e versões; `restaurar_versao` só aplica se a versão tiver o campo.
- Edição ao lado da facção (`BlocoRecursos.tsx:149`); pílula ao lado da Classe no cabeçalho, escondida quando vazia; aparece também nas leituras de NPC e de PC liberado.
- Importação: campo `raca` no playbook (`public/playbook-importacao-ficha.md`), em `importacaoFicha.ts:306-312` e na RPC de importar.
- Quem já tem "Raça" em `campos_cabecalho` tem o valor copiado para a coluna nova.

**Atenção:** a F12.7 (em andamento) mexe no playbook e nos testes de importação. Fazer a Raça depois que ela entrar.

**Pronto quando:** dá para escrever a raça na ficha, ela aparece no cabeçalho, entra nas versões, no backup e na importação.

**Esforço:** P a M.

---

## 13. Apagar itens e equipamentos, com confirmação

**Decidido:** o jogador pode ativar, inativar ou apagar o próprio item. Quando o jogador apaga, o item **vai para o armazém**.

**Onde está hoje:**
- Na ficha (`src/features/fichas/AbaItensFicha.tsx:156-180`) o jogador só tem Desativar/Ativar. Transferir, Retirar e Entregar ficam em `itens/AcoesItemFicha.tsx`.
- "Devolver ao armazém" já existe, mas **só para o mestre**: `retirar_item` (`20261212100500_funcoes_operacao.sql:39-49`) põe `personagem_id = null`. Armazém é isso: item sem personagem.
- **Não existe apagar de vez** na interface (`itens/itens.ts` não tem exclusão). Só se apaga *efeito* de equipamento (`EfeitosEquipamento.tsx:101-104`), sem confirmação.
- **O banco hoje deixa o jogador apagar de vez** pela API: `itens_apagar` vale para o mestre ou quem `pode_editar_ficha` (`20261212100300_rls.sql:151-152`). Isso contraria a decisão e precisa fechar.
- Não existe diálogo de confirmação em `src/ui`. O app usa a caixa do sistema (`window.confirm`) em 14 lugares.

**Como fazer:**
- **`DialogoConfirmacao` em `src/ui`**, com `<dialog>` nativo (foco preso, Esc fecha, botão perigoso em vermelho), no visual do app. É a base deste item e do item 2.
- **Jogador:** botão "Apagar" nas ações do item. Texto da confirmação: "Apagar *nome*? O item sai da sua ficha e volta para o armazém do mestre." Por baixo, uma RPC nova `devolver_item` (o dono com ficha ativa devolve o próprio item). Se o equipamento estiver ativo, o aviso diz que os efeitos deixam de valer.
- **Mestre:** na ficha, o "Retirar" continua. No Armazém (`itens/AbaArmazemMestre.tsx`, `GradeItens.tsx`), "Apagar de vez", com confirmação e o aviso de que não tem volta. Os efeitos somem junto (`20261227000000_efeitos_equipamento.sql:23`) e a imagem é liberada pelo gatilho que já existe (`20261217095000_item_imagem.sql:31`).
- **Banco:** `itens_apagar` passa a ser só do mestre.
- Confirmação também ao apagar efeito de equipamento.
- Testes SQL (jogador não apaga de vez; devolver só o próprio item) e E2E (cancelar não muda nada; confirmar manda ao armazém; mestre apaga de vez).
- Trocar os outros `window.confirm` pelo diálogo novo fica para uma tarefa pequena à parte.

**Pronto quando:** o jogador apaga um item e ele aparece no armazém do mestre; o mestre apaga de vez no armazém; toda exclusão pede confirmação no visual do app.

**Esforço:** M.

**Falta decidir:**
1. O item devolvido mantém o ID. Hoje qualquer jogador que saiba o ID de 10 letras pode reivindicar um item do armazém, então quem "apagou" pode pegar de volta. Fica assim (serve de "desfazer") ou o item devolvido deve ficar bloqueado até o mestre liberar?
2. O mestre recebe um aviso quando um jogador devolve um item?

---

## Achados no caminho (fora destes pedidos)

- **Ícones repetidos na navegação:** Relações e Anotações usam o ícone de Conhecimentos, e Personagens usa o de Ficha (`src/ui/Shell.tsx:42-55`; dá para ver no print da navegação). Já existe um desenho `anotacoes` em `pixelArte.ts` que a navegação não usa. Vale uma tarefa pequena de ícones próprios.
- `EditorCabecalho.tsx` está sem uso (item 12).
- O E2E `desempenho.spec` (LCP da ficha) já falha na rodada completa e passa sozinho (2,1 s, limite 2,5 s). Fundos e animações não podem entrar no carregamento inicial.
- Cerca de 190 cores fixas fora dos tokens nos CSS de `src/ui` e da ficha (item 3).
- O plano antigo da galáxia (`design/energia/galaxia-plano.md`) e o rascunho dela só existem na pasta principal, sem commit.

## Perguntas que ainda faltam, todas juntas

1. **Fundos (6):** com que ferramenta o exemplo foi feito, e ela gera as peças por aba seguindo um playbook? As cenas mudam com a era? A lista por aba está boa?
2. **Galáxia (4b):** cores livres ou lista do sistema? Uma cor ou três? Forma também? Com cor própria, a polaridade muda só o giro? A cor aparece em outro lugar?
3. **Pets (11):** Estamina entra? Quem cria? Vários por personagem, e NPC também? Nível e classe próprios? Retrato?
4. **Arquivados (2):** o botão vira "Arquivar"? Quer "Desarquivar"?
5. **Itens (13):** o jogador pode reivindicar de volta o item que devolveu? O mestre é avisado?
6. **Ícone (1):** escolher entre os 3 rascunhos, quando a tarefa gerar.
