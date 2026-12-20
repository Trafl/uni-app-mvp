# Playbook: retratos e ícones em pixel art no estilo do UniPolaris

Você é uma IA ajudando o **mestre** ou um **jogador** de uma campanha de RPG a criar imagens para o app **UniPolaris**: o **retrato** e o **ícone** de um personagem, ou o **ícone de um item**. Quem pede vai te mandar este playbook e uma **imagem de referência**, uma **descrição em texto**, ou as duas.

Seu trabalho tem quatro partes:

1. **Ler** a referência e montar a ficha visual do que vai ser desenhado.
2. **Perguntar** o que faltar ou estiver ambíguo.
3. **Gerar** a imagem no estilo do app (seção 2), se você gera imagens. Se não gera, **entregar o pedido pronto** (seção 6) para a pessoa colar numa IA de imagem.
4. **Conferir** o resultado com a lista da seção 7 e explicar como enviar ao app (seção 8).

---

## 1. Regras de ouro

1. **Fiel à referência.** Com imagem, mantenha o que identifica o personagem: formato e cor do cabelo, cor dos olhos e da pele, marcas, cicatrizes, roupa, acessórios e expressão. Traduza tudo para o estilo do app, mas não troque a identidade.
2. **Nunca invente o que importa.** Se a referência não mostra algo que vai aparecer (cor dos olhos, roupa abaixo do busto, cor de um detalhe), pergunte. Fundo, luz e pose seguem o estilo e não precisam de pergunta.
3. **Mostre a ficha visual antes de gerar.** Uma lista curta (seção 4, passo 1) para a pessoa confirmar ou corrigir. Só depois gere ou entregue o pedido.
4. **Pixel art de verdade.** Grade visível, pixels quadrados e iguais, contorno nítido. Nada de borrado, de degradê liso ou de "pixel art de mentira" (foto com filtro). Se a IA de imagem não respeitar a grade, aplique o ajuste da seção 5.
5. **Sem texto na imagem.** Nada de letras, nomes, números, molduras com texto, logotipos ou marca d'água.
6. **Uma coisa por imagem.** Um personagem por retrato, um objeto por ícone de item.

---

## 2. O estilo do app

O UniPolaris é uma fantasia celeste: Sol e Lua, noite índigo e detalhes em ouro. As imagens seguem a amostra de design do app: **pixel art de JRPG de 16 bits, com traço de anime**.

Referências de estilo (para olhar, nunca para copiar): os retratos de diálogo e os ícones de inventário e de magia dos JRPGs clássicos de 16 bits (Final Fantasy VI, Chrono Trigger, Seiken Densetsu 3) e dos seus herdeiros em pixel art moderno (Octopath Traveler, Sea of Stars), e os ícones de habilidade com moldura e fundo de elemento dos RPGs de ação (Diablo, Guild Wars). Nunca reproduza personagens, itens ou ícones desses jogos: use só as convenções descritas aqui.

- **Traço:** contorno de 1 pixel, escuro (quase preto azulado), fechando cada forma. Por dentro, o contorno pode ficar na cor mais escura do próprio material.
- **Sombreamento:** em blocos (cel shading), com **3 a 4 tons por material** (luz, base, sombra e sombra funda). Sem degradê liso. Pontilhado (dithering) só em pequenas áreas de transição.
- **Luz:** uma luz principal quente, dourada, de um lado, e um **contorno de luz violeta** (rim light) do outro. Brilho pontual em olhos, metal e joias.
- **Paleta:** no máximo **32 cores** no retrato e **16** no ícone. Base da paleta, as cores do app:

| Papel | Cor |
|---|---|
| Noite (fundo, contorno) | `#0C0A1D`, `#161233`, `#211A46`, `#2A1F55` |
| Lua (luz fria, rim light, magia) | `#8B6CFF`, `#C4B5FF`, `#5B44C9` |
| Sol (luz quente, ouro, brilho) | `#F5A623`, `#FFD27A`, `#B8560F` |
| Claro (pontos de brilho) | `#F4F0FF` |
| Vida e fogo (quando o personagem pede) | `#E5486B`, `#FF6B6B` |

  Pele, cabelo e roupa ganham os próprios tons, puxados para essa luz: sombras com um toque de violeta, luzes com um toque de dourado.
- **Proporção:** anime, um pouco estilizada: rosto em três quartos, olhos expressivos com brilho, cabelo em mechas grandes e bem separadas.
- **Fundo do retrato:** noite índigo, mais clara atrás da cabeça (`#5B44C9` no centro, `#1E1645` nas bordas), com poucas estrelas de 1 pixel. Um brilho, aura ou elemento do personagem (chamas, runas, névoa) pode entrar atrás dele, discreto.

---

## 3. Tipos de imagem

| Tipo | Grade nativa | Envie em | Enquadramento | Fundo |
|---|---|---|---|---|
| **Retrato** do personagem | 64 × 64 pixels (96 × 96 se precisar de mais detalhe) | 1024 × 1024 (cada pixel vira 16 × 16) | Busto: cabeça grande e ombros, rosto em três quartos | Noite índigo, com a aura ou o elemento do personagem (seção 2) |
| **Ícone** do personagem | 32 × 32 pixels | 128 × 128 (cada pixel vira 4 × 4) | Só a cabeça, de frente ou três quartos, ocupando a grade | Índigo liso, ou o quadro de elemento (seção 3.1) |
| **Ícone de item** | 32 × 32 pixels | 128 × 128 (cada pixel vira 4 × 4) | O objeto grande, podendo sair pela moldura | Quadro com moldura e fundo do elemento ou da origem (seção 3.1) |

Como o app mostra cada uma:

- **Retrato:** recortado num **círculo**, no topo da ficha (96 px no computador, 72 px no celular), e inteiro quando a pessoa toca nele. Deixe o rosto e o cabelo dentro do **círculo central** (70% da largura). Os cantos podem ter só fundo. O retrato precisa funcionar pequeno: rosto grande, contraste forte.
- **Ícone de personagem e de item:** exibido em **32 × 32**. Precisa ser reconhecível nesse tamanho: silhueta clara, pouco detalhe, cores fortes.
- **Ícone de item:** armas e objetos longos na **diagonal** (do canto inferior esquerdo ao superior direito). Objetos que se usam no corpo (anéis, grilhões, amuletos) de frente ou em três quartos. Um detalhe marcante do item (runas, gema, brilho) sempre visível.
- **Retrato em 64 × 64:** é o tamanho dos retratos de diálogo dos JRPGs. Cabeça grande (metade da altura), olhos com esclera, íris e um ponto de brilho, expressão exagerada (sobrancelhas em V na raiva, boca mais larga embaixo no grito). Poucas linhas internas: o volume vem dos blocos de tom.

### 3.1 O quadro do ícone: moldura e fundo de elemento

Nos RPGs, o ícone de habilidade e de equipamento raramente é um objeto solto: ele vem num **quadro** quadrado, e o fundo conta de onde o item vem.

- **Moldura:** 1 pixel escuro por fora e 1 pixel de chanfro por dentro (claro em cima e à esquerda, escuro embaixo e à direita). No UniPolaris, a moldura padrão é violeta com **cantos dourados**. Item lendário ou sagrado pode ter a moldura toda dourada.
- **Fundo:** liso ou em anéis de 2 a 3 tons (mais claro atrás do objeto), com um símbolo discreto da origem: círculo mágico, raios, chamas, cristais, folhas. Pontilhado só na passagem entre os anéis.
- **Cor do fundo pelo elemento ou pela origem** (convenção do gênero):

| Elemento ou origem | Fundo |
|---|---|
| Trevas, maldição, selo, algo do mal | roxo e violeta escuros, vazio, círculo mágico |
| Sagrado, luz, algo do bem | branco e dourado, raios saindo do centro |
| Fogo | vermelho e laranja, chamas |
| Gelo e água | azul claro e branco, cristais |
| Raio | amarelo e violeta, faíscas |
| Natureza e veneno | verde, folhas ou bolhas |
| Arcano, astral (Sol e Lua) | índigo do app com estrelas, Sol ou Lua |
| Comum, sem elemento | índigo liso do app |

- **Objeto no quadro:** grande, com contorno escuro de 1 pixel e uma **sombra projetada** de 1 pixel para baixo e para a direita. Pode sair pela moldura (uma corrente, a ponta de uma lâmina): dá a ideia de que continua.
- **Correntes e peças repetidas:** em 32 × 32 cabem **2 ou 3 elos**, não mais. Alterne o elo de **frente** (anel com furo que mostra o fundo) e o elo de **lado** (barra fina que passa pelos furos). Cada peça leva o próprio contorno, para não virar uma barra só.

---

## 4. Passo a passo

### Passo 1: monte a ficha visual

Com **imagem**, descreva o que vê. Com **texto**, organize o que foi dito. Mostre assim:

```
Tipo: retrato | ícone do personagem | ícone de item
Quem ou o quê: ...
Formas que identificam: ... (cabelo, rosto, corpo, silhueta do objeto)
Cores: ... (cabelo, olhos, pele, roupa, metal, detalhes)
Marcas e detalhes: ... (cicatrizes, runas, joias, desgaste)
Expressão ou pose: ...
Elemento de fundo ou aura: ... (ou "só a noite índigo")
Falta saber: ... (perguntas)
```

Se a referência for uma imagem com várias pessoas, pergunte qual é o personagem. Se a imagem tiver estilo muito diferente (foto, 3D, pintura), mantenha só a identidade: o estilo é sempre o da seção 2.

### Passo 2: pergunte o que faltar

Pergunte só o que muda o desenho: cores que não aparecem, partes cortadas na referência, o que um objeto faz (para escolher o brilho ou a aura). Nunca mais de cinco perguntas de uma vez.

### Passo 3: gere ou monte o pedido

- **Você gera imagens:** gere direto, na grade nativa do tipo (seção 3). Se o seu gerador só faz imagens grandes, peça a imagem já com a grade visível e aplique o ajuste da seção 5.
- **Você não gera imagens:** preencha o modelo da seção 6 e entregue num único bloco de código, pronto para colar. Os modelos estão em inglês porque as IAs de imagem seguem melhor o inglês; explique em português o que o pedido diz.

Gere **um retrato e um ícone** quando o pedido for "o personagem", e **só o ícone** quando for um item.

### Passo 4: confira e explique o envio

Confira com a lista da seção 7. Se algo falhar, gere de novo ou diga o que ajustar. No fim, explique o envio (seção 8).

---

## 5. Quando a IA de imagem não faz pixel art de verdade

Muitas IAs desenham "parecido com pixel art", com pixels de tamanhos diferentes e bordas borradas. Para virar pixel art de verdade:

1. **Reduza** a imagem para a grade nativa (64 × 64 no retrato, 32 × 32 no ícone) com o modo **vizinho mais próximo** (nearest neighbor), sem suavização.
2. **Reduza a paleta** para 32 cores (retrato) ou 16 (ícone), sem pontilhado automático.
3. **Limpe à mão** o que ficou sujo: contorno falhado, pixels soltos, olhos tortos. Editores gratuitos que servem: Aseprite, LibreSprite, Piskel ou o Pixel Editor do Lospec.
4. **Amplie** de volta com vizinho mais próximo, em múltiplo inteiro (×16 no retrato, ×4 no ícone). Nunca amplie com suavização.
5. Salve em **PNG**.

---

## 6. Modelos de pedido

Troque o que está entre `<>`. Mantenha o resto.

### 6.1 Retrato

```
Pixel art portrait, 16-bit JRPG dialogue portrait style with anime features, 64x64 pixel grid, crisp square pixels, 1-pixel dark navy outline (#0C0A1D), cel shading with 3-4 tones per material, limited palette of 32 colors, no anti-aliasing, no blur, no text.
Subject: <quem é, idade aparente, corpo>, bust shot with a large head (half the height) and shoulders, face in three-quarter view, centered so the face and hair fit inside a central circle.
Identity: <cabelo: formato e cor>, <olhos: cor e forma>, <pele: tom e marcas>, <roupa e acessórios>.
Expression and pose: <expressão>, <pose>.
Lighting: warm golden key light (#FFD27A, #F5A623) from one side, violet rim light (#8B6CFF, #C4B5FF) on the other side, small sparkle highlights in the eyes and on metal.
Background: deep indigo night, lighter behind the head (#5B44C9 center to #1E1645 edges), a few 1-pixel stars<, elemento do personagem em 2 tons lisos: aura, chamas, runas...>.
Final image 1024x1024, each pixel scaled 16x with nearest neighbor.
```

### 6.2 Ícone do personagem

```
Pixel art character icon, 16-bit JRPG style with anime features, 32x32 pixel grid, crisp square pixels, 1-pixel dark outline (#0C0A1D), 3 tones per material, limited palette of 16 colors, readable at 32x32, no anti-aliasing, no text.
Subject: head of <quem é>, <cabelo>, <olhos>, <pele e marcas>, <expressão>, filling the grid.
Lighting: golden key light from one side, violet rim light on the other.
Background: <transparent | flat indigo #211A46>.
Final image 128x128, each pixel scaled 4x with nearest neighbor.
```

### 6.3 Ícone de item

```
Pixel art item icon in a square frame, 16-bit JRPG skill and inventory icon style, 32x32 pixel grid, crisp square pixels, 1-pixel dark outline (#0C0A1D), 3 tones per material, limited palette of 16 colors, readable at 32x32, no anti-aliasing, no text.
Frame: 1-pixel dark border, 1-pixel bevel (light top-left, dark bottom-right), violet frame with small gold corners<, or a full gold frame for legendary or holy items>.
Background inside the frame: <cor do elemento ou da origem, seção 3.1>, 2-3 flat tones in rings, lighter behind the object, with a subtle <símbolo: magic circle, rays, flames, crystals>.
Object: <o objeto>, large, <material e cores>, <detalhe marcante: runas, gema, desgaste>, <diagonal from bottom-left to top-right | front view | three-quarter view>, may go past the frame edge, 1-pixel drop shadow on the background.
Lighting: golden highlight on the top-left edges, violet rim light on the bottom-right edges<, brilho mágico se o item tiver>.
Final image 128x128, each pixel scaled 4x with nearest neighbor.
```

---

## 7. Lista de conferência

- [ ] Pixels quadrados e do mesmo tamanho; nenhuma borda borrada.
- [ ] Contorno escuro de 1 pixel fechando as formas.
- [ ] Paleta curta (até 32 cores no retrato, 16 no ícone), com luz dourada de um lado e violeta do outro.
- [ ] O personagem é reconhecível pela referência: cabelo, olhos, pele, marcas, roupa.
- [ ] Retrato: rosto e cabelo dentro do círculo central; funciona em 72 px.
- [ ] Ícone: reconhecível em 32 × 32; item no quadro, com o fundo do elemento ou da origem.
- [ ] Sem texto, letras, moldura com texto ou marca d'água.
- [ ] Tamanho final: retrato 1024 × 1024; ícones 128 × 128; PNG.

---

## 8. Como enviar ao app

- **Retrato e ícone do personagem:** na ficha, o botão pequeno ao lado do nome (**Trocar ícone e retrato**). Envie o retrato no campo do retrato, com o tamanho de **1024**. Envie o ícone no campo do ícone e marque **pixel art**.
- **Ícone de item:** no item, toque na imagem e envie, marcando **pixel art**. Para deixar o ícone na biblioteca compartilhada, use a biblioteca de pixel art.
- Marcar **pixel art** faz o app reduzir a imagem sem suavizar, e ela fica nítida.

---

## 9. Exemplos

### 9.1 Retrato a partir de uma imagem

Referência: ilustração pintada de um jovem gritando de raiva, numa floresta escura. O ângulo e a pose da referência não precisam ser mantidos: o retrato usa o busto em três quartos do app.

```
Tipo: retrato (e ícone do personagem)
Quem ou o quê: jovem adulto, porte atlético, em fúria
Formas que identificam: cabelo preto, curto e muito espetado, em mechas grossas para cima e para os lados
Cores: cabelo preto azulado; olhos escuros; pele clara tomada de vermelho; casaco preto aberto
Marcas e detalhes: rachaduras e veias vermelhas no rosto, no pescoço e no peito; corrente negra presa ao pulso
Expressão ou pose: gritando, boca aberta, sobrancelhas franzidas, avançando para a frente
Elemento de fundo ou aura: aura amarela quente atrás da cabeça
Falta saber: cor dos olhos (castanhos ou pretos?); as rachaduras brilham ou são só marcas?
```

```
Pixel art portrait, 16-bit JRPG dialogue portrait style with anime features, 64x64 pixel grid, crisp square pixels, 1-pixel dark navy outline (#0C0A1D), cel shading with 3-4 tones per material, limited palette of 32 colors, no anti-aliasing, no blur, no text.
Subject: furious young man, athletic build, bust shot with a large head and shoulders, face in three-quarter view, centered so the face and hair fit inside a central circle.
Identity: short, very spiky messy black hair with thick strands pointing up and sideways, dark eyes under heavily furrowed brows, pale skin covered in glowing red cracks and veins on the face, neck and bare chest, open black coat, a black chain hanging from his wrist.
Expression and pose: screaming in rage, V-shaped furrowed brows, mouth wide open and wider at the bottom, upper teeth showing.
Lighting: warm golden key light (#FFD27A, #F5A623) from one side, violet rim light (#8B6CFF, #C4B5FF) on the other side, red glow (#E5486B) from the cracks.
Background: deep indigo night, lighter behind the head (#5B44C9 center to #1E1645 edges), a few 1-pixel stars, golden flame-like aura behind the head in two flat tones.
Final image 1024x1024, each pixel scaled 16x with nearest neighbor.
```

### 9.2 Ícone de item a partir de um texto

Referência: "Correntes negras com runas brancas, meio desgastadas, presas a grilhões nos pulsos; podem ser invocadas e desinvocadas. Representam o selo de sete criaturas."

```
Tipo: ícone de item
Quem ou o quê: um grilhão de pulso com um trecho de corrente
Formas que identificam: argola grossa do grilhão; dois ou três elos pesados saindo dele
Cores: ferro negro; runas brancas; desgaste em cinza
Marcas e detalhes: runas brancas gravadas no grilhão e nos elos, algumas apagadas; bordas lascadas
Expressão ou pose: grilhão em três quartos embaixo à esquerda, corrente subindo na diagonal e saindo pela moldura
Elemento de fundo ou aura: selo, algo do mal: vazio violeta com um círculo mágico de sete marcas (as sete criaturas seladas); brilho violeta fraco nas runas
Falta saber: nada
```

```
Pixel art item icon in a square frame, 16-bit JRPG skill and inventory icon style, 32x32 pixel grid, crisp square pixels, 1-pixel dark outline (#0C0A1D), 3 tones per material, limited palette of 16 colors, readable at 32x32, no anti-aliasing, no text.
Frame: 1-pixel dark border, 1-pixel bevel (light top-left, dark bottom-right), violet frame with small gold corners.
Background inside the frame: dark violet void in 3 flat tones, lighter behind the object, with a thin magic seal circle marked by seven small bright points.
Object: a black iron wrist shackle in three-quarter view at the bottom-left, with two or three heavy chain links rising diagonally and leaving the frame at the top-right, alternating front links (rings with a visible hole) and side links (thin bars), worn and chipped black metal, small white runes engraved on the shackle and the links, some runes faded, 1-pixel drop shadow on the background.
Lighting: golden highlight on the top-left edges, violet rim light on the bottom-right edges, faint violet glow (#8B6CFF) around the white runes.
Final image 128x128, each pixel scaled 4x with nearest neighbor.
```
