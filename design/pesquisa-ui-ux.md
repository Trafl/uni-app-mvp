# Pesquisa de UI/UX: direção visual cósmica para o UniPolaris

Pesquisa de 21/12/2026, para apoiar os itens visuais de [`plano/proximas-atualizacoes.md`](../plano/proximas-atualizacoes.md) (3 a 6, 8 e 9). Nada do app mudou.

**Como foi feita:** os links foram abertos e conferidos em 21/12/2026. Alguns sites bloqueiam acesso automatizado (gameuidatabase.com, Bundlephobia, pkg-size); nesses casos o link existe, mas o conteúdo não foi lido. Os tamanhos de bibliotecas foram **medidos aqui** (bundle pronto via esm.sh/jsDelivr, com `gzip -9`, sem tree-shaking): são o **teto**. Quando a documentação oficial cita um número menor com tree-shaking, os dois aparecem.

**Ponto de partida do app:** React + Vite PWA, uso principal no celular a 390 px; pixel art de JRPG de 16 bits (`IconePixel`, `pixelArte.ts`, `public/playbook-imagens.md`); paleta Sol (dourado) e Lua (violeta) em `src/ui/tokens.css`; duas eras (medieval e cósmica); modo sóbrio; CSS só com tokens. O E2E de desempenho (LCP da ficha) já está perto do limite de 2,5 s, então **nada novo pode pesar no carregamento inicial**.

---

## 1. Referências de UI de jogos

### Onde procurar

- **Game UI Database** ([gameuidatabase.com](https://www.gameuidatabase.com/)): mais de 55 mil capturas de 1.341 jogos, com filtro por tipo de tela (inventário, ficha de personagem, barra de vida). É a melhor fonte. Abrir no navegador (bloqueia robôs). Sobre a versão 2.0: [Game Developer](https://gamedeveloper.com/design/game-ui-database-relaunches-with-new-features-video-support-and-over-55-000-screenshots), [80.lv](https://80.lv/articles/game-ui-database-2-0-has-been-released).
- **Interface In Game** ([interfaceingame.com](https://interfaceingame.com/)): capturas e vídeos por jogo. Páginas úteis: [Hades](https://interfaceingame.com/games/hades/), [Slay the Spire](https://interfaceingame.com/games/slay-the-spire/), [Hollow Knight](https://interfaceingame.com/games/hollow-knight/), [Diablo IV](https://interfaceingame.com/games/diablo-iv/), [Diablo III](https://interfaceingame.com/games/diablo-iii/), [No Man's Sky](https://interfaceingame.com/games/no-mans-sky/), [Stellaris](https://interfaceingame.com/games/stellaris/), [Destiny 2](https://interfaceingame.com/games/destiny-2/), [FTL](https://interfaceingame.com/games/ftl-faster-than-light/), [Starfield](https://interfaceingame.com/games/starfield/).

### O que cada jogo ensina, aplicado à ficha

| Jogo | Padrão que vale levar | Como usar no UniPolaris |
|---|---|---|
| **Persona 5** | Paleta curta; cor forte reservada para HP e MP; estilo marcante só nos títulos. A própria Atlus conta que os menus eram ilegíveis no início e foram refeitos várias vezes ([Siliconera](https://www.siliconera.com/atlus-reveals-design-secrets-behind-persona-5s-distinctive-ui/), [PC Gamer](https://www.pcgamer.com/games/rpg/persona-series-director-says-atluss-flashy-menus-are-actually-really-annoying-to-design), [Kotaku](https://kotaku.com/-metaphor-refantazio-persona-5-menu-ui-hashino-1851667088)) | Saturação só nos recursos (Vida, Estamina, PM) e na energia; o resto em violeta escuro neutro |
| **Hades** | Molduras ornamentadas finas, ícones grandes, resposta visual a cada ação ([análise de feedback](https://medium.com/@Nat.Rowley/how-hades-creates-a-responsive-underworld-915715a7c2a)) | Toda mudança de valor responde: pulso curto, número que sobe |
| **Darkest Dungeon** | Card de personagem denso, barras finas empilhadas, fundo escuro e alto contraste | Cabeçalho da ficha compacto |
| **Baldur's Gate 3 / Disco Elysium** | Texto longo legível, cores por tipo de teste, detalhes aninhados | Habilidades e itens com chips coloridos por tipo; detalhe numa gaveta |
| **Slay the Spire** | Ícones enormes, número grande sobre o ícone, intenção sempre visível | Custo e efeito de habilidade como selo numérico grande |
| **Octopath Traveler (HD-2D)** | Pixel art nítida sobre fundo com profundidade, brilho e desfoque | Pixel nítido (`image-rendering: pixelated`, [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/image-rendering)) sobre céu com profundidade |
| **Dead Space** | Interface diegética: a HUD está no traje e nos hologramas do mundo ([GDC Vault](https://gdcvault.com/play/1018819/Crafting-Destruction-The-Evolution-of), [Game Developer](https://gamedeveloper.com/design/video-designing-i-dead-space-i-s-immersive-user-interface)) | Painel da Energia como "holograma": borda luminosa, brilho no lugar de sombra |
| **Outer Wilds** | HUD mínima, indicadores dentro do mundo ([Wayline](https://www.wayline.io/blog/diegetic-interfaces-game-design)) | Anotações e versões como "diário de bordo" |
| **No Man's Sky / Destiny 2 / Starfield** | Linhas de 1 px, cantos chanfrados, títulos em caixa alta espaçada, brilho colorido; a barra de vida do Destiny só aparece quando há dano ([devlog](https://danimtz.github.io/devpost/Healthbar)) | Cantos chanfrados com `clip-path`; títulos com `letter-spacing` |
| **FTL / Stellaris** | Muita informação pequena e legível, em pixel, organizada em módulos | Grade de atributos como "módulos de nave" |

### Padrões que funcionam

1. **Fundo rico, painel calmo.** O fundo é o universo; os painéis são quase opacos e nunca disputam com o texto.
2. **Uma cor por significado.** Vida, Estamina, PM e energia têm cor própria; o resto é neutro.
3. **A moldura é a identidade.** Moldura pixel em 9 partes (`border-image`) dá cara de jogo sem custo.
4. **Dois níveis de tipografia.** Fonte de efeito só em títulos e números grandes; corpo legível, 16 px ou mais.
5. **Número grande, rótulo pequeno.**

---

## 2. HUD e barras de recurso

### Barra fantasma (rastro de dano)

A barra real cai na hora; uma camada mais clara fica para trás e alcança depois de um atraso, mostrando quanto se perdeu. Na cura é o contrário. Referências: [Abratabia: health bars](https://www.abratabia.com/game-ui-design/health-bars-indicators.php), [barra atrasada no UE5](https://dennolouis.github.io/mycode/CustomizableDelayedHealthBar.html).

Em CSS puro, animando só `transform` (o navegador compõe na GPU, sem recalcular a página):

```css
.barra__fantasma { transform: scaleX(var(--fantasma)); transform-origin: left; transition: transform .6s ease-out .35s; }
.barra__valor    { transform: scaleX(var(--valor));    transform-origin: left; transition: transform .12s; }
@media (prefers-reduced-motion: reduce) { .barra__fantasma, .barra__valor { transition: none; } }
```

No anel atual (`AnelRecurso.tsx`), o mesmo efeito sai com dois círculos e `stroke-dashoffset`.

### Líquido (orbes de Vida e Mana)

Referência visual: os orbes de [Diablo IV](https://interfaceingame.com/games/diablo-iv/) ([shader de orbe, 80.lv](https://80.lv/articles/diablo-style-health-orb-shader-made-with-unreal-engine-5)). Técnicas para web, da mais barata para a mais cara:

1. **Gradiente com variável CSS** controlando o nível ([CodePen](https://codepen.io/Semali/pen/qBxwMVJ)). Sem onda.
2. **Onda SVG em loop** (recomendada): um `<path>` de onda com o dobro da largura, que anda com `transform: translateX` e é recortado por um `clipPath` (círculo para o anel, retângulo para barra). Melhor custo e benefício. Exemplos: [Chillwave](https://varun.ca/chillwave), [fill-water-animation](https://github.com/coiger/fill-water-animation), [Smashing Magazine](https://www.smashingmagazine.com/2019/01/html5-svg-fill-animation-css3-vanilla-javascript), [coleção de ondas CSS](https://freefrontend.com/css-waves/).
3. **`mask-image` com onda** que se desloca ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/mask-image)). Barata, e uma máscara de onda em pixel combina com o estilo do app.
4. **Filtro SVG "goo"** (`feGaussianBlur` + `feColorMatrix`): orgânico, mas **caro no celular**. Evitar.
5. **Canvas ou shader** (OGL, Pixi): só se um orbe for a peça central de uma tela.

**Para o UniPolaris:** onda SVG (2) dentro do anel atual, com duas ondas sobrepostas em velocidades diferentes (dá profundidade), a altura mudando com transição e a barra fantasma por trás. Ondas param fora da tela (IntersectionObserver), com "reduzir movimento" e no modo sóbrio. Detalhe de pixel art: a onda pode ser desenhada em degraus de 2 px para parecer pixel.

---

## 3. Céu estrelado e parallax

### Técnicas

1. **CSS com `box-shadow`:** 3 camadas (estrelas de 1, 2 e 3 px) com centenas de sombras geradas por script, cada camada andando numa velocidade ([CodePen clássico](https://codepen.io/saransh/pen/BKJun), [variante](https://codepen.io/d3vsh4/pen/LMYLYp), [Sass atualizado](https://codepen.io/ArneSava/pen/BaWxOaR)). Sem JS, mas o primeiro desenho é caro e camadas grandes gastam memória de GPU no celular.
2. **Imagem pequena repetível por camada** (recomendada para o app): 3 PNG/WebP de 256 a 512 px, sem padrão visível ao repetir (estrelas espalhadas sem grade), com `background-repeat` e deslocamento por `transform`. Gerar por script em Python, como `gera_eras.py` e `gera_galaxia.py` já fazem, na paleta dos tokens. Leve, determinística, e combina com a arte gerada do projeto.
3. **Canvas 2D:** pré-desenhar cada camada uma vez num canvas fora da tela e, a cada quadro, só `drawImage` com deslocamento. Cintilar só 5 a 10% das estrelas. Bom para cintilação "viva".
4. **WebGL** (OGL, Pixi) para nebulosa procedural com ruído: bonito, mas custa bateria e bundle. Uma imagem de nebulosa parada com camadas de estrelas por cima resolve quase tudo.

### Por que o céu atual parece "artificial"

O `.shell` (`src/ui/Shell.css:4-12`) desenha 5 pontinhos com `radial-gradient` repetidos a cada 300 × 220 px. O olho encontra a grade em segundos. Falta também **profundidade**: todas as estrelas têm o mesmo tamanho, a mesma cor e a mesma camada. O universo "imenso" pede três distâncias (muitas estrelas pequenas e frias ao fundo, poucas grandes e quentes na frente), variação de cor (branco, azulado, dourado), uma nebulosa grande e difusa, e um movimento muito lento.

### Desempenho no celular

- **Limitar o `devicePixelRatio`** a 2 (ou 1,5 para fundo). Um canvas em DPR 3 tem 9 vezes os pixels de um em DPR 1 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio)). Para pixel art, desenhar pequeno e ampliar com `image-rendering: pixelated` é mais barato e mais fiel ao estilo.
- **Fundo a 30 quadros por segundo** ou menos (`requestAnimationFrame` pulando quadros).
- **Pausar com a aba oculta** (`visibilitychange`, [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)) e **fora da tela** (IntersectionObserver).
- **OffscreenCanvas num Worker** tira o desenho da thread do React ([web.dev](https://web.dev/articles/offscreen-canvas)); manter alternativa na thread principal.
- **Um fundo global só**, montado fora das abas. Cada aba muda apenas variáveis CSS (cor, imagem), sem recriar nada.
- **Carregar as imagens por aba sob demanda**, fora do carregamento inicial, e guardá-las no cache do service worker (`src/sw.js`).
- Com "reduzir movimento": um quadro parado, sem iniciar o laço.

---

## 4. Bibliotecas de animação (React + Vite)

Versões e licenças conferidas no `package.json` de cada uma (dez/2026). "Medido" = lib inteira, min + gzip, sem tree-shaking.

| Biblioteca | Versão / licença | Tamanho | No celular, para este app |
|---|---|---|---|
| **Motion** (ex-Framer Motion), `motion/react` | 15.x / MIT | Oficial: completo ≈ 34 KB; `LazyMotion` + `m` ≈ **5 KB** no início, o resto carregado depois; `useAnimate` mini ≈ 2,3 KB ([redução de bundle](https://motion.dev/docs/react-reduce-bundle-size), [LazyMotion](https://motion.dev/docs/react-lazy-motion)) | Idiomático em React; entrada e saída de painéis e gavetas (`AnimatePresence`), molas para números e barras; respeita a preferência do sistema com `MotionConfig reducedMotion="user"` ([doc](https://motion.dev/docs/react-use-reduced-motion)). Usar sempre com `LazyMotion strict` |
| **react-spring** (`@react-spring/web`) | 10.x / MIT | medido ≈ 21 KB | Molas boas para números; menos prático para entrada e saída |
| **GSAP** | 3.15 / licença própria gratuita, inclusive comercial e plugins, desde 30/04/2025 ([anúncio](https://webflow.com/blog/gsap-becomes-free), [licença](https://gsap.com/community/standard-license/)) | core medido ≈ 28 KB | Linhas do tempo poderosas, MorphSVG grátis, `gsap.matchMedia()` para reduzir movimento. Imperativo em React; licença não é de código aberto |
| **anime.js** | 5.x / MIT ([site](https://animejs.com/)) | inteiro medido ≈ 48 KB (módulos soltos bem menores) | Leve se importar só o que usa; não é feito para React |
| **Lottie / dotLottie** | MIT | lottie-web ≈ 76 KB; dotLottie com WASM ≈ 490 KB gzip | Para animações vindas do After Effects. **Não combina** com pixel art e pesa |
| **Rive** (`@rive-app/react-canvas`) | MIT (runtime) | canvas-lite ≈ 222 KB brotli ([tamanhos](https://rive.app/docs/runtimes/runtime-sizes.md)) | Ótimo para personagem interativo; exagero para fichas |
| **tsParticles** (`@tsparticles/slim`) | 4.x / MIT ([site](https://particles.js.org/)) | medido ≈ 47 KB | Estrelas configuráveis sem código; um canvas próprio de ~100 linhas faz o mesmo mais leve |
| **PixiJS** | 8.x / MIT | medido ≈ 257 KB | Renderizador 2D de sprites; pesado para fundo decorativo |
| **three.js + react-three-fiber** | MIT | ≈ 92 KB + 60 KB | Galáxia 3D de verdade; maior custo de bateria. Só numa tela própria, carregada sob demanda |
| **OGL** | 1.0 / Unlicense ([GitHub](https://github.com/oframe/ogl)) | medido ≈ 39 KB, tree-shakable | WebGL mínimo para **um** shader (nebulosa ou orbe); GLSL na mão |
| **View Transitions API** (nativa) | — | **0 KB** | Mesma página virou Baseline em out/2025 (Chrome 111, Safari 18, Firefox 144) ([web.dev](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available), [Chrome](https://developer.chrome.com/docs/web-platform/view-transitions)). Ideal para trocar de aba e trocar o fundo; navegador antigo só pula a animação |
| **AutoAnimate** (`@formkit/auto-animate`) | MIT ([site](https://auto-animate.formkit.com/)) | medido ≈ 4,4 KB | Um hook anima adicionar, remover e reordenar em listas (itens, armazém); respeita reduzir movimento |

### Recomendação

1. **Base: sem biblioteca nova.** O app já anima a galáxia só com CSS, e os pedidos (órbitas, ondas, céu, barra fantasma) cabem em **CSS + SVG** animando `transform` e `opacity`. Custo zero no bundle, e o `prefers-reduced-motion` e o modo sóbrio ficam no próprio CSS, como na F16.1.
2. **Troca de aba e de fundo: View Transitions API** (0 KB), com degradação limpa.
3. **Listas (apagar item, arquivar PC): AutoAnimate** (≈ 4 KB), se quisermos que o item saia da lista suavemente.
4. **Se um dia precisar de gestos e molas** (arrastar gaveta, painel que segue o dedo): **Motion com `LazyMotion` + `m`** (≈ 5 KB iniciais). Não é necessário para os pedidos atuais.
5. **Céu "vivo" com cintilação:** canvas 2D próprio, sem lib, carregado depois da primeira pintura.
6. **Evitar no bundle principal:** Pixi, three, Rive, Lottie/dotLottie, tsParticles. OGL só se o dono quiser nebulosa procedural, e carregado sob demanda.

---

## 5. Imagens de fundo com licença conferida

**Nenhuma imagem foi baixada nesta tarefa.** Motivo: a escolha do estilo dos fundos (pixel art × pintura/foto) e se eles seguem a era ainda é decisão do dono (item 6 do plano). Ao baixar, anotar fonte, autor, licença e data num `design/imagens/CREDITOS.md` e numa tela "Créditos" no Sistema, e salvar um print da página da licença (no OpenGameArt o autor pode mudar a licença depois).

| # | Imagem ou pack | Licença (conferida na página) | Para qual aba |
|---|---|---|---|
| 1 | **Seamless Space Backgrounds**, Screaming Brain Studios ([itch.io](https://screamingbrainstudios.itch.io/seamless-space-backgrounds)): 64 PNG repetíveis (512 e 1024), nebulosas e campos de estrelas | **CC0 1.0**, uso comercial livre | Céu estrelado geral; cor por aba |
| 2 | **Space Background**, ansimuz ([OpenGameArt](https://opengameart.org/node/38256)): pixel art em camadas para parallax | **CC0** | Céu em parallax pixel art (era cósmica) |
| 3 | **Space Background Objects Set** ([OpenGameArt](https://opengameart.org/node/95774)): planetas e luas em pixel | **CC0** | Energia; ícone do app |
| 4 | **Space Backgrounds**, Rawdanitsu ([OpenGameArt](https://opengameart.org/content/space-backgrounds)) e [Space Background 01](https://opengameart.org/content/space-background-01) | **CC0** | Tela de entrada; pode ser pixelizado |
| 5 | **Kenney**: [Planets](https://kenney.nl/assets/planets), [Pixel UI Pack](https://kenney.nl/assets/pixel-ui-pack), [UI Pack Sci-Fi](https://kenney.nl/assets/ui-pack-sci-fi) | **CC0** | Molduras em 9 partes para painéis e botões |
| 6 | **Void – Environment Pack**, Foozle ([itch.io](https://foozlecc.itch.io/void-environment-pack)) | **CC0**, atribuição não obrigatória | Camadas espaciais alternativas (conferir o visual) |
| 7 | **Free Castle Interior Pixel Backgrounds**, CraftPix ([itch.io](https://free-game-assets.itch.io/free-castle-interior-pixel-game-backgrounds)): 4 fundos 576 × 324 em camadas | **Licença Freebie da CraftPix** ([termos](https://craftpix.net/file-licenses/)): uso pessoal e comercial, pode modificar; **não pode redistribuir os arquivos-fonte** | Armazém e Itens (sala do castelo), era medieval |
| 8 | **Medieval Armor (Pixel-Art)** ([OpenGameArt](https://opengameart.org/content/medieval-armor-pixel-art)) | **CC0** | Armazém: armaduras sobre o fundo 7 |
| 9 | **Mansion demo**, edomin ([OpenGameArt](https://opengameart.org/content/mansion-demo)): estante, armário, armas, baú | **CC0** | Armazém: baús e prateleiras |
| 10 | **Webb: "Cosmic Cliffs"** ([weic2205a](https://esawebb.org/images/weic2205a/)) e **Pilares da Criação** ([weic2216b](https://esawebb.org/images/weic2216b/)) | **CC BY 4.0** ([regras](https://esawebb.org/copyright/)): crédito visível "NASA, ESA, CSA, and STScI" (os Pilares citam também J. DePasquale, A. Koekemoer e A. Pagan); se alterar além de recortar ou reduzir (pixelizar, mudar cor), dizer isso depois do crédito; sem os logos | Céu da era cósmica, tela de entrada, Energia |
| 11 | **Pixel Space Background Generator**, Deep-Fold ([itch.io](https://deep-fold.itch.io/space-background-generator), código [MIT](https://github.com/Deep-Fold/PixelSpace)) | Imagens geradas podem ser usadas em projetos; crédito apreciado; **não distribuir as imagens soltas nem em pack** | Gerar céus pixel sob medida, na paleta dos tokens |

**Regras gerais:**
- **NASA:** em geral sem direitos autorais nos EUA, mas logos e insígnias são protegidos, não pode sugerir apoio da NASA, e material de terceiros no site tem dono próprio ([diretrizes](https://www.nasa.gov/nasa-brand-center/images-and-media/)).
- **ESA (esa.int):** só é livre quando a imagem diz CC BY-SA 3.0 IGO; o resto proíbe uso comercial ([aviso](https://www.esa.int/ESA_Multimedia/Copyright_Notice_Images)). Preferir esawebb.org (CC BY 4.0).
- **Unsplash:** uso grátis inclusive comercial, sem atribuição obrigatória, mas não pode revender a imagem sem modificação ([licença](https://unsplash.com/license)).
- **Montagem do Armazém:** como nenhum pack tem "sala cheia de armaduras e baús" pronta, a proposta é compor o fundo 7 com os objetos 8 e 9 (ou gerar por script, como as eras). Se o gerador do Gemini voltar a funcionar com chave paga, ele também serve, seguindo o `playbook-imagens.md`.

**Mistura de estilos:** foto do Webb e pixel art lado a lado tendem a brigar. Escolher um caminho: **pixel art em tudo** (1 a 3, 5 a 9, 11) ou **pintura/foto no céu** (10, ou 1 e 4) com a interface em pixel por cima.

---

## 6. Acessibilidade, contraste e bateria

- **Reduzir movimento:** com `prefers-reduced-motion: reduce`, sem parallax, ondas nem cintilação; só fades curtos (até 150 ms) ou nada ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [web.dev](https://web.dev/articles/prefers-reduced-motion)). A WCAG 2.3.3 pede que animações disparadas por interação possam ser desligadas ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)), e a 2.2.2 pede pausa para movimento que dura mais de 5 s ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). O modo sóbrio já cobre isso; vale um controle "Animações do fundo" em Sistema > Aparência para quem quer o visual sem movimento.
- **Contraste sobre imagem:** 4,5:1 para texto normal e 3:1 para texto grande e componentes ([W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)), medido contra o **pixel mais claro** atrás do texto. Soluções, em ordem:
  1. Painéis com fundo quase opaco (token de superfície, ex. `--noite-950` a 82%).
  2. Véu em degradê (scrim) sobre a imagem onde há texto.
  3. Escurecer a própria imagem ao gerá-la, em vez de desfocar ao vivo.
  4. `backdrop-filter: blur()` só com moderação: é caro no Android médio.
  5. Nunca texto fino direto sobre a nebulosa.
- **Bateria:** fundo a 30 quadros ou menos, pausa com aba oculta e fora da tela, DPR limitado, nada de shader no bundle principal. `prefers-reduced-data` e a API de bateria têm suporte fraco: não depender delas.
- **Cor nunca sozinha:** Vida, Estamina e PM sempre com número; a ameaça com texto.
- **Toque:** alvos de 44 px ou mais, inclusive ícones pixel (área maior com padding).

---

## 7. Proposta de direção visual: "observatório estelar"

Uma mistura de dois mundos, que o app já tem (Sol e Lua, eras medieval e cósmica): **a interface é um instrumento antigo de observar o céu**, com latão dourado e vidro violeta, e o fundo é o universo de verdade, imenso e vivo.

1. **O fundo é o universo; os painéis são o instrumento.** Céu em três profundidades (muitas estrelas pequenas e frias longe, poucas grandes e quentes perto), uma nebulosa grande e difusa, movimento quase imperceptível. Os painéis ficam quase opacos, com moldura fina de 1 px e cantos com joia, como hoje, mas com **brilho** (luz dourada ou violeta) no lugar de sombra preta.
2. **A cor é significado.** Base neutra em violeta escuro; dourado (Sol) para ação e destaque; violeta claro (Lua) para o místico e a energia; vermelho só para Vida e perigo; azul do PM vira token. Sem cores fixas fora dos tokens.
3. **Pixel nítido, texto legível.** Pixel art em ícones, molduras, ilustrações e números grandes, sempre em escala inteira e `pixelated`. Corpo de texto sem efeito, 16 px ou mais.
4. **Tudo responde, nada distrai.** Cada mudança de valor tem resposta curta (onda que sobe, rastro de dano, planeta que entra), em menos de 600 ms. O que se mexe sozinho (céu, galáxia, órbitas, líquido) é lento, para quando não está na tela, e desliga com "reduzir movimento" e no modo sóbrio.
5. **Cada aba é um lugar.** Um fundo global que muda por aba (céu na ficha, sala de armas no armazém, biblioteca nos conhecimentos), trocado com um fade, sempre com véu para o texto.

### Recomendações em ordem

| Prioridade | O quê | Item do plano |
|---|---|---|
| Alta, barato | Tokens de superfície e véu; trocar as ~190 cores fixas por tokens; conferir contraste 4,5:1 no pior trecho de cada fundo | 3 |
| Alta | Céu em três camadas geradas por script (substitui os 5 pontinhos repetidos); depois, cintilação em canvas carregado sob demanda | 6 |
| Alta | Líquido no anel de recurso (onda SVG + barra fantasma), só CSS/SVG | 5 |
| Média | Órbitas com planetas girando e galáxia mais viva, só CSS | 4 |
| Média | Fundos por aba com `data-destino`, View Transitions na troca e cache no service worker | 6 |
| Média | `CampoMarkdown` "ver e tocar para editar", sem lib | 8 |
| Baixa | AutoAnimate nas listas de itens e fichas; controle "Animações do fundo" | 13, 2 |
| Futuro | Nebulosa procedural com OGL, só se o dono quiser e carregada sob demanda | 6 |

## Decisões que precisam do dono

1. Aprova a direção "observatório estelar"?
2. Fundos em **pixel art** ou **pintura/foto** (Webb)? E seguem a era (medieval × cósmica)?
3. Aceita só CSS/SVG como base, sem lib de animação nova por enquanto?
4. Quer o controle "Animações do fundo" além do modo sóbrio?
5. Posso baixar os packs CC0 escolhidos e criar o arquivo de créditos na tarefa de fundos?

## Pontos não conferidos

- O clima visual do pack de castelo da CraftPix e do pack Void da Foozle não foi conferido em tela; abrir as páginas antes de escolher.
- Os tamanhos do Bundlephobia não foram lidos (bloqueio anti-robô); os números acima são medições próprias, sempre o teto.
- O tamanho "modular" do anime.js vem de fonte de terceiros, não conferida.
