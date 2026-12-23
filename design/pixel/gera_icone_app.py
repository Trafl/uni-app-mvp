#!/usr/bin/env python3
"""Ícone do app (F16.3): o Sol e a Lua juntos, em pixel art.

Uso:
    python design/pixel/gera_icone_app.py exportar public
    python design/pixel/gera_icone_app.py rascunho design/pixel/icone-app-rascunho.html [pasta]

"exportar" grava em public/ os arquivos do ícone escolhido (o Abraço):
icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png,
favicon-32.png, icon.svg e badge-96.png.

"rascunho" escreve a página com as três composições que o dono comparou
(Abraço, Eclipse e Metades). Com a pasta opcional, grava também o PNG de cada
uma e uma folha de conferência.

As formas usam as primitivas e as famílias de cor de gera_icones_v2.py. Só a
biblioteca padrão: o PNG é escrito à mão, com zlib e struct.
"""
import base64
import html
import math
import os
import random
import struct
import sys
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gera_icones_v2 import anel, circ, mascara, menos, poli, sombrear, uniao  # noqa: E402

N = 64  # grade da arte; a 512 px cada célula tem 8 px

# contorno (o), base (b), sombra (s) e luz (h), como nos ícones do app
PALETAS = {
    "sol": {"o": "#4E2606", "b": "#F5A623", "s": "#B8560F", "h": "#FFE7A8"},
    "lua": {"o": "#1C1248", "b": "#8B6CFF", "s": "#5A3FC2", "h": "#E6DDFF"},
    "cratera": {"o": "#4A33AE", "b": "#5A3FC2", "s": "#5A3FC2", "h": "#4A33AE"},
    "polar": {"o": "#F5A623", "b": "#FFE7A8", "s": "#FFD27A", "h": "#FFFFFF"},
    "raio": {"o": "#B8560F", "b": "#F5A623", "s": "#F5A623", "h": "#FFE7A8"},
    "ponto": {"o": "#FFD27A", "b": "#FFD27A", "s": "#FFD27A", "h": "#FFD27A"},
    "traco": {"o": "#B8560F", "b": "#B8560F", "s": "#B8560F", "h": "#B8560F"},
}
# do fundo do app (#0C0A1D) até um violeta um pouco mais claro, no centro
TONS_FUNDO = ["#0C0A1D", "#120E2A", "#191338", "#211A49"]
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
# estrelas do fundo: (parcela acumulada, cor)
ESTRELAS = [(0.58, "#2A1F55"), (0.84, "#5A3FC2"), (0.95, "#C4B5FF"), (1.0, "#FFD27A")]


# ---------- formas ----------

def intersecao(a, b):
    return lambda x, y: a(x, y) and b(x, y)


def raios(cx, cy, base, longo, curto, quais=None, largura=1.0):
    """Coroa de 16 raios, longos e curtos alternados, como no Sol do app."""
    formas = []
    for i in range(16):
        ang = i * math.pi / 8
        if quais and not quais(ang):
            continue
        ponta = longo if i % 2 == 0 else curto
        meio = (0.13 if i % 2 == 0 else 0.09) * largura
        formas.append(poli([
            (cx + base * math.cos(ang - meio), cy + base * math.sin(ang - meio)),
            (cx + ponta * math.cos(ang), cy + ponta * math.sin(ang)),
            (cx + base * math.cos(ang + meio), cy + base * math.sin(ang + meio)),
        ]))
    return uniao(*formas)


def estrela4(cx, cy, braco, miolo):
    """Estrela polar: quatro pontas."""
    return poli([(cx, cy - braco), (cx + miolo, cy - miolo), (cx + braco, cy),
                 (cx + miolo, cy + miolo), (cx, cy + braco), (cx - miolo, cy + miolo),
                 (cx - braco, cy), (cx - miolo, cy - miolo)])


def luz_de_cima(cx, cy, r):
    """Região que fica na cor base; o resto do disco escurece (embaixo e à direita)."""
    return circ(cx - r * 0.2, cy - r * 0.2, r * 0.9)


# ---------- composições: lista de (forma, família, região de luz ou None) ----------

def abraco():
    # A abertura da Lua é larga para o Sol caber folgado. A estrela polar fica
    # a menos de 34 células do centro, para não ser cortada pela máscara do Android.
    lua = menos(circ(29, 34, 25), circ(40.5, 30.5, 22))
    crateras = uniao(circ(11.5, 38, 2.6), circ(15.5, 24, 1.8), circ(22, 51, 2.0))
    r = 18.5
    coroa = raios(41, 31, r * 0.68, r, r * 0.84, largura=1.6)
    return [
        (lua, "lua", luz_de_cima(29, 34, 25)),
        (crateras, "cratera", None),
        (coroa, "raio", None),
        (circ(41, 31, r * 0.56), "sol", luz_de_cima(41, 31, r * 0.56)),
        # o anel do Sol do app, em traço fino: recortado, o miolo ficava quadrado
        (anel(41, 31, r * 0.36, 1.2), "traco", None),
        (estrela4(53.5, 10.5, 4.5, 1.2), "polar", None),
    ]


def eclipse():
    crateras = uniao(circ(31, 25, 2.6), circ(40, 33, 2.0), circ(34, 36, 1.4), circ(42, 22, 1.5))
    return [
        (raios(32, 32, 17.8, 28, 23.5), "raio", None),
        (circ(32, 32, 15.5), "sol", None),
        (circ(36, 28.5, 14.5), "lua", luz_de_cima(36, 28.5, 14.5)),
        (crateras, "cratera", None),
    ]


def metades():
    # a diagonal vai do alto à direita até embaixo à esquerda
    def lado_sol(x, y):
        return (x - 32) + (y - 32) < 0

    def lado_lua(x, y):
        return (x - 32) + (y - 32) >= 0

    disco = circ(32, 32, 17.5)
    coroa = raios(32, 32, 20.5, 29, 25, quais=lambda a: math.cos(a) + math.sin(a) < -0.2)
    crateras = uniao(circ(40, 35, 2.6), circ(34, 43, 1.9), circ(43, 42, 1.3))
    pontos = uniao(estrela4(56.5, 35.5, 1.6, 0.6), estrela4(39.5, 56.5, 1.6, 0.6),
                   circ(47.5, 58.5, 0.6), circ(58.5, 44.5, 0.6))
    return [
        (coroa, "raio", None),
        (intersecao(disco, lado_sol), "sol", None),
        (intersecao(disco, lado_lua), "lua", luz_de_cima(32, 32, 17.5)),
        (crateras, "cratera", None),
        (pontos, "ponto", None),
        (estrela4(52, 50, 5.5, 1.4), "polar", None),
    ]


COMPOSICOES = [
    ("A", "Abraço", abraco,
     "A Lua crescente envolve o Sol, com a estrela polar no alto. "
     "Os dois emblemas do app aparecem inteiros."),
    ("B", "Eclipse", eclipse,
     "A Lua passa na frente do Sol e sobra a coroa de raios em volta."),
    ("C", "Metades", metades,
     "Um disco só, dividido na diagonal: metade Sol, com raios, "
     "metade Lua, com crateras e estrelas."),
]
# Escolha do dono em 23/12/2026: o Abraço, com o Sol maior.
ESCOLHIDA = "A"
# No ícone maskable a arte ocupa 384 dos 512 px. Assim tudo fica dentro do
# círculo central de 80%, que nenhuma máscara de sistema corta.
ESCALA_MASCARAVEL = 6


# ---------- pintura ----------

def fundo(celulas):
    """Céu do app: brilho violeta pontilhado no centro e estrelas espalhadas."""
    centro = celulas / 2
    tela = []
    for y in range(celulas):
        linha = []
        for x in range(celulas):
            d = math.hypot(x + 0.5 - centro, y + 0.5 - centro) / (celulas * 0.6)
            brilho = max(0.0, 1 - d) ** 1.3 * (len(TONS_FUNDO) - 1)
            nivel = int(brilho + (BAYER[y % 4][x % 4] + 0.5) / 16)
            linha.append(TONS_FUNDO[min(nivel, len(TONS_FUNDO) - 1)])
        tela.append(linha)
    sorteio = random.Random(1)
    for _ in range(celulas * celulas // 60):
        x = int(sorteio.random() * celulas)
        y = int(sorteio.random() * celulas)
        r = sorteio.random()
        tela[y][x] = next(cor for limite, cor in ESTRELAS if r <= limite)
    return tela


def pintar(tela, forma, familia, luz, desloc):
    paleta = PALETAS[familia]
    for codigo, pontos in sombrear(mascara(forma, N), N).items():
        for x, y in pontos:
            cor = paleta[codigo]
            if codigo == "b" and luz and not luz(x + 0.5, y + 0.5):
                cor = paleta["s"]
            tela[y + desloc][x + desloc] = cor


def render(camadas, tamanho=512, escala=8):
    """Linhas RGB (bytes) do ícone. Com escala menor que tamanho/64, sobra céu em volta."""
    celulas = max(N, -(-tamanho // escala))
    if (celulas - N) % 2:
        celulas += 1
    tela = fundo(celulas)
    for forma, familia, luz in camadas:
        pintar(tela, forma, familia, luz, (celulas - N) // 2)
    sobra = (celulas * escala - tamanho) // 2
    linhas = []
    for linha in tela:
        faixa = b"".join(bytes.fromhex(cor[1:]) * escala for cor in linha)
        linhas.extend([faixa[sobra * 3:(sobra + tamanho) * 3]] * escala)
    return linhas[sobra:sobra + tamanho]


def reduzir(linhas, fator):
    """Reduz pela média de blocos, como o sistema faz ao mostrar o ícone menor."""
    tamanho = len(linhas) // fator
    area = fator * fator
    saida = []
    for linha_y in range(tamanho):
        soma = [0] * (tamanho * 3)
        for dy in range(fator):
            linha = linhas[linha_y * fator + dy]
            for x in range(tamanho):
                for dx in range(fator):
                    i = (x * fator + dx) * 3
                    soma[x * 3] += linha[i]
                    soma[x * 3 + 1] += linha[i + 1]
                    soma[x * 3 + 2] += linha[i + 2]
        saida.append(bytes(v // area for v in soma))
    return saida


def png(linhas, canais=3):
    """PNG de 8 bits: RGB (canais=3) ou RGBA (canais=4)."""
    largura = len(linhas[0]) // canais

    def bloco(tipo, dados):
        return (struct.pack(">I", len(dados)) + tipo + dados
                + struct.pack(">I", zlib.crc32(tipo + dados) & 0xFFFFFFFF))

    bruto = b"".join(b"\x00" + bytes(linha) for linha in linhas)
    return (b"\x89PNG\r\n\x1a\n"
            + bloco(b"IHDR", struct.pack(">IIBBBBB", largura, len(linhas), 8,
                                         2 if canais == 3 else 6, 0, 0, 0))
            + bloco(b"IDAT", zlib.compress(bruto, 9))
            + bloco(b"IEND", b""))


# ---------- folha de conferência (PNG) ----------

def dentro_do_circulo(x, y, t):
    return math.hypot(x - t / 2, y - t / 2) <= t / 2


def dentro_dos_cantos(x, y, t):
    r = t * 0.225
    cx = min(max(x, r), t - r)
    cy = min(max(y, r), t - r)
    return math.hypot(x - cx, y - cy) <= r


def folha(camadas_de_cada):
    margem, coluna = 24, 416
    largura = margem + len(camadas_de_cada) * (coluna + margem)
    altura = margem + 384 + margem + 256 + margem
    tela = [bytearray(bytes.fromhex("2A2640") * largura) for _ in range(altura)]

    def colar(linhas, x0, y0, dentro):
        t = len(linhas)
        for y, linha in enumerate(linhas):
            for x in range(t):
                if dentro(x + 0.5, y + 0.5, t):
                    tela[y0 + y][(x0 + x) * 3:(x0 + x) * 3 + 3] = linha[x * 3:x * 3 + 3]

    for i, camadas in enumerate(camadas_de_cada):
        x0 = margem + i * (coluna + margem)
        colar(render(camadas, 384, 6), x0, margem, dentro_dos_cantos)
        y1 = margem + 384 + margem
        colar(reduzir(render(camadas, 512, ESCALA_MASCARAVEL), 2), x0, y1, dentro_do_circulo)
        cheio = render(camadas)
        colar(reduzir(cheio, 4), x0 + 272, y1, dentro_dos_cantos)
        colar(reduzir(cheio, 8), x0 + 272, y1 + 144, dentro_dos_cantos)
        colar(reduzir(cheio, 16), x0 + 352, y1 + 144, dentro_dos_cantos)
    return tela


# ---------- arquivos do app ----------

def svg_favicon(camadas):
    """A arte sobre o fundo liso do app, em retângulos por cor (sem as estrelas do fundo)."""
    tela = [[None] * N for _ in range(N)]
    for forma, familia, luz in camadas:
        pintar(tela, forma, familia, luz, 0)
    por_cor = {}
    for y, linha in enumerate(tela):
        x = 0
        while x < N:
            fim = x
            while fim < N and linha[fim] == linha[x]:
                fim += 1
            if linha[x]:
                por_cor.setdefault(linha[x], []).append(f"M{x} {y}h{fim - x}v1h-{fim - x}z")
            x = fim
    caminhos = "".join(f'<path fill="{cor}" d="{"".join(d)}"/>' for cor, d in por_cor.items())
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}">'
            f'<rect width="{N}" height="{N}" rx="14" fill="{TONS_FUNDO[0]}"/>'
            f'<g shape-rendering="crispEdges">{caminhos}</g></svg>\n')


def silhueta(camadas, tamanho):
    """Linhas RGBA: a arte em branco sobre transparente.

    É o badge da notificação: o Android só usa a transparência e pinta de uma cor.
    """
    formas = [forma for forma, familia, _ in camadas if familia not in ("cratera", "traco")]
    passo = N / tamanho
    linhas = []
    for y in range(tamanho):
        linha = bytearray()
        for x in range(tamanho):
            dentro = any(forma((x + 0.5) * passo, (y + 0.5) * passo) for forma in formas)
            linha += b"\xff\xff\xff\xff" if dentro else b"\x00\x00\x00\x00"
        linhas.append(bytes(linha))
    return linhas


def arquivos_do_app():
    camadas = next(monta for letra, _, monta, _ in COMPOSICOES if letra == ESCOLHIDA)()
    cheio = render(camadas)
    return {
        "icon-512.png": png(cheio),
        "icon-192.png": png(render(camadas, 192, 3)),
        "icon-maskable-512.png": png(render(camadas, 512, ESCALA_MASCARAVEL)),
        # o iPhone quer o ícone opaco e arredonda os cantos por conta própria
        "apple-touch-icon.png": png(render(camadas, 180, 3)),
        "favicon-32.png": png(reduzir(cheio, 16)),
        "icon.svg": svg_favicon(camadas).encode("utf-8"),
        "badge-96.png": png(silhueta(camadas, 96), canais=4),
    }


# ---------- página de rascunho ----------

def imagem(linhas):
    return "data:image/png;base64," + base64.b64encode(png(linhas)).decode("ascii")


def pagina():
    cartoes, na_tela_iphone, na_tela_android = [], [], []
    for letra, nome, monta, texto in COMPOSICOES:
        camadas = monta()
        cheio = imagem(render(camadas))
        com_folga = imagem(render(camadas, 512, ESCALA_MASCARAVEL))
        titulo = html.escape(f"{letra}. {nome}" + (" (escolhido)" if letra == ESCOLHIDA else ""))
        cartoes.append(f"""
<article class="opcao">
  <h2>{titulo}</h2>
  <p>{html.escape(texto)}</p>
  <img class="grande" src="{cheio}" alt="{titulo}, ícone grande">
  <div class="linha">
    <figure><img class="iphone t96" src="{cheio}" alt=""><figcaption>iPhone</figcaption></figure>
    <figure><img class="android t96" src="{com_folga}" alt=""><figcaption>Android</figcaption></figure>
    <figure><img class="iphone t48" src="{cheio}" alt=""><figcaption>48 px</figcaption></figure>
    <figure><img class="t32" src="{cheio}" alt=""><figcaption>Aba</figcaption></figure>
    <figure><img class="t16" src="{cheio}" alt=""><figcaption>16 px</figcaption></figure>
  </div>
</article>""")
        rotulo = html.escape(nome)
        na_tela_iphone.append(
            f'<figure><img class="iphone t60" src="{cheio}" alt=""><figcaption>{rotulo}</figcaption></figure>')
        na_tela_android.append(
            f'<figure><img class="android t60" src="{com_folga}" alt=""><figcaption>{rotulo}</figcaption></figure>')
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rascunho do ícone do app</title>
<style>
  :root {{ color-scheme: dark; }}
  body {{ margin: 0; background: #0C0A1D; color: #F4F0FF;
         font-family: Inter, system-ui, sans-serif; padding: 16px; }}
  h1 {{ font-family: Cinzel, Georgia, serif; color: #FFD27A; font-size: 22px; margin: 8px 0 4px; }}
  h2 {{ font-family: Cinzel, Georgia, serif; color: #FFD27A; font-size: 17px; margin: 0; }}
  h2.secao {{ margin: 28px 0 8px; }}
  p {{ color: #B7AED6; font-size: 14px; line-height: 1.5; max-width: 62ch; margin: 6px 0 12px; }}
  img {{ display: block; image-rendering: auto; }}
  .opcoes {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }}
  .opcao {{ background: #161233; border: 1px solid #2A1F55; border-radius: 8px; padding: 16px; }}
  .opcao p {{ min-height: 4.5em; }}
  .grande {{ width: 100%; max-width: 256px; aspect-ratio: 1; margin: 0 auto 16px;
            border-radius: 22.5%; image-rendering: pixelated; }}
  .linha {{ display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: center; gap: 14px; }}
  figure {{ margin: 0; display: grid; justify-items: center; gap: 6px; }}
  figcaption {{ font-size: 12px; color: #B7AED6; }}
  .iphone {{ border-radius: 22.5%; }}
  .android {{ border-radius: 50%; }}
  .t96 {{ width: 96px; height: 96px; }}
  .t60 {{ width: 60px; height: 60px; }}
  .t48 {{ width: 48px; height: 48px; }}
  .t32 {{ width: 32px; height: 32px; }}
  .t16 {{ width: 16px; height: 16px; }}
  .telas {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }}
  .tela {{ border-radius: 8px; padding: 20px 12px; display: grid; gap: 18px; }}
  .tela .linha {{ gap: 22px; }}
  .tela.escura {{ background: linear-gradient(160deg, #1B2A4A, #3A1F5C 60%, #5A2A4A); }}
  .tela.clara {{ background: linear-gradient(160deg, #BFE3F5, #F7D9C4 60%, #F5C2D0); }}
  .tela.escura figcaption {{ color: #FFFFFF; }}
  .tela.clara figcaption {{ color: #1B1B2A; }}
</style>
</head>
<body>
<h1>Rascunho do ícone do app</h1>
<p>Três jeitos de juntar o Sol e a Lua do UniPolaris num ícone só, em pixel art, com as cores
que o app já usa. O dono escolheu o Abraço em 23/12/2026, com o Sol maior do que no
primeiro rascunho.</p>

<div class="opcoes">{''.join(cartoes)}
</div>

<h2 class="secao">Na tela do celular</h2>
<p>Em cima, como o iPhone mostra (quadrado de cantos redondos). Embaixo, como o Android
costuma mostrar (círculo). Num papel de parede escuro e num claro.</p>
<div class="telas">
  <div class="tela escura">
    <div class="linha">{''.join(na_tela_iphone)}</div>
    <div class="linha">{''.join(na_tela_android)}</div>
  </div>
  <div class="tela clara">
    <div class="linha">{''.join(na_tela_iphone)}</div>
    <div class="linha">{''.join(na_tela_android)}</div>
  </div>
</div>
</body>
</html>
"""


if __name__ == "__main__":
    for saida in (sys.stdout, sys.stderr):
        if hasattr(saida, "reconfigure"):
            saida.reconfigure(encoding="utf-8")
    modo = sys.argv[1] if len(sys.argv) > 2 else ""
    if modo == "exportar":
        pasta = sys.argv[2]
        for nome, conteudo in arquivos_do_app().items():
            with open(os.path.join(pasta, nome), "wb") as arquivo:
                arquivo.write(conteudo)
            print(f"{nome}: {len(conteudo)} bytes")
    elif modo == "rascunho":
        with open(sys.argv[2], "w", encoding="utf-8", newline="\n") as arquivo:
            arquivo.write(pagina())
        print(f"gerado em {sys.argv[2]}")
        if len(sys.argv) > 3:
            pasta = sys.argv[3]
            os.makedirs(pasta, exist_ok=True)
            for letra, _, monta, _ in COMPOSICOES:
                with open(os.path.join(pasta, f"icone-{letra.lower()}.png"), "wb") as arquivo:
                    arquivo.write(png(render(monta())))
            with open(os.path.join(pasta, "icone-folha.png"), "wb") as arquivo:
                arquivo.write(png(folha([monta() for _, _, monta, _ in COMPOSICOES])))
            print(f"PNG de conferência em {pasta}")
    else:
        sys.exit(__doc__)
