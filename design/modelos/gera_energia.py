#!/usr/bin/env python3
"""Gera o modelo da Energia em movimento com as cores do personagem (F16.5 e F16.11).

Uso:
    python design/modelos/gera_energia.py design/modelos/energia.html

O desenho é o mesmo do app: as formas da galáxia vêm de
design/energia/gera_galaxia.py, que também gera src/features/fichas/galaxiaArte.ts.
O que este modelo acrescenta é o movimento (só CSS) e as três cores do personagem.
"""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "energia"))
import gera_galaxia as g  # noqa: E402

C = g.C
# Segundos por volta de cada planeta: os de dentro são mais rápidos.
VOLTAS = [20, 32, 48, 70, 100]


def galaxia(est, sfx):
    """Grupo da galáxia de um estágio (1 a 4), como em gera_galaxia.svg()."""
    itens = []
    if est >= 4:
        itens.append(f'<circle class="g-halo" cx="{C}" cy="{C}" r="84"/>')
        itens.append(f'<circle class="g-halo-anel" cx="{C}" cy="{C}" r="83"/>')
    if est >= 2:
        itens.append(f'<circle class="g-disco g-disco--{est}" cx="{C}" cy="{C}" r="72"/>')
        itens.append(f'<g class="g-giro">{g.CAMADAS[est]}{g.estrelas(est)}</g>')
    if est >= 4:
        itens.append(f'<g class="g-faiscas">{g.faiscas()}</g>')
    itens.append(f'<circle class="g-brilho g-brilho--{est}" cx="{C}" cy="{C}" r="{g.BRILHO_RAIO[est]}"/>')
    grupo = "".join(itens)
    for nome in ("brilho", "disco", "halo"):
        grupo = grupo.replace(f'class="g-{nome} ', f'fill="url(#grad{sfx}-{nome})" class="g-{nome} ')
        grupo = grupo.replace(f'class="g-{nome}"', f'fill="url(#grad{sfx}-{nome})" class="g-{nome}"')
    grupo = grupo.replace('class="g-braco', f'fill="url(#grad{sfx}-braco)" class="g-braco')
    return f'<g class="e-est e-est--{est}">{grupo}</g>'


def desenho(estagios, est, nivel, pol="", cores=None, ident=""):
    """SVG da energia. `estagios` são os que vão no arquivo; `est` é o que aparece."""
    bloco_defs, sfx = g.defs()
    partes = [bloco_defs]
    partes.append('<g class="orbitas-energia__galaxia" aria-hidden="true">'
                  + "".join(galaxia(e, sfx) for e in estagios if e >= 1) + "</g>")
    for i, r in enumerate(g.RAIOS, 1):
        partes.append(f'<circle class="o-orbita o-orbita--{i}" cx="{C}" cy="{C}" r="{r}"/>')
        partes.append(f'<circle class="o-rastro o-rastro--{i}" cx="{C}" cy="{C}" r="{r}" pathLength="100"/>')
    partes.append(f'<circle class="o-nucleo" cx="{C}" cy="{C}" r="12"/>')
    for e in estagios:
        if e >= 1:
            partes.append(f'<circle class="g-coracao g-coracao--{e} e-est e-est--{e}" cx="{C}" cy="{C}" '
                          f'r="{g.CORACAO_RAIO[e]}" aria-hidden="true"/>')
    for i, r in enumerate(g.RAIOS, 1):
        a = math.radians(g.ANGULOS[i - 1])
        partes.append(f'<g class="o-volta o-volta--{i}"><circle class="o-planeta" '
                      f'cx="{g.f(C + math.cos(a) * r)}" cy="{g.f(C + math.sin(a) * r)}" r="4"/></g>')
    classe = f"o-grafico o-grafico--{pol}" if pol else "o-grafico"
    extra = f' id="{ident}"' if ident else ""
    if cores:
        extra += (' data-cores="sim" style="'
                  + ";".join(f"--cor-{n}:{cor}" for n, cor in enumerate(cores, 1)) + '"')
    rotulo = f"Nível energético {nivel} de 5, categoria {g.CATEGORIAS[est]}"
    return (f'<svg class="{classe}" viewBox="0 0 170 170" role="img" aria-label="{rotulo}" '
            f'data-nivel="{nivel}" data-estagio="{est}"{extra}>' + "".join(partes) + "</svg>")


def regras_de_nivel():
    """O nível (0 a 5) acende órbitas e mostra planetas e rastros, só com CSS."""
    linhas = []
    for i in range(1, 6):
        niveis = ", ".join(f"[data-nivel='{n}']" for n in range(i, 6))
        linhas.append(f".o-grafico:is({niveis}) .o-orbita--{i} {{ stroke: var(--sol-500); "
                      "stroke-opacity: 0.85; stroke-dasharray: none; }")
        linhas.append(f".o-grafico:is({niveis}) :is(.o-volta--{i}, .o-rastro--{i}) {{ display: inline; }}")
        linhas.append(f".o-volta--{i}, .o-rastro--{i} {{ --volta: {VOLTAS[i - 1]}s; }}")
    for e in range(1, 5):
        linhas.append(f".o-grafico[data-estagio='{e}'] .e-est--{e} {{ display: inline; }}")
    return "\n    ".join(linhas)


CSS = r"""
    /* ===== O desenho de hoje (Energia.css), sem mudança ===== */
    .o-grafico { width: var(--tam, 150px); height: var(--tam, 150px); flex: none; overflow: visible; }
    .o-orbita { fill: none; stroke: var(--borda); stroke-width: 1; stroke-dasharray: 2 5; }
    .o-nucleo, .o-planeta { fill: var(--sol-300); }
    .o-planeta { stroke: var(--noite-950); stroke-width: 1; }
    .o-grafico {
      --g-centro: var(--sol-300); --g-meio: var(--sol-500); --g-borda: var(--lua-500); --g-ponta: var(--lua-300);
      --g-halo: var(--lua-300); --g-estrela-b: var(--sol-300); --g-estrela-c: var(--lua-300);
    }
    .o-grafico--positiva {
      --g-centro: var(--texto); --g-meio: var(--sol-300); --g-borda: var(--sol-500); --g-ponta: var(--sol-700);
      --g-halo: var(--sol-300); --g-estrela-b: var(--sol-300); --g-estrela-c: var(--sol-500);
    }
    .o-grafico--negativa {
      --g-centro: var(--lua-300); --g-meio: var(--lua-500); --g-borda: var(--lua-800); --g-ponta: var(--lua-500);
      --g-halo: var(--lua-500); --g-estrela-b: var(--lua-300); --g-estrela-c: var(--texto);
    }
    .s-centro { stop-color: var(--g-centro); }
    .s-meio { stop-color: var(--g-meio); }
    .s-borda { stop-color: var(--g-borda); }
    .s-ponta { stop-color: var(--g-ponta); }
    .s-halo { stop-color: var(--g-halo); }
    .s-texto { stop-color: var(--texto); }
    .g-brilho { --brilho: 1; opacity: var(--brilho); }
    .g-brilho--1 { --brilho: 0.55; }
    .g-brilho--2 { --brilho: 0.7; }
    .g-brilho--3 { --brilho: 0.85; }
    .g-coracao { fill: var(--texto); }
    .g-coracao--1 { opacity: 0.55; }
    .g-coracao--2 { opacity: 0.7; }
    .g-coracao--3 { opacity: 0.85; }
    .g-disco--2 { opacity: 0.5; }
    .g-disco--3 { opacity: 0.8; }
    .g-braco { opacity: 0.55; }
    .g-braco--fino { opacity: 0.4; }
    .g-braco--sec { opacity: 0.3; }
    .g-braco--pleno { opacity: 0.75; }
    .g-espinha { fill: none; stroke: var(--texto); stroke-opacity: 0.35; stroke-width: 0.6; stroke-linecap: round; }
    .g-estrela--a { fill: var(--texto); opacity: 0.85; }
    .g-estrela--b { fill: var(--g-estrela-b); opacity: 0.9; }
    .g-estrela--c { fill: var(--g-estrela-c); opacity: 0.8; }
    .g-halo-anel { fill: none; stroke: var(--g-halo); stroke-opacity: 0.25; stroke-width: 0.5; stroke-dasharray: 1 3; }
    .g-faisca { fill: var(--texto); opacity: 0.8; }

    /* ===== F16.11: as três cores do personagem viram as sete cores da galáxia ===== */
    /* 1ª cor: núcleo. 2ª: braços. 3ª: brilho. Os tons do meio a tela calcula. */
    .o-grafico[data-cores] {
      --g-centro: color-mix(in srgb, var(--cor-1) 40%, white);
      --g-meio: var(--cor-1);
      --g-borda: var(--cor-2);
      --g-ponta: color-mix(in srgb, var(--cor-2) 55%, white);
      --g-halo: var(--cor-3);
      --g-estrela-b: color-mix(in srgb, var(--cor-3) 55%, white);
      --g-estrela-c: var(--cor-3);
    }

    /* ===== F16.5: movimento, só CSS ===== */
    /* O estágio e o nível escolhem o que aparece. */
    .e-est, .o-volta, .o-rastro { display: none; }
    @@REGRAS@@

    /* A polaridade diz o sentido: positiva no horário; negativa e sem polaridade, no anti-horário. */
    .o-grafico { --sentido: reverse; }
    .o-grafico--positiva { --sentido: normal; }
    .g-giro, .o-volta, .g-brilho { transform-box: view-box; transform-origin: 85px 85px; }
    .o-rastro {
      fill: none;
      stroke: var(--sol-300);
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-dasharray: 5 95;
      opacity: 0.75;
    }
    .o-planeta { transform-box: fill-box; transform-origin: center; }

    @media (prefers-reduced-motion: no-preference) {
      /* A galáxia dá uma volta a cada 75 s (hoje são 240 s). */
      .g-giro { animation: e-girar 75s linear infinite var(--sentido); }
      /* Cada planeta tem o seu tempo; parte do ângulo de hoje. */
      .o-volta { animation: e-girar var(--volta) linear infinite var(--sentido); }
      /* Um traço de luz corre pela órbita acesa. */
      .o-rastro { animation: e-correr calc(var(--volta) * 0.45) linear infinite var(--sentido); }
      /* O núcleo respira. */
      .g-brilho { animation: e-respirar 5s ease-in-out infinite; }
      .g-faisca { animation: e-pulsar 6s ease-in-out infinite; }
      .g-faisca:nth-child(2n) { animation-delay: -3s; }
      /* O planeta que acabou de entrar brilha por um instante. */
      .o-planeta--novo { animation: e-entrar 900ms ease-out; }
    }
    /* Com "reduzir movimento" o desenho fica idêntico ao de hoje: sem o traço de luz. */
    @media (prefers-reduced-motion: reduce) {
      .o-rastro { display: none !important; }
    }
    @keyframes e-girar { to { transform: rotate(360deg); } }
    @keyframes e-correr { to { stroke-dashoffset: -100; } }
    @keyframes e-respirar { 50% { opacity: calc(var(--brilho) * 0.7); transform: scale(0.93); } }
    @keyframes e-pulsar { 50% { opacity: 0.3; } }
    @keyframes e-entrar {
      from { transform: scale(3); fill: #fff; filter: drop-shadow(0 0 6px var(--sol-300)); }
    }

    /* Modo sóbrio: a galáxia some e nada se move; fica o desenho das órbitas. */
    html[data-sobrio='true'] .orbitas-energia__galaxia,
    html[data-sobrio='true'] .g-coracao,
    html[data-sobrio='true'] .o-rastro { display: none !important; }
    html[data-sobrio='true'] .o-grafico * { animation: none !important; }

    /* ===== Página do modelo ===== */
    .topo-modelo {
      padding: 22px 0 6px;
      font-size: 0.875rem;
      color: var(--texto-suave);
    }
    .grade {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 18px;
      margin-top: 8px;
    }
    .energia__painel {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 12px 24px;
      margin-bottom: 16px;
    }
    .energia__painel .o-grafico { --tam: 250px; }
    .energia__dados {
      display: grid;
      gap: 2px;
      color: var(--texto-suave);
    }
    .energia__dados strong { color: var(--texto); }
    .energia__nivel {
      font: 700 2rem/1 var(--fonte-titulo);
      color: var(--sol-300);
    }
    .cores {
      padding: 12px;
      margin-bottom: 14px;
    }
    .cores__titulo {
      margin-bottom: 8px;
      font: 600 0.9375rem/1.3 var(--fonte-texto);
    }
    .cores__linha {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    .cores__linha input[type='color'] {
      height: var(--alvo-toque);
      padding: 4px;
      cursor: pointer;
    }
    .cores__atalhos {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }
    .atalho {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: var(--alvo-toque);
      padding: 0 12px;
      border: 1px solid var(--borda);
      border-radius: 999px;
      background: rgba(22, 18, 51, 0.82);
      color: var(--texto);
      font: 600 0.8125rem/1 var(--fonte-texto);
      cursor: pointer;
    }
    .atalho i {
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }
    .cores__aviso {
      margin-top: 8px;
      font-size: 0.8125rem;
      color: var(--aviso-claro);
    }
    .campos {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 12px;
      margin-bottom: 14px;
    }
    .exemplos {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
      text-align: center;
    }
    .exemplos .o-grafico {
      --tam: 100%;
      height: auto;
      aspect-ratio: 1;
    }
    .exemplos p {
      font-size: 0.75rem;
      color: var(--texto-suave);
    }
    .exemplos strong {
      display: block;
      color: var(--texto);
    }
    .lista {
      display: grid;
      gap: 6px;
      font-size: 0.875rem;
      color: var(--texto-suave);
    }
    .lista strong { color: var(--texto); }
    @media (min-width: 900px) {
      .grade { grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); align-items: start; }
      .energia__painel .o-grafico { --tam: 300px; }
    }
"""

PAGINA = r"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Modelo da Energia · UniPolaris</title>
  <!-- Gerado por design/modelos/gera_energia.py. Não editar à mão. -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="modelos.css" />
  <script>
    if (location.hash === '#sobrio') document.documentElement.dataset.sobrio = 'true';
  </script>
  <style>@@CSS@@  </style>
</head>
<body class="tela">
  <div class="ceu" aria-hidden="true"><i></i><b class="ceu__cadente"></b></div>

  <nav class="lateral" aria-label="Navegação">
    <div class="lateral__marca"><img class="px" src="../../public/icon.svg" alt="" />UniPolaris</div>
    <a href="#" aria-current="page"><img class="px" src="arte/icone-ficha-sol.png" alt="" />Ficha</a>
    <a href="#"><img class="px" src="arte/icone-itens-lua.png" alt="" />Itens</a>
    <a href="#"><img class="px" src="arte/icone-conhecimentos-lua.png" alt="" />Conhecimentos</a>
    <a href="#"><img class="px" src="arte/icone-chat-lua.png" alt="" />Chat</a>
    <a href="#"><img class="px" src="arte/icone-mais-lua.png" alt="" />Mais</a>
    <p class="lateral__era">Era medieval</p>
  </nav>

  <main class="pagina">
    <p class="topo-modelo">Ficha de Trafal · painel de Energia. Mexa nos campos: o desenho responde na hora.</p>

    <div class="grade">
      <section class="moldura" aria-labelledby="t-energia">
        <h2 class="titulo" id="t-energia">Energia <span class="titulo__recolher" aria-hidden="true"></span></h2>

        <div class="energia__painel">
          @@PRINCIPAL@@
          <div class="energia__dados">
            <p><span class="energia__nivel" id="mostra-nivel">3</span> / 5 órbitas</p>
            <p>Categoria <strong id="mostra-categoria">A</strong></p>
            <p>Teto de PM <strong>1.200</strong></p>
          </div>
        </div>

        <div class="cartao cores">
          <h3 class="cores__titulo">Cores do núcleo <span class="pilula pilula--novo">novo</span></h3>
          <div class="cores__linha">
            <label class="campo">Núcleo <input type="color" id="cor-1" value="#F5A623" /></label>
            <label class="campo">Braços <input type="color" id="cor-2" value="#8B6CFF" /></label>
            <label class="campo">Brilho <input type="color" id="cor-3" value="#C4B5FF" /></label>
          </div>
          <div class="cores__atalhos">
            <button type="button" class="atalho" data-cores="#FFD27A,#F5A623,#FFE7A8"><i style="background: #F5A623"></i>Sol</button>
            <button type="button" class="atalho" data-cores="#C4B5FF,#8B6CFF,#E6DDFF"><i style="background: #8B6CFF"></i>Lua</button>
            <button type="button" class="atalho" data-cores="#E5486B,#8B6CFF,#FFD27A"><i style="background: #E5486B"></i>Vida</button>
            <button type="button" class="atalho" data-cores="#7BD389,#74A8FF,#F4F0FF"><i style="background: #74A8FF"></i>Mar</button>
            <button type="button" class="botao botao--secundario" id="cores-padrao">Voltar ao padrão</button>
          </div>
          <p class="cores__aviso" id="cores-aviso" role="status" hidden></p>
          <p class="legenda so-sem-arte">No modo sóbrio a galáxia não aparece; as cores continuam guardadas.</p>
        </div>

        <div class="campos">
          <label class="campo">Nível energético (0–5) <input type="number" id="campo-nivel" min="0" max="5" value="3" /></label>
          <label class="campo">Categoria
            <select id="campo-categoria">
              <option value="0">D</option><option value="1">C</option><option value="2">B</option>
              <option value="3" selected>A</option><option value="4">S</option>
            </select>
          </label>
          <label class="campo">Teto de PM <input type="number" value="1200" /></label>
          <label class="campo">Excedente de PM <input type="number" placeholder="não informado" /></label>
          <label class="campo">Pontos de refinamento <input type="number" value="0" /></label>
          <label class="campo">Polaridade <input type="text" id="campo-polaridade" value="" placeholder="Positiva ou Negativa" /></label>
        </div>
        <button type="button" class="botao botao--estrela">Salvar energia</button>
      </section>

      <div class="grade__lado">
        <section class="moldura" aria-labelledby="t-nucleos">
          <h2 class="titulo" id="t-nucleos">Cada personagem, um núcleo</h2>
          <div class="exemplos">
            <div>@@EX1@@<p><strong>Categoria S</strong>dourado, positiva</p></div>
            <div>@@EX2@@<p><strong>Categoria A</strong>verde e azul, negativa</p></div>
            <div>@@EX3@@<p><strong>Categoria B</strong>uma cor só</p></div>
          </div>
          <p class="legenda">A forma é a mesma para todos; mudam as três cores e o sentido do giro.</p>
        </section>

        <section class="moldura" aria-labelledby="t-muda" style="margin-top: 18px">
          <h2 class="titulo" id="t-muda">O que muda</h2>
          <ul class="lista">
            <li><strong>Planetas giram</strong>, cada um no seu tempo: os de dentro em 20 s, o de fora em 100 s.</li>
            <li><strong>A galáxia gira mais rápido:</strong> uma volta a cada 75 s (hoje são 240 s).</li>
            <li><strong>O núcleo respira</strong> e um traço de luz corre pelas órbitas acesas.</li>
            <li><strong>Planeta novo entra com um brilho:</strong> suba o nível para ver.</li>
            <li><strong>Três cores por personagem:</strong> núcleo, braços e brilho. Sem cores, vale o desenho de hoje.</li>
            <li><strong>A polaridade inverte o giro:</strong> escreva "Positiva" ou "Negativa" no campo.</li>
            <li><strong>Cor escura demais</strong> é clareada só no desenho; o código guardado não muda.</li>
            <li><strong>Só a ficha de PC</strong> mostra os seletores. Quem pode editar a ficha escolhe as cores; quem pode ler a ficha vê.</li>
            <li><strong>Com "reduzir movimento"</strong> tudo fica parado, igual ao desenho de hoje.</li>
          </ul>
        </section>
      </div>
    </div>
  </main>

  <nav class="inferior" aria-label="Navegação">
    <a href="#" aria-current="page"><img class="px" src="arte/icone-ficha-sol.png" alt="" />Ficha</a>
    <a href="#"><img class="px" src="arte/icone-itens-lua.png" alt="" />Itens</a>
    <a href="#"><img class="px" src="arte/icone-conhecimentos-lua.png" alt="" />Conhecimentos</a>
    <a href="#"><img class="px" src="arte/icone-chat-lua.png" alt="" />Chat</a>
    <a href="#"><img class="px" src="arte/icone-mais-lua.png" alt="" />Mais</a>
  </nav>

  <script>
    // Só para o modelo responder aos campos; no app isto é do componente.
    (function () {
      var desenho = document.getElementById('energia-principal');
      var categorias = ['D', 'C', 'B', 'A', 'S'];
      var nivel = document.getElementById('campo-nivel');
      var categoria = document.getElementById('campo-categoria');
      var polaridade = document.getElementById('campo-polaridade');
      var aviso = document.getElementById('cores-aviso');
      var campos = [1, 2, 3].map(function (n) { return document.getElementById('cor-' + n); });
      var nomes = ['do núcleo', 'dos braços', 'do brilho'];

      function rotulo() {
        desenho.setAttribute('aria-label',
          'Nível energético ' + desenho.dataset.nivel + ' de 5, categoria ' + categorias[desenho.dataset.estagio]);
      }

      nivel.addEventListener('input', function () {
        var antes = Number(desenho.dataset.nivel);
        var agora = Math.max(0, Math.min(5, Math.round(Number(nivel.value) || 0)));
        desenho.dataset.nivel = agora;
        document.getElementById('mostra-nivel').textContent = agora;
        desenho.querySelectorAll('.o-planeta--novo').forEach(function (p) { p.classList.remove('o-planeta--novo'); });
        for (var i = antes + 1; i <= agora; i++) {
          desenho.querySelector('.o-volta--' + i + ' .o-planeta').classList.add('o-planeta--novo');
        }
        rotulo();
      });

      categoria.addEventListener('change', function () {
        desenho.dataset.estagio = categoria.value;
        document.getElementById('mostra-categoria').textContent = categorias[categoria.value];
        rotulo();
      });

      // Mesma leitura do app: começa com "posit" ou "+" é positiva; "negat", "-" ou "−" é negativa.
      polaridade.addEventListener('input', function () {
        var texto = polaridade.value.trim().toLowerCase();
        desenho.classList.toggle('o-grafico--positiva', /^(posit|\+)/.test(texto));
        desenho.classList.toggle('o-grafico--negativa', /^(negat|-|−)/.test(texto));
      });

      function luminancia(hex) {
        var canais = [1, 3, 5].map(function (i) {
          var v = parseInt(hex.slice(i, i + 2), 16) / 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
      }

      // Cor escura demais sumiria no fundo: sobe o brilho, sem trocar o tom, até dar para ver.
      function clarear(hex) {
        var cor = hex;
        for (var passo = 0; passo < 16 && luminancia(cor) < 0.1; passo++) {
          cor = '#' + [1, 3, 5].map(function (i) {
            var v = parseInt(cor.slice(i, i + 2), 16);
            return Math.min(255, Math.round(v * 1.22 + 3)).toString(16).padStart(2, '0');
          }).join('');
        }
        return cor;
      }

      function aplicarCores() {
        var claras = [];
        campos.forEach(function (campo, i) {
          var usada = clarear(campo.value);
          if (usada !== campo.value) claras.push(nomes[i]);
          desenho.style.setProperty('--cor-' + (i + 1), usada);
        });
        desenho.dataset.cores = 'sim';
        aviso.hidden = claras.length === 0;
        aviso.textContent = claras.length
          ? 'A cor ' + claras.join(' e a ') + ' é escura demais para o fundo: no desenho ela aparece mais clara. O código guardado continua o que você escolheu.'
          : '';
      }

      campos.forEach(function (campo) { campo.addEventListener('input', aplicarCores); });
      document.querySelectorAll('.atalho').forEach(function (botao) {
        botao.addEventListener('click', function () {
          botao.dataset.cores.split(',').forEach(function (cor, i) { campos[i].value = cor; });
          aplicarCores();
        });
      });
      document.getElementById('cores-padrao').addEventListener('click', function () {
        delete desenho.dataset.cores;
        aviso.hidden = true;
      });
    })();
  </script>
</body>
</html>
"""


def pagina():
    principal = desenho([1, 2, 3, 4], est=3, nivel=3, ident="energia-principal")
    exemplos = [
        desenho([4], est=4, nivel=5, pol="positiva", cores=("#FFD27A", "#F5A623", "#FFE7A8")),
        desenho([3], est=3, nivel=3, pol="negativa", cores=("#7BD389", "#74A8FF", "#F4F0FF")),
        desenho([2], est=2, nivel=2, cores=("#E5486B", "#E5486B", "#E5486B")),
    ]
    html = PAGINA.replace("@@CSS@@", CSS.replace("@@REGRAS@@", regras_de_nivel()))
    html = html.replace("@@PRINCIPAL@@", principal)
    for n, svg in enumerate(exemplos, 1):
        html = html.replace(f"@@EX{n}@@", svg)
    return html


if __name__ == "__main__":
    for saida in (sys.stdout, sys.stderr):
        if hasattr(saida, "reconfigure"):
            saida.reconfigure(encoding="utf-8")
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as arquivo:
        arquivo.write(pagina())
    print(f"{sys.argv[1]}: {os.path.getsize(sys.argv[1]) // 1024} KB")
