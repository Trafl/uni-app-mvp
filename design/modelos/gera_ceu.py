#!/usr/bin/env python3
"""Arte em pixel do céu da segunda rodada (F16.7): céu profundo, planetas e espiral.

Uso:
    python design/modelos/gera_ceu.py design/modelos/arte [pasta_de_previa]
    python design/modelos/gera_ceu.py --app src/ui/ceu [pasta_de_previa]

A primeira forma refaz a arte dos modelos; a segunda, a do app (F16.7): o mesmo
desenho, com as três camadas de estrelas em ladrilhos bem maiores e de tamanhos
diferentes, para a repetição não aparecer nem no computador.

A direção vem das seis imagens que o dono mandou em 26/12/2026
(design/referencias/2026-12-26-fundo-*.jpg): base bem escura, nebulosa em blocos de
pixel, estrelas em cruz com raios, planetas com a sombra em pontilhado e uma espiral
de nuvens. Nada é copiado delas: tudo é desenhado aqui, por conta, com as cores do app
e um ciano que só existe nesta arte.

Grava PNG com transparência no tamanho lógico. As páginas ampliam em múltiplos
inteiros, com image-rendering: pixelated: 2x nas estrelas e nos planetas, 4x na
nebulosa, na espiral e no clarão, que têm o pixel mais grosso. Com a pasta opcional,
grava também uma folha ampliada, só para conferir o desenho.
"""
import math
import os
import random
import struct
import sys
import zlib

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from gera_arte import BAYER, Tela, png  # noqa: E402

# Do mais escuro ao mais claro. Violeta, azul e ouro são os do app; o ciano é só do céu.
VIOLETA = ["#1C1248", "#2A1F55", "#3B2C7A", "#5A3FC2", "#8B6CFF", "#C4B5FF"]
AZUL = ["#12265C", "#1F3A85", "#4A78D6", "#74A8FF", "#DCE9FF"]
CIANO = ["#0E3A4A", "#14606E", "#1B7F8C", "#3CC6C9", "#A8F0EA"]
OURO = ["#4E2606", "#B8560F", "#F5A623", "#FFD27A", "#FFE7A8"]
LILAS = ["#2A1F55", "#5A3FC2", "#8B6CFF", "#C4B5FF", "#E6DDFF"]


# ---------- ruído ----------

def ruido(semente):
    """Ruído suave entre 0 e 1, sempre igual para a mesma semente."""
    nos = {}

    def no(ix, iy):
        chave = (ix, iy)
        if chave not in nos:
            nos[chave] = random.Random(f"{semente}:{ix}:{iy}").random()
        return nos[chave]

    def suave(t):
        return t * t * (3 - 2 * t)

    def f(x, y):
        ix, iy = math.floor(x), math.floor(y)
        fx, fy = suave(x - ix), suave(y - iy)
        a, b, c, d = no(ix, iy), no(ix + 1, iy), no(ix, iy + 1), no(ix + 1, iy + 1)
        return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy

    return f


def fractal(f, x, y, oitavas=3):
    total, peso, soma = 0.0, 1.0, 0.0
    for oitava in range(oitavas):
        total += f(x * 2 ** oitava, y * 2 ** oitava) * peso
        soma += peso
        peso *= 0.5
    return total / soma


# ---------- nebulosa em blocos ----------

def nebulosa_blocos(largura, altura, tons, semente, grao=11.0, corte=0.42, passo=0.04, faixa=False):
    """Nuvem em blocos de cor chapada, sem pontilhado. Some para as bordas do desenho.

    Com `faixa`, a nuvem acompanha a diagonal que sobe da esquerda para a direita.
    """
    t = Tela(largura, altura)
    f = ruido(semente)
    for y in range(altura):
        for x in range(largura):
            u, v = (x + 0.5) / largura, (y + 0.5) / altura
            forca = fractal(f, x / grao, y / grao) - corte
            if faixa:
                forca -= abs(u + v - 1) * 0.3
            # elipse: cheia no meio, apagada na borda, para o corte não aparecer
            longe = math.hypot((u - 0.5) * 2, (v - 0.5) * 2)
            forca -= max(0.0, longe - 0.5) * 0.5
            if forca <= 0:
                continue
            t.px[y][x] = tons[min(len(tons) - 1, int(forca / passo))]
    return t


# ---------- estrelas ----------

def pontos(lado, quantas, semente, cores, altura=None):
    """Ladrilho de estrelas de um pixel. `cores` é uma lista de (cor, peso)."""
    altura = altura or lado
    t = Tela(lado, altura)
    sorteio = random.Random(semente)
    saco = [cor for cor, peso in cores for _ in range(peso)]
    for _ in range(quantas):
        t.ponto(int(sorteio.random() * lado), int(sorteio.random() * altura), sorteio.choice(saco))
    return t


def cruz(t, x, y, braco, cores, diagonal=0):
    """Estrela em cruz: miolo branco e raios de um pixel, que escurecem até a ponta."""
    for d in range(braco, 0, -1):
        cor = cores[min(len(cores) - 1, (d - 1) * len(cores) // braco)]
        for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d)):
            t.ponto(x + dx, y + dy, cor)
    for d in range(diagonal, 0, -1):
        cor = cores[min(len(cores) - 1, 1 + (d - 1) * (len(cores) - 1) // diagonal)]
        for dx, dy in ((d, d), (-d, d), (d, -d), (-d, -d)):
            t.ponto(x + dx, y + dy, cor)
    t.ponto(x, y, "#FFFFFF")


# Do miolo para a ponta.
RAIO_AZUL = ["#DCE9FF", "#74A8FF", "#4A78D6", "#3B2C7A", "#2A1F55"]
RAIO_CIANO = ["#A8F0EA", "#3CC6C9", "#1B7F8C", "#12265C"]
RAIO_OURO = ["#FFF6D8", "#FFD27A", "#B8560F", "#4E2606"]
RAIO_VIOLETA = ["#E6DDFF", "#C4B5FF", "#8B6CFF", "#5A3FC2", "#2A1F55"]


def cruzes(lado, semente, altura=None, vezes=1):
    """Ladrilho com poucas estrelas em cruz: uma grande, três médias e algumas pequenas.

    `vezes` repete o grupo, com outros lugares, num ladrilho maior.
    """
    altura = altura or lado
    t = Tela(lado, altura)
    sorteio = random.Random(semente)
    lista = [(14, RAIO_AZUL, 3), (7, RAIO_CIANO, 0), (6, RAIO_OURO, 2), (6, RAIO_VIOLETA, 0),
             (3, RAIO_VIOLETA, 0), (3, RAIO_AZUL, 0), (3, RAIO_OURO, 0),
             (2, RAIO_CIANO, 0), (2, RAIO_VIOLETA, 0), (2, RAIO_AZUL, 0)]
    postas = []
    for braco, cores, diagonal in lista * vezes:
        for _ in range(200):
            x = braco + 1 + int(sorteio.random() * (lado - 2 * braco - 2))
            y = braco + 1 + int(sorteio.random() * (altura - 2 * braco - 2))
            if all(math.hypot(x - px, y - py) > 34 + braco + pb for px, py, pb in postas):
                break
        postas.append((x, y, braco))
        cruz(t, x, y, braco, cores, diagonal)
    return t


# ---------- planetas ----------

def planeta(raio, tons, semente, anel=None, crateras=0, pintas=None, faixas=0.24):
    """Planeta com a sombra em pontilhado; a luz vem de cima, da esquerda.

    `anel` é (raio_maior, raio_menor, inclinação em graus, cor de dentro, cor de fora).
    """
    if anel:
        maior, menor, graus, cor_dentro, cor_fora = anel
        inclina = math.radians(graus)
        meia_largura = int(math.ceil(maior * abs(math.cos(inclina)) + menor)) + 1
        meia_altura = int(math.ceil(max(raio, maior * abs(math.sin(inclina)) + menor))) + 1
    else:
        meia_largura = meia_altura = raio + 1
    t = Tela(2 * meia_largura, 2 * meia_altura)
    cx, cy = meia_largura, meia_altura
    f = ruido(semente)
    sorteio = random.Random(semente)
    luz_x, luz_y, luz_z = -0.48, -0.56, 0.675
    furos = []
    for _ in range(crateras):
        ang, dist = sorteio.uniform(0, math.tau), sorteio.uniform(0.1, 0.68) * raio
        furos.append((cx + math.cos(ang) * dist, cy + math.sin(ang) * dist, sorteio.uniform(0.11, 0.24) * raio))

    def pinta_anel(frente):
        for y in range(t.altura):
            for x in range(t.largura):
                dx, dy = x + 0.5 - cx, y + 0.5 - cy
                u = dx * math.cos(inclina) + dy * math.sin(inclina)
                v = -dx * math.sin(inclina) + dy * math.cos(inclina)
                if (v >= 0) != frente:
                    continue
                e = math.hypot(u / maior, v / menor)
                if 0.62 <= e < 0.8:
                    t.px[y][x] = cor_dentro
                elif 0.86 <= e <= 1.0:
                    t.px[y][x] = cor_fora

    if anel:
        pinta_anel(False)
    for y in range(t.altura):
        for x in range(t.largura):
            dx, dy = (x + 0.5 - cx) / raio, (y + 0.5 - cy) / raio
            d2 = dx * dx + dy * dy
            if d2 >= 1:
                continue
            luz = max(0.0, dx * luz_x + dy * luz_y + math.sqrt(1 - d2) * luz_z)
            # faixas deitadas, como num planeta de gás
            luz += (fractal(f, x * 0.07, y * 0.5, 2) - 0.5) * faixas
            nivel = int(min(max(luz, 0.0), 0.999) * (len(tons) - 1) + (BAYER[y % 4][x % 4] + 0.5) / 16)
            for fx, fy, fr in furos:
                longe = math.hypot(x + 0.5 - fx, y + 0.5 - fy)
                if longe < fr:
                    nivel -= 1
                elif longe < fr + 1 and (x + 0.5 - fx) + (y + 0.5 - fy) > 0:
                    nivel += 1
            cor = tons[min(max(nivel, 0), len(tons) - 1)]
            if pintas and luz > 0.42 and sorteio.random() < 0.014:
                cor = pintas
            t.px[y][x] = cor
    if anel:
        pinta_anel(True)
    return t


# ---------- espiral e clarão ----------

ESPIRAL = ["#150F33", "#1C1248", "#2A1F55", "#3B2C7A", "#5A3FC2", "#4A78D6", "#3CC6C9", "#A8F0EA", "#FFF6D8"]
CLARAO = ["#1C1248", "#2A1F55", "#3B2C7A", "#5A3FC2", "#4A78D6", "#3CC6C9", "#A8F0EA", "#FFE7A8", "#FFF6D8"]


def espiral(lado, tons, semente, bracos=2, torcao=2.7):
    """Redemoinho de nuvens em blocos chapados, com o miolo claro. Some para a borda."""
    t = Tela(lado, lado)
    f = ruido(semente)
    c = lado / 2
    for y in range(lado):
        for x in range(lado):
            dx, dy = x + 0.5 - c, y + 0.5 - c
            r = math.hypot(dx, dy) / c
            if r >= 1:
                continue
            fase = math.atan2(dy, dx) - torcao * math.log(r * 6 + 0.35)
            braco = 0.5 + 0.5 * math.cos(bracos * fase)
            # o ruído gira junto, para as nuvens acompanharem os braços
            n = fractal(f, r * math.cos(fase) * 5.5 + 20, r * math.sin(fase) * 5.5 + 20)
            forca = (0.72 * braco + 0.58 * n) * (1 - r) ** 0.6 + max(0.0, 0.13 - r) * 3.2
            # floor, e não int: perto da borda a força fica abaixo de zero e o desenho some aos pedaços
            nivel = math.floor(forca * 11.5 - 2.6)
            if nivel >= 0:
                t.px[y][x] = tons[min(nivel, len(tons) - 1)]
    return t


def clarao(largura, altura, tons, semente):
    """Banco de nuvens deitado, com um clarão quente no meio."""
    t = Tela(largura, altura)
    f = ruido(semente)
    for y in range(altura):
        for x in range(largura):
            u, v = (x + 0.5) / largura, (y + 0.5) / altura
            perto = max(0.0, 1 - math.hypot((u - 0.46) * 1.9, (v - 0.56) * 2.2))
            forca = fractal(f, x / 13.0, y / 6.5) * 0.62 + perto * 0.78 - 0.44
            forca -= max(0.0, abs(v - 0.55) - 0.22) * 1.5 + max(0.0, abs(u - 0.5) - 0.4) * 1.6
            if forca <= 0:
                continue
            t.px[y][x] = tons[min(len(tons) - 1, int(forca * 13))]
    return t


# ---------- tudo ----------

CORES_LONGE = [("#2A1F55", 4), ("#3B2C7A", 4), ("#1F3A85", 3), ("#4A3F6B", 2)]
CORES_PERTO = [("#8B6CFF", 5), ("#C4B5FF", 4), ("#74A8FF", 4), ("#3CC6C9", 3), ("#E6DDFF", 2), ("#FFFFFF", 2),
               ("#F5A623", 1)]


def pecas():
    return {
        "ceu-nebulosa-violeta": nebulosa_blocos(120, 150, ["#140E30", "#1C1344", "#261958", "#31206B", "#3D287E"], 41,
                                                passo=0.034, faixa=True),
        "ceu-nebulosa-azul": nebulosa_blocos(84, 64, ["#0F1432", "#131B48", "#18245E", "#1E2D74"], 57, grao=9.0,
                                             passo=0.034),
        "ceu-estrelas-longe": pontos(160, 78, 71, CORES_LONGE),
        "ceu-estrelas-perto": pontos(224, 54, 83, CORES_PERTO),
        "ceu-estrelas-cruz": cruzes(288, 97),
        "ceu-planeta-violeta": planeta(72, VIOLETA, 3, pintas="#F5A623"),
        "ceu-planeta-azul": planeta(20, AZUL, 8),
        "ceu-planeta-ouro": planeta(13, OURO, 13),
        "ceu-planeta-anel": planeta(14, CIANO, 21, anel=(29, 7, -18, "#1B7F8C", "#3CC6C9")),
        "ceu-lua": planeta(16, LILAS, 34, crateras=6, faixas=0.08),
        "ceu-espiral": espiral(96, ESPIRAL, 12),
        "ceu-clarao": clarao(100, 44, CLARAO, 19),
    }


def emoldurar(tela, largura, altura, x0, y0):
    """O mesmo desenho dentro de um quadro transparente maior."""
    maior = Tela(largura, altura)
    for y, linha in enumerate(tela.px):
        maior.px[y0 + y][x0:x0 + tela.largura] = linha
    return maior


def pecas_app():
    """As peças do app. As estrelas têm a mesma densidade do modelo, em ladrilhos maiores."""
    arte = pecas()
    # Ampliados 2 vezes: 1280 x 1024, 1664 x 1152 e 2560 x 1600 px na tela.
    arte["ceu-estrelas-longe"] = pontos(640, 998, 71, CORES_LONGE, altura=512)
    arte["ceu-estrelas-perto"] = pontos(832, 516, 83, CORES_PERTO, altura=576)
    arte["ceu-estrelas-cruz"] = cruzes(1280, 97, altura=800, vezes=12)
    # Num quadro grande e vazio, a nebulosa conta como fundo, e não como conteúdo (LCP).
    arte["ceu-nebulosa-violeta"] = emoldurar(arte["ceu-nebulosa-violeta"], 640, 512, 60, 0)
    arte["ceu-nebulosa-azul"] = emoldurar(arte["ceu-nebulosa-azul"], 512, 320, 512 - 84, 0)
    return arte


def png_indexado(tela):
    """PNG com paleta: o mesmo desenho em bem menos bytes que o RGBA."""
    cores = [None] + sorted({cor for linha in tela.px for cor in linha if cor})
    bits = next(b for b in (1, 2, 4, 8) if len(cores) <= 2 ** b)
    indice = {cor: i for i, cor in enumerate(cores)}
    bruto = bytearray()
    for linha in tela.px:
        bruto.append(0)
        for x in range(0, tela.largura, 8 // bits):
            byte = 0
            for cor in (linha[x:x + 8 // bits] + [None] * 8)[:8 // bits]:
                byte = byte << bits | indice[cor]
            bruto.append(byte)

    def bloco(tipo, dados):
        return struct.pack(">I", len(dados)) + tipo + dados + struct.pack(">I", zlib.crc32(tipo + dados))

    paleta = b"".join(bytes.fromhex((cor or "#000000")[1:]) for cor in cores)
    return (b"\x89PNG\r\n\x1a\n"
            + bloco(b"IHDR", struct.pack(">IIBBBBB", tela.largura, tela.altura, bits, 3, 0, 0, 0))
            + bloco(b"PLTE", paleta) + bloco(b"tRNS", b"\0")
            + bloco(b"IDAT", zlib.compress(bytes(bruto), 9)) + bloco(b"IEND", b""))


def previa(arte, caminho, escala=3, margem=14):
    """Folha ampliada, sobre o fundo do app, só para conferir o desenho."""
    fundo = "#0C0A1D"
    largura = max(max(t.largura for t in arte.values()) * escala + 2 * margem, 1100)
    linhas, fila, x_atual = [], [], margem
    for nome, t in arte.items():
        if x_atual + t.largura * escala + margem > largura and fila:
            linhas.append(fila)
            fila, x_atual = [], margem
        fila.append((x_atual, t))
        x_atual += t.largura * escala + margem
    linhas.append(fila)
    saida = []
    cheio = bytes.fromhex(fundo[1:] + "FF")
    for fila in linhas:
        alto = max(t.altura for _, t in fila) * escala
        faixa = [bytearray(cheio * largura) for _ in range(alto + margem)]
        for x0, t in fila:
            for y, linha in enumerate(t.linhas(escala, fundo=fundo)):
                faixa[y + margem // 2][x0 * 4:(x0 + t.largura * escala) * 4] = linha
        saida.extend(bytes(f) for f in faixa)
    with open(caminho, "wb") as arquivo:
        arquivo.write(png(saida, canais=4))


if __name__ == "__main__":
    for saida in (sys.stdout, sys.stderr):
        if hasattr(saida, "reconfigure"):
            saida.reconfigure(encoding="utf-8")
    app = "--app" in sys.argv
    args = [a for a in sys.argv[1:] if a != "--app"]
    if not args:
        sys.exit(__doc__)
    destino = args[0]
    os.makedirs(destino, exist_ok=True)
    arte = pecas_app() if app else pecas()
    peso = 0
    for nome, tela in arte.items():
        caminho = os.path.join(destino, f"{nome}.png")
        if app:
            with open(caminho, "wb") as arquivo:
                arquivo.write(png_indexado(tela))
        else:
            tela.salvar(caminho)
        peso += os.path.getsize(caminho)
    print(f"{len(arte)} imagens em {destino}, {peso / 1024:.1f} KB ao todo")
    if len(args) > 1:
        os.makedirs(args[1], exist_ok=True)
        previa(arte, os.path.join(args[1], "previa-ceu.png"))
        print(f"prévia em {args[1]}")
