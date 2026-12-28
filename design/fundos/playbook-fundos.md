# Playbook: cenas de fundo em pixel art do UniPolaris

Este playbook é para o dono do app gerar as **cenas de fundo** das abas numa IA de imagem. Cada cena é um desenho pequeno que fica no alto da aba, à direita do título, e outro que fica no fim da página.

O caminho de cada cena:

1. Copie o pedido da seção 4 e cole na IA. **Um pedido por vez:** cada um gera uma imagem, o que cabe no limite diário das IAs gratuitas.
2. Confira o resultado com a lista da seção 5.
3. Rode o script de ajuste (seção 6). Ele põe a imagem na grade de pixel e nas cores do app.
4. Abra a aba no app e veja. Se não gostar, gere de novo e rode o script outra vez.

A ordem combinada: primeiro **Itens, era medieval**, para validar o caminho inteiro; depois as outras abas; por fim a era cósmica.

---

## 1. Como a cena aparece no app

| Peça | Grade de pixel | Onde fica | Na tela |
|---|---|---|---|
| **topo** | 200 × 64 | Faixa no alto da aba, encostada à direita | 400 × 128 no celular e no tablet; 600 × 192 no computador |
| **canto** | 80 × 56 | Fim da página: no meio no celular, à direita nas telas maiores | 160 × 112 no celular, bem fraca; 240 × 168 no computador, inteira |

- **O título da aba fica à esquerda, no pé da faixa.** O app apaga a arte ali, para o texto continuar legível. No celular, só a metade direita do desenho aparece inteira: **o objeto principal fica no centro e à direita.**
- **O céu aparece atrás.** Por isso o fundo da imagem é liso: o script tira essa cor, e as estrelas do app entram no lugar.
- **As duas peças rolam com a página** e nunca passam atrás do conteúdo.
- **Era sem cena usa a da outra.** Com a cena medieval pronta e a cósmica não, as duas eras mostram a medieval. Aba sem nenhuma cena mostra só o céu e, na era cósmica, os planetas.
- **A peça de canto é opcional.** Sem ela, o fim da página fica só com o céu.
- **No Chat só existe a faixa:** a conversa ocupa o resto da tela.
- **Ficha, Fichas e Sistema não têm cena,** só o céu. Lore e Guia dividem a mesma.

---

## 2. O estilo

- **Pixel art de 16 bits,** com pixels quadrados e do mesmo tamanho, contorno escuro e sombra em blocos. Sem borrado e sem degradê liso.
- **Luz:** um brilho dourado que sai do próprio objeto (vela, tesouro, fogo, tela acesa) e um contorno de luz violeta.
- **Poucos objetos, grandes.** Com 64 pixels de altura, um objeto principal e dois ou três pequenos bastam. Detalhe fino some.
- **Tudo apoiado no mesmo chão,** na parte de baixo do desenho. Nada flutuando no alto, menos o que brilha ou voa de verdade.
- **Sem texto, letras, números, moldura, logotipo, marca d'água nem pessoas.**
- **Desenho próprio:** não peça "no estilo de" um jogo ou artista, nem copie as imagens de referência.

### Cores

O script troca cada cor pela mais próxima da paleta do app. Pedir as cores certas evita surpresa:

| Papel | Cores |
|---|---|
| **Fundo liso** (obrigatório) | `#0C0A1D` |
| Noite e pedra | `#161233`, `#211A46`, `#2A1F55`, `#3B2C7A` |
| Lua: magia, cristal, luz fria | `#5A3FC2`, `#8B6CFF`, `#C4B5FF`, `#E6DDFF` |
| Sol: ouro, fogo, luz quente | `#B8560F`, `#F5A623`, `#FFD27A`, `#FFE7A8` |
| Madeira e couro | `#2B1408`, `#5E2F10`, `#8A4B1F`, `#C27A3A` |
| Azul | `#12265C`, `#4A78D6`, `#74A8FF` |
| Ciano (era cósmica) | `#0E3A4A`, `#1B7F8C`, `#3CC6C9`, `#A8F0EA` |
| Vermelho e verde, só em detalhe | `#A62443`, `#E5486B`, `#3F9A55`, `#7BD389` |

---

## 3. Modelo de pedido

Os pedidos estão em inglês porque as IAs de imagem seguem melhor. Só o texto entre `<>` muda de uma cena para outra; a seção 4 traz esse texto pronto.

### 3.1 Peça **topo**

```
Pixel art scene for the top banner of a fantasy game menu, 16-bit JRPG style, wide composition about 3 times wider than tall. Coarse pixel grid: the whole drawing is about 200 pixels wide and 64 pixels tall, crisp square pixels all the same size, 1-pixel dark outline, 3 flat tones per material, no blur, no smooth gradients, no anti-aliasing.
Scene: <cena>
Layout: the main object sits in the center-right, large; the left third is almost empty, with only the floor line or tiny details; everything stands on the same ground line at the bottom of the drawing.
Light: warm golden glow (#F5A623, #FFD27A) coming from the objects themselves, violet rim light (#8B6CFF).
Colors: deep indigo and violet (#161233, #211A46, #2A1F55, #3B2C7A), moon violet (#8B6CFF, #C4B5FF), sun gold (#B8560F, #F5A623, #FFD27A)<cores extras>.
Background: one single flat color, exactly #0C0A1D, everywhere around the drawing, with empty margins on the four sides. No sky, no stars, no wall, no frame.
No text, no letters, no numbers, no logo, no watermark, no people.
```

### 3.2 Peça **canto**

```
Small pixel art prop group for the bottom corner of a fantasy game menu, 16-bit JRPG style. Coarse pixel grid: the whole drawing is about 80 pixels wide and 56 pixels tall, crisp square pixels all the same size, 1-pixel dark outline, 3 flat tones per material, no blur, no smooth gradients, no anti-aliasing.
Objects: <objetos>, grouped together on the same ground line.
Light: warm golden glow from the objects themselves, violet rim light (#8B6CFF).
Colors: deep indigo and violet, moon violet (#8B6CFF, #C4B5FF), sun gold (#F5A623, #FFD27A)<cores extras>.
Background: one single flat color, exactly #0C0A1D, everywhere around the drawing, with empty margins on the four sides. No sky, no stars, no wall, no frame.
No text, no letters, no numbers, no logo, no watermark, no people.
```

---

## 4. As cenas

Troque `<cena>` ou `<objetos>` pelo texto da tabela. Onde houver, acrescente as cores extras.

### 4.1 Era medieval

| Aba | Nome no script | `<cena>` do topo | `<objetos>` do canto | Cores extras |
|---|---|---|---|---|
| **Itens** | `itens` | `an open wooden treasure chest with iron bands, full of gold coins and glowing from inside, with two lit candles on its left and tall violet crystals and a small red potion on its right, on a stone floor` | `three tall violet crystals, a lit candle and a few gold coins` | `, wood brown (#5E2F10, #8A4B1F, #C27A3A)` |
| **Armazém** | `armazem` | `a castle storeroom: a suit of armor on a stand in the center-right, a shield and two swords leaning on a barrel, stacked wooden crates and a closed chest, lit by one lantern` | `two stacked wooden crates, a barrel and a lit lantern` | `, wood brown (#5E2F10, #8A4B1F, #C27A3A)` |
| **Conhecimentos** | `conhecimentos` | `a tall wooden bookshelf full of old books and scrolls, a brass spyglass on a tripod beside it and a small desk with an open glowing book` | `a pile of old books, a rolled scroll and a lit candle` | `, wood brown (#5E2F10, #8A4B1F, #C27A3A)` |
| **Chat** | `chat` | `a campfire with bright flames at the center-right, two logs to sit on around it, a kettle hanging over the fire and a small tent behind` | não tem | `, wood brown (#5E2F10, #8A4B1F, #C27A3A)` |
| **Relações** | `relacoes` | `a constellation: seven bright four-pointed stars of different sizes joined by thin golden lines, forming a rising curve, with a small crescent moon at the right end` | `three four-pointed stars joined by thin golden lines` | nenhuma |
| **Anotações** | `anotacoes` | `a wooden writing desk seen from the front, with an open parchment map, a feather quill in an ink pot, a lit candle and a small stack of papers` | `a feather quill in an ink pot, a folded parchment and a lit candle` | `, wood brown (#5E2F10, #8A4B1F, #C27A3A)` |
| **Personagens** | `personagens` | `two tall heraldic banners hanging from golden poles, the left one violet with a silver crescent moon, the right one orange with a golden sun, with a small brazier burning between them` | `two small crossed pennants, one violet with a crescent moon and one orange with a sun` | nenhuma |
| **Lore e Guia** | `lore` | `a large antique globe on a golden stand at the center-right, an old unrolled map on a low table beside it, a brass compass and a lit candle` | `a small globe on a golden stand and a rolled map` | `, wood brown (#5E2F10, #8A4B1F, #C27A3A), blue (#4A78D6, #74A8FF)` |

### 4.2 Era cósmica

Use os mesmos modelos, trocando "fantasy game menu" por `space fantasy game menu`. Em **todas**, acrescente às cores: `, cyan (#1B7F8C, #3CC6C9, #A8F0EA)`.

| Aba | Nome no script | `<cena>` do topo | `<objetos>` do canto |
|---|---|---|---|
| **Itens** | `itens` | `a spaceship cargo bay floor with one large open container glowing gold from inside, smaller containers with cyan light strips and a floating violet crystal in a glass tube` | `two small cargo containers with cyan light strips and a violet crystal` |
| **Armazém** | `armazem` | `a spaceship storage room: a space suit on a stand in the center-right, a row of lockers with cyan lights, stacked containers and a robotic arm holding a box` | `a space helmet on top of a container with cyan lights` |
| **Conhecimentos** | `conhecimentos` | `a small observatory with an open dome and a large golden telescope pointing up to the left, and a console with a glowing cyan screen without text` | `a small golden telescope on a tripod` |
| **Chat** | `chat` | `a round holographic table projecting a small cyan planet above it, with two chairs and an antenna dish on the right` | não tem |
| **Relações** | `relacoes` | não precisa: usa a medieval | não precisa |
| **Anotações** | `anotacoes` | `a pilot desk with an open logbook glowing violet, a floating stylus, a small lamp and a mug` | `a closed logbook with a glowing violet clasp and a stylus` |
| **Personagens** | `personagens` | não precisa: usa a medieval | não precisa |
| **Lore e Guia** | `lore` | `a holographic star map over a low console: a small golden sun with four orbiting planets on thin cyan rings` | `a small armillary sphere of golden rings with a cyan core` |

---

## 5. Lista de conferência

- [ ] O fundo é liso, de uma cor só, bem escuro. Sem céu, estrela solta, parede ou sombra no chão além do desenho.
- [ ] Sobra uma margem vazia nos quatro lados. Se o desenho encostar na borda, o script esfuma ali.
- [ ] O objeto principal está no centro ou à direita, grande e fácil de reconhecer.
- [ ] Nada importante no terço da esquerda da peça de topo.
- [ ] Não há texto, assinatura, marca d'água nem pessoas.
- [ ] Os pixels são grandes. Um pouco de borrado ou de tamanho irregular o script conserta; foto e pintura lisa, não.

Se a IA insistir num fundo com cenário, repita no pedido: `isolated objects on a flat solid #0C0A1D background, nothing else`.

---

## 6. Ajustar e pôr no app

Salve a imagem (PNG, JPG ou WebP) em qualquer pasta e, na pasta do projeto, rode:

```
node design/fundos/ajusta_cena.mjs caminho/da/imagem.png itens medieval topo --previa previa-cenas
```

Na ordem: a imagem, o nome da cena, a era (`medieval` ou `cosmico`) e a peça (`topo` ou `canto`).

O script:

1. tira o fundo liso;
2. recorta o desenho e o encaixa na grade da peça, apoiado no chão;
3. reduz cada quadrado da grade à cor mais comum dentro dele e troca pela mais próxima da paleta do app;
4. esfuma em pontilhado a borda que tiver sido cortada pelo quadro da imagem;
5. grava o WebP, sem perda, em `src/ui/cenas/` e recusa o que passar de 60 KB.

Com `--previa`, ele grava também um PNG ampliado, sobre a cor de fundo do app, na pasta indicada. Essa pasta é só para conferir: não entra no repositório.

**Não há código a mudar.** O app acha a cena pelo nome do arquivo (`itens-medieval-topo.webp`). Para tirar uma cena, apague o arquivo. Para ver, rode `npm run dev` e abra a aba na era certa, no celular e no computador.

| O script disse | O que fazer |
|---|---|
| "o fundo da imagem não é #0C0A1D" | Veja a prévia. Se não sobrou mancha em volta do desenho, está bom. |
| "a imagem parece ser só fundo" | O desenho é escuro demais. Peça mais luz nos objetos. |
| Poucas cores, desenho confuso | Os objetos estão pequenos. Peça menos coisas e maiores. |

---

## 7. O que conferir na aba

- O título continua fácil de ler, no celular e no computador.
- O desenho se mistura ao céu: sem retângulo em volta.
- A troca de era mostra a cena certa.
- No **Modo sóbrio**, nada aparece.
