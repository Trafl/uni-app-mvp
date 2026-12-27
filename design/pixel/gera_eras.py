#!/usr/bin/env python3
# Pacotes de era (UI.9, spec de interface 3.2 e 3.4): moldura de 9 fatias,
# filete de título e ilustração de cada era, em pixel, com as primitivas e o
# sombreamento do rascunho v2 (gera_icones_v2.py). Nada é copiado das imagens
# de referência.
#
# Uso:
#   python design/pixel/gera_eras.py css src/ui/eras.css
#   python design/pixel/gera_eras.py pagina design/pixel/eras-rascunho.html
#
# eras.css preenche os slots de tokens.css por [data-era]. Os componentes só
# leem os slots: uma era nova é um pacote novo aqui, sem editar componente.
import html
import math
import os
import sys
from urllib.parse import quote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from gera_icones_v2 import anel, circ, mascara, menos, poli, rect, sombrear, uniao  # noqa: E402

# Cores: as de tokens.ts e as quatro camadas das famílias de pixel.css.
COR = {
    "sol-300": "#FFD27A", "sol-500": "#F5A623", "sol-700": "#B8560F",
    "lua-300": "#C4B5FF", "lua-500": "#8B6CFF", "lua-800": "#2A1F55",
    "lua-sombra": "#5A3FC2",
}
FAMILIA = {
    "sol": {"o": "#4E2606", "b": "#F5A623", "s": "#B8560F", "h": "#FFE7A8"},
    "lua": {"o": "#1C1248", "b": "#8B6CFF", "s": "#5A3FC2", "h": "#E6DDFF"},
}

# 1 unidade da grade = 2 px na tela.
ESCALA = 2


# ---------- saída SVG ----------

def svg_pixels(largura, altura, pixels):
    """pixels: {(x, y): cor}. Agrupa por cor num path por cor."""
    por_cor = {}
    for (x, y), cor in sorted(pixels.items(), key=lambda item: (item[0][1], item[0][0])):
        por_cor.setdefault(cor, []).append(f"M{x} {y}h1v1h-1z")
    caminhos = "".join(f'<path fill="{cor}" d="{"".join(d)}"/>' for cor, d in por_cor.items())
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{largura}" height="{altura}" '
            f'viewBox="0 0 {largura} {altura}" shape-rendering="crispEdges">{caminhos}</svg>')


def pixels_sombreados(fn, n, familia):
    grupos = sombrear(mascara(fn, n), n)
    cores = FAMILIA[familia]
    return {xy: cores[classe] for classe, lista in grupos.items() for xy in lista}


def url_svg(svg):
    return f'url("data:image/svg+xml,{quote(svg, safe=" =:/,;")}")'


# ---------- moldura de 9 fatias ----------
# Grade 12 × 12, fatia de 4: os cantos ficam fixos e as bordas esticam.
# canto: linhas de cima para baixo do canto superior esquerdo (4 × 4), com a
# cor de cada letra; '.' é transparente. Os outros cantos são espelhos.

N_MOLDURA = 12
FATIA = 4


def moldura(canto, cores, borda):
    pixels = {}
    for y, linha in enumerate(canto):
        for x, letra in enumerate(linha):
            if letra == ".":
                continue
            cor = cores[letra]
            ultimo = N_MOLDURA - 1
            for px, py in ((x, y), (ultimo - x, y), (x, ultimo - y), (ultimo - x, ultimo - y)):
                pixels[(px, py)] = cor
    # Bordas: a linha do canto continua reta pelo meio.
    for i in range(FATIA, N_MOLDURA - FATIA):
        for profundidade, letra in enumerate(borda):
            if letra == ".":
                continue
            cor = cores[letra]
            ultimo = N_MOLDURA - 1
            pixels[(i, profundidade)] = cor
            pixels[(i, ultimo - profundidade)] = cor
            pixels[(profundidade, i)] = cor
            pixels[(ultimo - profundidade, i)] = cor
    return svg_pixels(N_MOLDURA, N_MOLDURA, pixels)


# Medieval: borda dourada escura (--sol-700), canto recortado em dois degraus
# e uma pedra de ouro (--sol-300) no canto.
MOLDURA_MEDIEVAL = moldura(
    ["..oo",
     ".o..",
     "o.d.",
     "o..."],
    {"o": COR["sol-700"], "d": COR["sol-300"]},
    "o",
)

# Cósmica: linha fina de metal escuro (sombra da Lua), canto em um degrau e
# uma estrela (--lua-300) no canto.
MOLDURA_COSMICA = moldura(
    [".ooo",
     "o...",
     "o.e.",
     "o..."],
    {"o": COR["lua-sombra"], "e": COR["lua-300"]},
    "o",
)


# ---------- canto da moldura (F14.2, 7 × 7) ----------
# Joia nos cantos da moldura dourada da proposta D: a moldura é a mesma em
# todas as eras; a era troca só este desenho.

def canto(linhas, cores):
    pixels = {}
    for y, linha in enumerate(linhas):
        for x, letra in enumerate(linha):
            if letra != ".":
                pixels[(x, y)] = cores[letra]
    return svg_pixels(len(linhas[0]), len(linhas), pixels)


# Medieval: losango de ouro com brilho.
CANTO_MEDIEVAL = canto(
    ["...o...",
     "..ooo..",
     ".oohoo.",
     "oohhhoo",
     ".oohoo.",
     "..ooo..",
     "...o..."],
    {"o": COR["sol-500"], "h": COR["sol-300"]},
)

# Cósmica: estrela de quatro pontas da Lua.
CANTO_COSMICO = canto(
    ["...o...",
     "...o...",
     "..oho..",
     "oohhhoo",
     "..oho..",
     "...o...",
     "...o..."],
    {"o": COR["lua-300"], "h": "#FFFFFF"},
)


# ---------- filete de título (48 × 5) ----------

def filete_medieval():
    pixels = {}
    losango = poli([(2.5, 0), (5, 2.5), (2.5, 5), (0, 2.5)])
    for y in range(5):
        for x in range(6):
            if losango(x + 0.5, y + 0.5):
                borda = not (losango(x - 0.5, y + 0.5) and losango(x + 1.5, y + 0.5)
                             and losango(x + 0.5, y - 0.5) and losango(x + 0.5, y + 1.5))
                pixels[(x, y)] = COR["sol-700"] if borda else COR["sol-500"]
    for x in range(7, 44):
        pixels[(x, 2)] = COR["sol-700"]
    pixels[(45, 2)] = COR["sol-700"]
    pixels[(47, 2)] = COR["sol-700"]
    return svg_pixels(48, 5, pixels)


def filete_cosmico():
    pixels = {}
    orbita = anel(2.5, 2.5, 2.5, 1)
    for y in range(5):
        for x in range(5):
            if orbita(x + 0.5, y + 0.5):
                pixels[(x, y)] = COR["lua-500"]
    pixels[(2, 2)] = COR["lua-300"]
    for x in range(7, 40):
        pixels[(x, 2)] = COR["lua-sombra"]
    pixels[(43, 1)] = COR["lua-300"]
    pixels[(46, 3)] = COR["lua-300"]
    return svg_pixels(48, 5, pixels)


# ---------- ilustrações (48 × 48) ----------
# Fora do app desde a F16.10 (o cabeçalho da ficha perdeu o castelo e o
# planeta). As formas ficam aqui, e na página de rascunho, para as cenas da F16.7.

def forma_castelo(n):
    # Torre de menagem entre duas torres, com ameias, portão em arco,
    # janelas e uma bandeira. Tudo em proporção de n.
    u = n / 48
    def r(x0, y0, x1, y1):
        return rect(x0 * u, y0 * u, x1 * u, y1 * u)
    torre_esq = r(4, 16, 15, 44)
    torre_dir = r(33, 16, 44, 44)
    ameias_esq = uniao(r(4, 12, 7, 16), r(8, 12, 11, 16), r(12, 12, 15, 16))
    ameias_dir = uniao(r(33, 12, 36, 16), r(37, 12, 40, 16), r(41, 12, 44, 16))
    menagem = r(15, 22, 33, 44)
    ameias_meio = uniao(r(15, 18, 18, 22), r(20, 18, 23, 22), r(25, 18, 28, 22), r(30, 18, 33, 22))
    mastro = r(23.5, 6, 25, 18)
    bandeira = poli([(25 * u, 6 * u), (33 * u, 8.5 * u), (25 * u, 11 * u)])
    portao = uniao(r(20, 34, 28, 44), circ(24 * u, 34 * u, 4 * u))
    janelas = uniao(r(8, 22, 11, 27), r(37, 22, 40, 27), r(22, 26, 26, 29))
    castelo = uniao(torre_esq, torre_dir, ameias_esq, ameias_dir, menagem, ameias_meio,
                    mastro, bandeira)
    return menos(castelo, portao, janelas)


def forma_planeta(n):
    # Planeta com anel inclinado e três estrelas.
    c = n / 2
    R = n * 0.24
    disco = circ(c, c, R)

    def elipse(rx, ry, ang):
        cos, sen = math.cos(ang), math.sin(ang)
        def dentro(x, y):
            dx, dy = x - c, y - c
            xr, yr = dx * cos + dy * sen, -dx * sen + dy * cos
            return (xr / rx) ** 2 + (yr / ry) ** 2 <= 1
        return dentro

    ang = -0.35
    anel_fora = elipse(n * 0.46, n * 0.13, ang)
    anel_dentro = elipse(n * 0.38, n * 0.07, ang)
    faixa = menos(anel_fora, anel_dentro)

    # O anel passa atrás do planeta na metade de cima.
    def atras(x, y):
        dx, dy = x - c, y - c
        return -dx * math.sin(ang) + dy * math.cos(ang) < 0
    anel = lambda x, y: faixa(x, y) and not (disco(x, y) and atras(x, y))  # noqa: E731
    planeta = menos(disco, lambda x, y: faixa(x, y) and not atras(x, y) and disco(x, y))

    estrelas = uniao(circ(n * 0.14, n * 0.16, max(0.9, n / 30)),
                     circ(n * 0.86, n * 0.82, max(0.9, n / 30)),
                     circ(n * 0.84, n * 0.14, max(0.6, n / 44)))
    return uniao(planeta, anel, estrelas)


def ilustracao(fn, familia):
    return svg_pixels(48, 48, pixels_sombreados(fn(48), 48, familia))


# ---------- pacotes ----------

ERAS = {
    "medieval": {
        "nome": "Medieval",
        "moldura": MOLDURA_MEDIEVAL,
        "filete": filete_medieval(),
        "canto": CANTO_MEDIEVAL,
        "ilustracao": ilustracao(forma_castelo, "sol"),
        "legenda": "Castelo (família Sol)",
    },
    "cosmico": {
        "nome": "Cósmica",
        "moldura": MOLDURA_COSMICA,
        "filete": filete_cosmico(),
        "canto": CANTO_COSMICO,
        "ilustracao": ilustracao(forma_planeta, "lua"),
        "legenda": "Planeta com anel (família Lua)",
    },
}


def css():
    linhas = [
        "/* Gerado por design/pixel/gera_eras.py. Não editar à mão.",
        "   Pacotes de era (UI.9): preenchem os slots de ornamento de tokens.css.",
        "   O modo sóbrio (tokens.css) esvazia os mesmos slots. */",
        "",
    ]
    for era, pacote in ERAS.items():
        px_fatia = FATIA * ESCALA
        linhas += [
            f":root[data-era='{era}'] {{",
            f"  --ornamento-moldura: {url_svg(pacote['moldura'])} {FATIA} / {px_fatia}px / 0 stretch;",
            "  --ornamento-moldura-raio: 0;",
            f"  --ornamento-cabecalho: {url_svg(pacote['filete'])};",
            f"  --ornamento-cabecalho-tamanho: {48 * ESCALA}px {5 * ESCALA}px;",
            f"  --ornamento-cabecalho-espaco: {5 * ESCALA + 6}px;",
            f"  --ornamento-canto: {url_svg(pacote['canto'])};",
            "}",
            "",
        ]
    return "\n".join(linhas)


def pagina():
    blocos = []
    for era, pacote in ERAS.items():
        moldura_css = url_svg(pacote["moldura"]).replace('"', "'")
        blocos.append(f"""
<section class="era">
  <h2>{html.escape(pacote['nome'])}</h2>
  <div class="linha">
    <figure><div class="moldura-grande">{pacote['moldura']}</div><figcaption>Moldura (9 fatias, 12 × 12)</figcaption></figure>
    <figure><div class="filete">{pacote['filete']}</div><figcaption>Filete de título (48 × 5)</figcaption></figure>
    <figure><div class="canto">{pacote['canto']}</div><figcaption>Canto da moldura (7 × 7)</figcaption></figure>
    <figure><div class="ilustracao">{pacote['ilustracao']}</div><figcaption>{html.escape(pacote['legenda'])}</figcaption></figure>
  </div>
  <div class="cartao" style="border-image: {moldura_css} {FATIA} / {FATIA * ESCALA}px / 0 stretch;">
    <h3>Atributos</h3>
    <div class="filete-uso">{pacote['filete']}</div>
    <p>Moldura e filete aplicados num cartão, no tamanho real.</p>
  </div>
</section>""")
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rascunho das eras (UI.9)</title>
<style>
  :root {{ color-scheme: dark; }}
  body {{ margin: 0; background: #0C0A1D; color: #F4F0FF;
         font-family: Inter, system-ui, sans-serif; padding: 16px; }}
  h1, h2, h3 {{ font-family: Cinzel, Georgia, serif; color: #FFD27A; }}
  h1 {{ font-size: 22px; }} h2 {{ font-size: 18px; margin-top: 32px; }} h3 {{ margin: 0; font-size: 16px; }}
  p {{ color: #B7AED6; }}
  .linha {{ display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end; }}
  figure {{ margin: 0; background: #161233; border: 1px solid #2A1F55; border-radius: 8px;
           padding: 12px; display: grid; gap: 8px; justify-items: center; }}
  figcaption {{ font-size: 13px; color: #B7AED6; }}
  .moldura-grande svg {{ width: 96px; height: 96px; }}
  .filete svg {{ width: 192px; height: 20px; }}
  .canto svg {{ width: 56px; height: 56px; }}
  .ilustracao svg {{ width: 192px; height: 192px; }}
  .cartao {{ margin-top: 16px; max-width: 360px; background: #161233; padding: 16px 20px;
            border: 8px solid transparent; }}
  .filete-uso svg {{ width: 96px; height: 10px; display: block; margin-top: 6px; }}
</style>
</head>
<body>
<h1>Rascunho das eras (UI.9)</h1>
<p>Moldura, filete e ilustração de cada era, desenhados por primitivas e com o
sombreamento do rascunho v2. Tamanho ampliado em cima; tamanho real no cartão.</p>
{''.join(blocos)}
</body>
</html>
"""


if __name__ == "__main__":
    modo, destino = sys.argv[1], sys.argv[2]
    conteudo = css() if modo == "css" else pagina()
    with open(destino, "w", encoding="utf-8", newline="\n") as arquivo:
        arquivo.write(conteudo)
    print(f"gerado em {destino}")
