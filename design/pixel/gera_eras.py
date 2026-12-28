#!/usr/bin/env python3
# Pacotes de era (UI.9, spec de interface 3.2 e 3.4): a moldura dourada com
# filigrana, em 9 fatias (F16.4), com a joia de cada era nos cantos, e as peças
# comuns às eras: estrela polar, estandarte da facção e estrela de reset. O
# desenho aprovado está em design/modelos/gera_arte.py. Nada é copiado das
# imagens de referência.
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

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "modelos"))
sys.path.insert(0, AQUI)

import gera_arte as arte  # noqa: E402
from gera_icone_app import estrela4  # noqa: E402
from gera_icones_v2 import circ, mascara, menos, poli, rect, sombrear, uniao  # noqa: E402

# As quatro camadas das famílias de pixel.css.
FAMILIA = {
    "sol": {"o": "#4E2606", "b": "#F5A623", "s": "#B8560F", "h": "#FFE7A8"},
    "lua": {"o": "#1C1248", "b": "#8B6CFF", "s": "#5A3FC2", "h": "#E6DDFF"},
}

# 1 unidade da grade = 2 px na tela.
ESCALA = 2


# ---------- saída SVG ----------

def svg_pixels(largura, altura, pixels):
    """pixels: {(x, y): cor}. Um path por cor, com um retângulo por trecho seguido da linha."""
    por_cor = {}
    for y in range(altura):
        x = 0
        while x < largura:
            cor, inicio = pixels.get((x, y)), x
            while x < largura and pixels.get((x, y)) == cor:
                x += 1
            if cor:
                por_cor.setdefault(cor, []).append(f"M{inicio} {y}h{x - inicio}v1h-{x - inicio}z")
    caminhos = "".join(f'<path fill="{cor}" d="{"".join(d)}"/>' for cor, d in por_cor.items())
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{largura}" height="{altura}" '
            f'viewBox="0 0 {largura} {altura}" shape-rendering="crispEdges">{caminhos}</svg>')


def svg_tela(tela):
    """Uma peça de gera_arte.py em SVG."""
    return svg_pixels(tela.largura, tela.altura,
                      {(x, y): cor for y, linha in enumerate(tela.px) for x, cor in enumerate(linha) if cor})


def pixels_sombreados(fn, n, familia):
    grupos = sombrear(mascara(fn, n), n)
    cores = FAMILIA[familia]
    return {xy: cores[classe] for classe, lista in grupos.items() for xy in lista}


def url_svg(svg):
    return f'url("data:image/svg+xml,{quote(svg, safe=" =:/,;")}")'


# ---------- moldura de 9 fatias ----------
# Grade 48 × 48, fatia de 16: os cantos ficam fixos e as bordas esticam. O fio e
# a filigrana são os mesmos em todas as eras; a era troca só a joia do canto.

FATIA = 16


def moldura_medieval():
    """A do modelo aprovado: losango dourado com o miolo da Lua."""
    return arte.moldura()


def moldura_cosmica():
    """A mesma moldura, com uma estrela de quatro pontas da Lua no lugar do losango."""
    t = arte.moldura()
    for y in range(9):
        for x in range(9):
            if estrela4(4.5, 4.5, 4.4, 2.2)(x + 0.5, y + 0.5):
                t.px[y][x] = None
    # os fios de fora encostam na estrela
    t.chapado(uniao(rect(7, 3, 9, 4), rect(3, 7, 4, 9)), arte.OURO)
    t.chapado(estrela4(4.5, 4.5, 4.4, 1.3), "#C4B5FF")
    t.chapado(rect(3, 3, 6, 6), "#C4B5FF")
    t.chapado(rect(4, 4, 5, 5), "#FFFFFF")
    t.espelhar()
    return t


# ---------- peças comuns às eras ----------
# slot: (peça, legenda). As estrelas de reset valem também no modo sóbrio.

COMUNS = {
    "--ornamento-estrela": (arte.estrela_polar(11), "Estrela polar dos títulos (11 × 11)"),
    "--ornamento-estrela-mini": (arte.estrela_polar(9), "Estrela dos botões (9 × 9)"),
    "--ornamento-estandarte-solar": (arte.estandarte("sol"), "Estandarte Solar (28 × 46)"),
    "--ornamento-estandarte-lunar": (arte.estandarte("lua"), "Estandarte Lunar (28 × 46)"),
    "--estrela-reset": (arte.reset(True), "Reset feito (9 × 9)"),
    "--estrela-reset-apagada": (arte.reset(False), "Reset por fazer (9 × 9)"),
}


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
        "moldura": svg_tela(moldura_medieval()),
        "ilustracao": ilustracao(forma_castelo, "sol"),
        "legenda": "Castelo (família Sol)",
    },
    "cosmico": {
        "nome": "Cósmica",
        "moldura": svg_tela(moldura_cosmica()),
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
        ":root[data-era] {",
    ]
    linhas += [f"  {slot}: {url_svg(svg_tela(peca))};" for slot, (peca, _legenda) in COMUNS.items()]
    linhas += ["}", ""]
    for era, pacote in ERAS.items():
        linhas += [
            f":root[data-era='{era}'] {{",
            f"  --ornamento-moldura: {url_svg(pacote['moldura'])} {FATIA} / {FATIA * ESCALA}px / 0 stretch;",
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
    <figure><div class="moldura-grande">{pacote['moldura']}</div><figcaption>Moldura (9 fatias, 48 × 48)</figcaption></figure>
    <figure><div class="ilustracao">{pacote['ilustracao']}</div><figcaption>{html.escape(pacote['legenda'])}</figcaption></figure>
  </div>
  <div class="cartao" style="border-image: {moldura_css} {FATIA} / {FATIA * ESCALA}px / 0 stretch;">
    <h3>Atributos</h3>
    <p>Moldura aplicada num cartão, no tamanho real.</p>
  </div>
</section>""")
    pecas = "".join(
        f'<figure><div class="peca">{svg_tela(peca)}</div><figcaption>{html.escape(legenda)}</figcaption></figure>'
        for peca, legenda in COMUNS.values())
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
  .moldura-grande svg {{ width: 192px; height: 192px; }}
  .peca svg {{ zoom: 4; }}
  .ilustracao svg {{ width: 192px; height: 192px; }}
  .cartao {{ margin-top: 16px; max-width: 360px; background: #161233; padding: 16px 20px;
            border: 6px solid transparent; background-clip: padding-box; }}
</style>
</head>
<body>
<h1>Rascunho das eras (UI.9)</h1>
<p>Moldura e ilustração de cada era, e as peças comuns às duas, desenhadas por
primitivas. Tamanho ampliado em cima; tamanho real no cartão.</p>
{''.join(blocos)}
<h2>Peças comuns às eras</h2>
<div class="linha">{pecas}</div>
</body>
</html>
"""


if __name__ == "__main__":
    modo, destino = sys.argv[1], sys.argv[2]
    conteudo = css() if modo == "css" else pagina()
    with open(destino, "w", encoding="utf-8", newline="\n") as arquivo:
        arquivo.write(conteudo)
    print(f"gerado em {destino}")
