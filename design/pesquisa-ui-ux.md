# Pesquisa de UI/UX: direção visual cósmica para o UniPolaris

Pesquisa de 21/12/2026, para apoiar os itens visuais de [`plano/proximas-atualizacoes.md`](../plano/proximas-atualizacoes.md) (3 a 6, 8 e 9). Nada do app mudou.

**Revisada no mesmo dia com as respostas do dono.** A direção visual foi aprovada, em pixel art, com o exemplo dele como referência (seções 7 e 8). O líquido fica no anel (seção 2). Os planetas da Energia giram, e cada PC escolhe até 3 cores de energia para a sua galáxia (seção 9). As cenas de fundo são geradas pelo dono numa IA gratuita, seguindo um playbook, e podem mudar com a era (seção 8). O markdown segue o padrão do Obsidian, com um botão para editar e outro para visualizar ([ajuda do Obsidian](https://help.obsidian.md/edit-and-read)).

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

**Para o UniPolaris (decidido pelo dono: líquido, mantendo o anel):** onda SVG (2) dentro do anel atual, recortada por um [`clipPath`](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/clipPath) redondo, com duas ondas sobrepostas em velocidades diferentes (dá profundidade), a altura mudando com transição e a marca do nível anterior por trás (o mesmo princípio da barra fantasma). Ondas param fora da tela (IntersectionObserver), com "reduzir movimento" e no modo sóbrio. Detalhe de pixel art: a onda pode ser desenhada em degraus de 2 px para parecer pixel.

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

**Nenhuma imagem foi baixada nesta tarefa.** O dono já escolheu o estilo (pixel art, como o exemplo dele), mas nenhum pacote abaixo entrega sozinho cenas como as do exemplo: eles servem de complemento (objetos soltos, molduras, camadas de céu). O caminho principal para as cenas está na seção 8 ("Como produzir a arte"). Com a escolha do pixel art, as fotos do Webb (linha 10) e os fundos pintados (linha 4) ficam só como inspiração. Ao baixar qualquer pacote, anotar fonte, autor, licença e data num `design/imagens/CREDITOS.md` e numa tela "Créditos" no Sistema, e salvar um print da página da licença (no OpenGameArt o autor pode mudar a licença depois).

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

**Estilo decidido:** pixel art em tudo. Servem de complemento as linhas 1 a 3, 5 a 9 e 11.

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

## 7. O exemplo do dono

Imagem: [`design/referencias/2026-12-21-exemplo-pixel-art.jpg`](referencias/2026-12-21-exemplo-pixel-art.jpg). São quatro telas do app (Energia, Conhecimentos, Cadastrar jogador, Itens) redesenhadas em pixel art. O dono a mandou como o alvo: "olhe como é mais vivo e tem artes".

### O que deixa o exemplo vivo

| Elemento do exemplo | No app hoje | Como trazer |
|---|---|---|
| Faixa de céu no alto, com a Lua crescente e o Sol nascendo atrás de um castelo | Céu de 5 pontinhos repetidos (`src/ui/Shell.css:4-12`) | Céu em camadas e a cena da aba (item 6 do plano) |
| Nuvens violeta nos cantos | Não existe | Camada de nuvens, passando devagar |
| Baú aberto brilhando ao lado do formulário de itens | Não existe | Peça de canto da aba Itens |
| Moldura dourada fina com filigrana nos cantos | Moldura de 9 fatias por era, com joias nos cantos | Enriquecer o pacote de era em `design/pixel/gera_eras.py` |
| Estrela dourada de 4 pontas nos títulos e nos botões principais | Não existe | Ícone `estrela-polar` em `pixelArte.ts`: é a Polaris do nome do app |
| Botões em pílula violeta com borda dourada; campos com borda dourada fina | Botões e campos atuais, com cores fixas espalhadas | Tokens de botão e de campo |
| Estandarte com o emblema do Sol no cabeçalho | `SeloFaccao` (selo pequeno) | Estandarte com o emblema da facção |

### O que o exemplo ensina sobre composição

- **A arte fica nas bordas e o centro fica calmo.** Nenhum texto do exemplo está sobre uma parte clara da arte. É a regra "fundo rico, painel calmo" da seção 1.
- **O castelo do exemplo funciona, e o do app não.** No exemplo ele é paisagem: uma silhueta no horizonte, misturada ao céu e à luz do Sol. No app ele é um ícone de 48 px solto no canto do cabeçalho, sem cenário em volta, e por isso parece estranho (item 9 do plano: sai, junto com o planeta com anel da era cósmica).
- **Sol e Lua aparecem juntos em toda tela.** É a identidade do UniPolaris, e a mesma ideia do ícone do app (item 1).

### Cuidados ao levar para o app

- **É uma imagem de conceito, não uma tela.** De perto, as letras estão borradas ("wican por nome") e os pixels são irregulares. A interface continua sendo HTML de verdade (texto nítido, leitor de tela, zoom); a arte entra atrás e em volta.
- **No celular a 390 px quase não há margem.** A arte que no exemplo fica ao lado do conteúdo passa para uma faixa no alto da aba, atrás do título.
- **Contraste:** texto dourado sobre nuvem clara não passa em 4,5:1. Os painéis precisam do fundo quase opaco.
- **Peso:** cada cena é carregada só quando a aba abre, com até 60 KB.

---

## 8. Direção visual aprovada: "observatório estelar", em pixel art

A interface é um instrumento antigo de observar o céu, em latão dourado e vidro violeta, e o fundo é o universo, imenso e vivo. Aprovada pelo dono em 21/12/2026, com o exemplo da seção 7 como alvo.

1. **O fundo é o universo; a arte mora nas bordas; o centro é calmo.** Céu em três profundidades, nebulosa difusa, movimento quase imperceptível. Cenas em pixel art na faixa do alto e nos cantos. Painéis quase opacos, com moldura dourada fina e brilho no lugar de sombra preta.
2. **Sol e Lua juntos são a marca.** No ícone do app, na navegação, nas cenas. A estrela polar de 4 pontas marca títulos e botões principais.
3. **A cor é significado.** Base neutra em violeta escuro; dourado (Sol) para ação e destaque; violeta claro (Lua) para o místico; vermelho só para Vida e perigo; o azul do PM vira token. A única cor "pessoal" é a cor de energia do personagem, na galáxia dele.
4. **Pixel nítido, texto legível.** Pixel art em ícones, molduras, cenas e números grandes, sempre em escala inteira e com `image-rendering: pixelated`. Corpo de texto sem efeito, 16 px ou mais.
5. **Tudo responde, nada distrai.** Cada mudança de valor tem resposta curta (o líquido sobe, a marca do dano desce, o planeta entra), em menos de 600 ms. O que se mexe sozinho (céu, nuvens, galáxia, órbitas, ondas) é lento, para fora da tela e desliga com "reduzir movimento" e no modo sóbrio.
6. **Cada aba é um lugar.** Um céu global e uma cena por aba, trocada com um fade.

### Como produzir a arte

Script desenha bem o que é geométrico; cenas ricas como o baú do exemplo pedem ilustração.

| Camada | Quem faz | Como |
|---|---|---|
| Céu: degradê, 3 camadas de estrelas, cintilação, nebulosa | Script (Python, como `gera_eras.py` e `gera_galaxia.py`) | Estrelas espalhadas sem grade, na paleta dos tokens; imagens pequenas que se repetem sem padrão visível |
| Nuvens e silhuetas simples (horizonte, castelo ao longe) | Script | Formas das primitivas de `gera_icones_v2.py`, com o sombreamento de 4 tons |
| Cenas ricas (baú, sala de armas, estante, fogueira) | Ilustração feita com gerador de imagem, seguindo um playbook | Playbook de fundos, no molde do `public/playbook-imagens.md`: estilo, paleta, tamanho, zona livre no centro, modelo de pedido por aba |
| Objetos soltos | Pacotes CC0 da seção 5 | Linhas 3, 8 e 9, redesenhados na paleta do app |

**Ajuste de toda arte recebida** (um script novo, para a arte ficar pixel art de verdade e leve):
1. Reduzir para a grade lógica (ex.: 480 px de largura para a faixa, 160 px para a peça de canto).
2. Limitar às cores da paleta do app (até 32).
3. Exportar em WebP sem perda, com transparência.
4. No app, ampliar em múltiplos inteiros com `image-rendering: pixelated`.

**Quem gera as cenas:** o dono, na mesma IA gratuita em que fez o exemplo (Claude ou GPT), com o playbook. Três cuidados que o playbook precisa trazer:
- **Uma cena por pedido,** para caber no limite diário das IAs gratuitas.
- **Sem depender de transparência:** essas IAs costumam entregar a imagem com fundo cheio. O pedido traz a cor exata do fundo do app (`#0C0A1D`), e o script esfuma as bordas para a cena se misturar ao céu.
- **Uma cena por aba e por era** (medieval e cósmica). Enquanto uma era não tiver a sua, o app usa a da outra.

Pelo aspecto, o exemplo veio de um gerador de imagem. Para peças simples (estandartes, constelações, silhuetas), desenho por código também serve, como os ícones do app. O gerador do Gemini que já existe (`design/pixel/gerador/gerar.mjs`) continua sem uso enquanto a chave estiver no plano gratuito, que não gera imagens.

### Recomendações em ordem

| Prioridade | O quê | Item do plano |
|---|---|---|
| Alta, barato | Tirar o castelo e o planeta do cabeçalho; consertar o dado e o retrato | 9, 7 |
| Alta | Rascunho da Ficha a 390 px com moldura, estrela polar, botões e uma cena, para o dono aprovar | 3 |
| Alta | Céu em três camadas geradas por script, no lugar dos 5 pontinhos | 6 |
| Alta | Líquido no anel de recurso (onda SVG e marca do nível anterior), só CSS e SVG | 5 |
| Média | Planetas girando e galáxia mais viva, só CSS | 4a |
| Média | Tokens de superfície; trocar as ~190 cores fixas por tokens; conferir contraste | 3 |
| Média | Playbook de fundos, script de ajuste e cenas por aba, com cache no service worker | 6 |
| Média | `CampoMarkdown` com Editar / Visualizar, sem lib | 8 |
| Média | Cores de energia na galáxia do PC: até 3, livres | 4b |
| Baixa | AutoAnimate nas listas de itens e fichas | 13, 2 |
| Futuro | Nebulosa procedural com OGL, só se o dono quiser e carregada sob demanda | 6 |

---

## 9. Cores de energia na galáxia: notas técnicas

Decisão do dono: a galáxia é o núcleo de energia do personagem. As cores são livres, até 3, e podem se repetir. O sistema guarda o código de cada cor e a tela monta o desenho. A forma é a padrão. A polaridade diferente inverte o giro. Por enquanto vale para o próprio PC.

### Das 3 cores às 7 variáveis

Hoje a galáxia usa 7 variáveis CSS (`src/features/fichas/Energia.css:17-23`). As 3 cores do personagem preenchem todas:

| Cor guardada | O que pinta | Variáveis |
|---|---|---|
| 1ª: núcleo | Centro e meio do disco | `--galaxia-centro` (mais clara), `--galaxia-meio` |
| 2ª: braços | Borda e pontas dos braços | `--galaxia-borda` (mais escura), `--galaxia-ponta` |
| 3ª: brilho | Halo e estrelas | `--galaxia-halo`, `--galaxia-estrela-b`, `--galaxia-estrela-c` |

Os tons mais claros e mais escuros de cada cor saem de [`color-mix()`](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix), misturando a cor com o claro do texto ou com o escuro do fundo. Repetir a mesma cor nas três dá uma galáxia de um tom só.

### Cor livre sem galáxia invisível

- O código escolhido é guardado como está: é a referência do sistema.
- Uma cor muito escura sumiria no fundo (`#0C0A1D`). Por isso, **só ao desenhar**, a tela confere a claridade da cor e a sobe até um mínimo, sem mudar o tom. O espaço de cor [`oklch()`](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch) serve para isso: nele dá para mexer na claridade sem alterar o tom percebido.
- A prévia ao lado dos seletores já mostra a cor ajustada, então o que a pessoa vê é o que fica.
- A cor não carrega regra de jogo (categoria e nível continuam escritos ao lado), então quem não distingue cores não perde informação.

### O que não muda

- **A forma:** os braços e as estrelas continuam os de `galaxiaArte.ts`, iguais para todos. Variar a forma por personagem (número de braços, abertura) fica como possibilidade futura.
- **As regras:** a categoria (D a S) continua escolhendo quais camadas aparecem; o nível continua acendendo órbitas.
- **A polaridade:** continua definindo o sentido do giro. Com cores próprias, ela deixa de pintar a galáxia. Sem cores próprias, tudo fica como hoje.

### Testes

As 3 cores viram as 7 variáveis; uma cor escura é clareada só no desenho; campos vazios dão o desenho de hoje; a polaridade inverte o giro e não a cor; "reduzir movimento" para tudo; o texto acessível não muda.

---

## 10. Notificações no celular

Pedido do dono em 22/12/2026 (itens 14 e 15 do plano): avisar os jogadores, por popup no celular, quando o mestre marca uma sessão. O app já manda esse tipo de notificação para o chat, e o dono quer as duas coisas separadas: a notificação de sessão não depende do chat, o mestre escolhe se avisa, e cada usuário configura em Sistema o que quer receber.

### O que funciona em cada celular

| Aparelho | Condição | Fonte |
|---|---|---|
| iPhone e iPad | iOS 16.4 ou mais novo, **com o app instalado na Tela de Início**. Aberto no Safari, sem instalar, não recebe. A permissão só pode ser pedida depois de um toque da pessoa. | [WebKit: Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) |
| Android | Chrome, instalado ou não. Instalado, a notificação usa o ícone do app. | [MDN: Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) |

Consequência para o app: o ícone novo (item 1) e uma explicação de como instalar no iPhone vêm antes das notificações.

### Boas práticas que valem aqui

- **Pedir permissão só quando a pessoa liga a chave**, depois de explicar para que serve. Pedir ao abrir o app leva a maioria a negar, e no iPhone nem é permitido ([web.dev: permission UX](https://web.dev/articles/push-notifications-permissions-ux), [MDN: `requestPermission()`](https://developer.mozilla.org/en-US/docs/Web/API/Notification/requestPermission_static)).
- **Uma chave por assunto, em Sistema** (Sessão marcada, Lembrete da sessão, Chat), para quem quer o aviso da sessão sem o barulho do chat. Foi o que o dono pediu.
- **Juntar avisos do mesmo assunto:** a opção `tag` de [`showNotification()`](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/showNotification) faz o aviso novo substituir o anterior, em vez de empilhar dez "Nova mensagem no chat".
- **Tocar leva ao assunto:** a notificação carrega o destino, e o toque abre a aba certa.
- **Nada secreto no texto.** A notificação aparece na tela de bloqueio. A do chat diz só quem enviou (o nome do personagem ou "Mestre"), sem o texto da mensagem; a da sessão leva só o título do guia, a data e a hora.
- **Poucos avisos.** Notificação demais faz a pessoa desligar tudo. O aviso de sessão só sai quando o mestre escolhe avisar, não a cada vez que ele salva o guia.
- **Com o app aberto, o aviso é na tela, não do sistema.** Mensagem nova do chat com a pessoa em outra aba vira um aviso curto no canto, com o nome de quem enviou; o popup do sistema fica para quando o app está fechado.

Visão geral do funcionamento: [web.dev: push notifications overview](https://web.dev/articles/push-notifications-overview).

### Lembrete com hora marcada

O dono quer o lembrete antes da hora marcada, **no tempo que o mestre escolher para cada sessão**: um número de horas, que nasce em 6 (até 25/12/2026 o pedido era fixo em 6 horas). Isso exige que o servidor acorde sozinho. O Supabase tem isso pronto: uma tarefa agendada no banco ([pg_cron](https://supabase.com/docs/guides/database/extensions/pg_cron)) chama a função de envio de tempos em tempos ([agendar funções](https://supabase.com/docs/guides/functions/schedule-functions)). Rodando a cada 15 minutos, o lembrete sai com no máximo 15 minutos de atraso. A sessão precisa ser guardada com data, hora e fuso (horário de Brasília), e cada lembrete enviado fica marcado para não repetir.

---

## 11. Familiares: o significado da palavra e o uso em jogos

Pedido do dono em 22/12/2026 (item 11 do plano): a aba que se chamava "Pets" passa a se chamar "Familiares", porque a palavra diz mais sobre a relação do PC com quem está ligado a ele.

### O que a palavra quer dizer

| Onde | O que diz | Fonte |
|---|---|---|
| Dicionário (Priberam) | Como adjetivo: da família, doméstico; íntimo; sem formalidade. Como substantivo: pessoa da família; pessoa com quem há intimidade; quem presta serviços domésticos. Do latim *familiaris*. | [Priberam: familiar](https://dicionario.priberam.org/familiar) |
| Dicionário (Dicio) | Quem faz parte da mesma família ou vive na mesma casa; quem convive na intimidade de alguém; "aquele que serve; criado, fâmulo". | [Dicio: familiar](https://www.dicio.com.br/familiar/) |
| Folclore europeu | O espírito familiar: uma entidade sobrenatural que protege e ajuda bruxas e curandeiros. Costuma ter forma de animal (gato, sapo, cão, pássaro), às vezes humana. Liga-se à pessoa por um pacto, por transmissão (um relato conta a mãe passando o familiar à filha) ou aparece sozinho. A função é servir, mas há relatos de familiar com vida independente. | [Wikipedia: Familiar](https://en.wikipedia.org/wiki/Familiar) |

O sentido de "espírito familiar" não aparece nos dois dicionários de português consultados. No dia a dia, "familiares" quer dizer parentes. Por isso a aba precisa de uma linha de explicação no "?".

### Como os jogos usam

| Jogo | O que o familiar é | O que dá para aproveitar |
|---|---|---|
| D&D 5ª edição, magia *Find Familiar* ([Roll20](https://roll20.net/compendium/dnd5e/Spells:Find%20Familiar)) | Um espírito em forma de animal. Age por conta própria, mas obedece. Fala por telepatia com quem o chamou, a até 100 pés (30 m). | Tem vontade própria, e mesmo assim está ligado a alguém. |
| Pathfinder 2ª edição ([Archives of Nethys](https://2e.aonprd.com/Familiars.aspx)) | O vínculo dá dois tipos de habilidade: as do familiar, que mudam o próprio familiar, e as "de mestre", que mudam quem está ligado a ele. | O vínculo vale para os dois lados. |
| Ni no Kuni: Wrath of the White Witch ([wiki](https://ninokuni.fandom.com/wiki/Familiars), [Wikipedia](https://en.wikipedia.org/wiki/Ni_no_Kuni:_Wrath_of_the_White_Witch)) | Cada personagem leva até 3 familiares. Eles dividem Vida e PM com o personagem, e os truques gastam o PM dele. | Vários familiares por personagem. Aqui cada um tem os seus números, por decisão do dono. |
| Castlevania: Symphony of the Night ([wiki](https://castlevania.fandom.com/wiki/Castlevania:_Symphony_of_the_Night)) | Companheiros (morcego, fada, demônio, espada) que sobem de nível e ficam mais espertos. A espada pode ser usada como arma. | Familiar não é só bicho: pode ser uma arma com vontade. |

### O que isso muda no conceito da aba

O dono aprovou esta leitura em 22/12/2026 e confirmou três pontos: o medidor de afinidade, o NPC que pode ser ligado a outro personagem e o familiar nos links.

- **Familiar é quem está ligado ao personagem e anda com ele,** não só um animal: espírito, criatura invocada, criação, aprendiz, parente, arma com vontade.
- **O centro é o vínculo, não a posse.** As palavras do app passam a ser "ligado a", "vínculo", "ligar", "desfazer o vínculo".
- **O vínculo tem natureza e força.** O app já tem as duas coisas nas Relações: a nota curta e a afinidade de 1 a 10, em corações. O medidor existe porque nem sempre o personagem e o familiar se dão bem.
- **Familiar é um NPC com vínculo.** Um NPC que já existe pode ser ligado a alguém, e o familiar aparece nos links e na Lore como qualquer personagem.
- **O familiar tem vontade própria:** ficha completa e objetivos dele; os segredos ficam nas Notas do mestre.
- **O jogador acompanha, não controla.** Decisão do dono em 22/12/2026, por segurança: o jogador lê a ficha do familiar e ajusta a Vida, a Estamina e o PM na mesa; quem altera a ficha é o mestre. Combina com a ideia de outro ser, que age por conta própria.
- **O ícone não é uma pata.** Sugestão: duas estrelas ligadas por uma órbita, que combina com o céu do app.

---

## 12. Listas, busca e seletores de personagem

Pedido do dono em 22/12/2026 (item 18 do plano): ver se toda lista de NPCs e todo lugar em que se liga um personagem a outro têm busca e paginação. O levantamento tela por tela está no plano; aqui ficam as referências e as recomendações.

- **Lista suspensa não serve quando digitar é mais rápido.** É a recomendação do NN/g ([Dropdowns: Design Guidelines](https://www.nngroup.com/articles/drop-down-menus/)). É o caso de "Relacionar com" e do destino de um item: com dezenas de NPCs, achar um nome rolando a lista é lento, ainda mais no celular.
- **O campo certo é o que filtra enquanto a pessoa digita.** O W3C descreve como ele deve funcionar pelo teclado e com leitor de tela: setas para andar pelos resultados, Enter para escolher, Esc para fechar ([APG: Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)). O app já tem um campo assim, o dos links por "/" (`src/features/links/ComandoLink.tsx`), que serve de base.
- **Voltar da ficha tem que devolver a pessoa ao mesmo lugar da lista.** Hoje a busca e a página se perdem ao abrir uma ficha. Guardar o texto e a página resolve.
- **Dizer quantos resultados há** ("12 de 87"), para a pessoa saber se a busca achou o que ela queria.
- **Buscar e paginar na tela basta por enquanto.** A lista inteira já vem do banco de uma vez. Passar a busca para o servidor só vale a pena com milhares de fichas; por padrão, o Supabase devolve até 1.000 linhas por consulta.
- **Campo de busca só onde a lista é longa.** Numa lista de 3 relações ele só ocupa espaço; a sugestão é mostrá-lo só com mais de 8 itens.

---

## Decisões do dono

**Resolvidas em 21/12/2026:**
- Direção "observatório estelar" aprovada, em pixel art, como o exemplo.
- Líquido no anel de Vida, Estamina e PM.
- Planetas da Energia giram; até 3 cores de energia livres por PC; a forma da galáxia é a padrão; a polaridade inverte o giro.
- Markdown com Editar / Visualizar.
- Cenas de fundo geradas pelo dono numa IA gratuita, seguindo um playbook; podem mudar com a era.
- Ícone do app com o Sol e a Lua juntos, escolhido entre 3 rascunhos.
- Notificação de sessão, separada do chat: leva o título do guia, a data e a hora; o guia continua só do mestre; o mestre escolhe se avisa; a data do guia é opcional; lembrete automático antes da sessão, com o número de horas escolhido pelo mestre em cada sessão (6 por padrão; decisão de 25/12/2026); cada usuário configura em Sistema o que recebe (seção 10).
- Chat com o nome do personagem no lugar do e-mail, e o mestre como "Mestre". O histórico do chat some do aparelho depois de 2 dias.
- A aba que se chamava "Pets" passa a se chamar "Familiares" (seção 11). O jogador vê os familiares no menu da ficha, com o atalho de Vida, Estamina e PM em cada cartão. Só o mestre altera a ficha do familiar; o jogador lê e usa o atalho. Os outros jogadores veem um familiar como qualquer NPC. Quem já é familiar não tem familiares.
- Toda lista de personagens e todo lugar em que se escolhe um personagem devem ter busca e paginação (seção 12). A aba Contas ganha a lista das contas cadastradas.
- O jogador não vê o próprio PC na aba Personagens.
- Um botão "Cálculos" na ficha abre a cola das contas automáticas, para o mestre consultar enquanto cria um personagem ou NPC. Proposta aprovada.

**Em aberto:** só a recomendação da seção 4, de seguir com CSS e SVG, sem lib de animação nova por enquanto. Nenhum pedido atual precisa de lib, então o plano segue assim.

## Pontos não conferidos

- O clima visual do pack de castelo da CraftPix e do pack Void da Foozle não foi conferido em tela; abrir as páginas antes de escolher.
- Os tamanhos do Bundlephobia não foram lidos (bloqueio anti-robô); os números da seção 4 são medições próprias, sempre o teto.
- O tamanho "modular" do anime.js vem de fonte de terceiros, não conferida.
- Os links acrescentados nas revisões (MDN, ajuda do Obsidian, WebKit, web.dev e Supabase) só foram testados quanto a abrir; o conteúdo citado vem de conhecimento geral.
- Seção 11: as wikis da Fandom (Ni no Kuni e Castlevania) bloqueiam leitura automática, e a página do SRD de D&D não abriu. O que está escrito sobre esses três jogos veio dos resumos da busca; os dicionários, a Wikipedia e o Archives of Nethys foram lidos.
- Seção 12: os dois links abrem. Do artigo do NN/g li só a recomendação citada; o resumo do padrão do W3C e o limite de 1.000 linhas do Supabase vêm de conhecimento geral.
