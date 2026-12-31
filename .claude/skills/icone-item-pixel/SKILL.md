---
name: icone-item-pixel
description: Desenha ícones de item de RPG em pixel art 16-bit por código (PNG quadrado com fundo temático, luz e efeitos), a partir de uma imagem de referência ou só de uma descrição, sem gerador de imagem. Use sempre que pedirem ícone, arte, imagem ou sprite de item, arma, armadura, escudo, poção, anel, relíquia ou equipamento para o UniPolaris; quando mandarem a foto ou o desenho de um item e pedirem para virar pixel art; quando colarem um prompt longo de "16-bit RPG game item icon"; ou quando quiserem outra versão de um ícone já feito (de fogo, de gelo, amaldiçoada). Não serve para ícones da interface, retratos de personagem nem o céu do app, que têm geradores próprios em design/.
---

# Ícone de item em pixel art

O ícone sai de um script Node que decide a cor de cada pixel numa grade de 160 × 160. Desenhar por código dá o que o filtro de pixelização não dá: silhueta em degraus limpos, poucas cores e a mesma imagem toda vez que o script roda.

O padrão de qualidade é `exemplos/espada-gelo.mjs`; rode-o para ver o resultado, que sai na pasta temporária. Para peça redonda, de frente ou sem imagem de referência, o modelo é `exemplos/escudo-fogo.mjs`. Leia inteiro o exemplo mais próximo do pedido antes de começar: ele mostra como as peças do motor se encaixam. O motor é `scripts/motor.mjs`, com cada função comentada.

Não envie a imagem de referência para serviços externos. `design/pixel/gerador/` usa a chave do Gemini do dono, então só rode se ele pedir.

## Passos

1. **Olhar a referência e medir.** Abra a imagem e anote, em pixels dela, o eixo da peça e onde cada parte começa, termina e qual a largura. Essas medidas entram direto no script, por meio de `quadro()`. Liste também os 4 a 6 traços que fazem a peça ser reconhecida (na espada: lâmina larga, chanfros, guarda em V, pomo em barra, lascas): são eles que o resultado precisa manter. Sem referência, defina essa lista a partir do pedido, dispense `quadro()` e meça direto na grade, a partir do centro (79.5, 79.5).

2. **Separar o que fica do que muda.** A silhueta e as proporções ficam. Se o pedido traz um tema ("de gelo imperial"), ele troca o material, as cores e o fundo, não a forma. "De gelo" vale para a peça inteira, inclusive cabo e guarda, a não ser que o pedido diga outra coisa; para as partes não se fundirem, use duas ou três rampas do mesmo material (na espada: `gelo`, `geada` e `geloFundo`). Não acrescente peças que a referência não tem; o tema aparece no material, no halo e no fundo.

3. **Escolher a posição.** Peça comprida e fina (espada, lança, cajado) vai na diagonal, porque em pé vira um risco num quadro quadrado. Peça compacta (escudo, poção, anel, elmo) vai de frente ou com giro pequeno. Ela ocupa de 70% a 90% do quadro, inteira, com margem de pelo menos 4 pixels.

4. **Escrever o script** em `design/pixel/<slug>/gera_<slug>.mjs`, importando o motor por `../../../.claude/skills/icone-item-pixel/scripts/motor.mjs`. Fora do repositório do UniPolaris, grave na pasta que o projeto usa para arte (ou pergunte) e importe `scripts/motor.mjs` da pasta desta skill por um caminho `file:///` absoluto. A ordem importa, porque o fundo e as partículas dependem de onde a peça está: `definirPeca` → `fundo` → `prisma`, `chama` e outros enfeites → `pintarPeca` → detalhes por cima → `particulas` e `lampejo` → `exportar`.

5. **Rodar, olhar e corrigir.** O script imprime o caminho da folha de prévia (ícone em 4× e reduzido a 96, 64, 48 e 32 px). Abra a prévia com Read e passe pela lista de conferência abaixo. A primeira versão quase nunca está pronta: conte com 2 ou 3 rodadas.

6. **Entregar** o PNG de 1280 px ao dono e dizer onde estão os arquivos. Não faça commit nem cadastre o item sem ele pedir. No app, o upload é do PNG de 160 px com a opção de pixel art marcada; assim ele não é suavizado.

## Como a peça ganha volume

A função passada a `definirPeca` devolve `[rampa, tom]` para cada pixel, ou `null` fora da peça. Funciona bem assim:

- **Faces chapadas.** Divida cada parte em 3 a 6 faces e dê um tom inteiro a cada uma. Contraste forte entre faces vizinhas é o que faz parecer desenhado à mão; degradê contínuo parece filtro.
- **Luz do alto à esquerda**, na peça e no fundo. O lado da luz usa a metade clara da rampa e o outro, a escura.
- **Aresta clara de 1 a 2 pixels** no fio e nas quinas voltadas para a luz, com o tom mais claro da rampa.
- **Sulco escuro** (tom 0 ou 1) entre partes do mesmo material. Sem ele, elas se fundem numa mancha: foi o que aconteceu com a primeira guarda da espada.
- **Veio** com `noise` esticado no sentido da peça, somando no máximo 1 tom, para o material não ficar liso.
- **Partes finas** podem engordar um pouco em relação à referência. Com menos de 4 pixels de largura não cabem luz, meio e sombra.
- **Forma redonda:** compare a normal com a direção da luz e arredonde para tons inteiros. **Contorno irregular:** use `dentro` com um polígono.

Uma rampa tem de 5 a 8 cores. As sombras puxam para uma cor fria ou para a cor do tema, nunca para o preto puro ou o cinza. Para um material novo, crie a rampa no script; se servir para outros itens, acrescente em `RAMPAS`.

## Fundo que combina com o item

Uma luz no centro, um símbolo discreto atrás da peça, enfeites só nos cantos que ela deixa livres e bordas quase pretas. O fundo usa tons mais escuros que a peça e, de preferência, uma família de cor que faça o material principal saltar.

| Tema | Símbolo atrás | Cantos | Partículas |
|---|---|---|---|
| Gelo | floco de seis pontas num anel | cristais | neve |
| Fogo | sol ou anel partido | rocha rachada com brasa, línguas de fogo | fagulhas |
| Raio | círculo com raios quebrados | arcos elétricos | centelhas |
| Maldito | selo com espinhos | garras, fumaça em degraus | cinza carmim |
| Natureza | folha ou árvore | raízes, folhas | esporos |
| Mecânico | engrenagem | chapas e rebites | faíscas |
| Sagrado ou mágico | círculo de runas | colunas de luz | pontos dourados |

A tabela é ponto de partida: o fundo deve sair do que o item é. `prisma` serve para cristais e estilhaços e `chama`, para línguas de fogo; rocha e as outras formas se desenham no script com `dentro`, `linha` e `put` (o escudo tem rocha rachada pronta).

Peça compacta cobre o centro do quadro. Nela, o símbolo vira um anel ou raios que sobram em volta da peça, e a luz do fundo precisa subir (`claro: 5.8, queda: 4.4`), senão a borda da peça cai no escuro.

O halo largo (`longe`) fica na parte que emite energia. Se o item inteiro emite, ele contorna tudo, mas sem competir com a peça: na espada, o cabo brilha um tom abaixo da lâmina; no escudo, o halo usa o tom mais escuro da rampa.

## Conferência

- Em 32 px ainda dá para dizer qual é o item?
- Os traços listados no passo 1 estão todos lá, nas proporções da referência?
- Partes do mesmo material estão separadas por sulco ou por tom?
- O fundo perde para a peça quando você olha de longe? O dithering aparece só na passagem entre faixas, sem chuvisco?
- Os enfeites parecem o que deviam ser? Prismas finos demais parecem penas; névoa em blocos parece mancha.
- Algum lampejo ou partícula caiu num lugar estranho, como em cima de uma lasca?
- O script avisou que a peça encosta na borda, ou passou de umas 40 cores?
