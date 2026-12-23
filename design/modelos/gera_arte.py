#!/usr/bin/env python3
"""Arte em pixel dos modelos de tela (F16.4): as peças e a cena da Ficha.

Uso:
    python design/modelos/gera_arte.py design/modelos/arte [pasta_de_previa]

Grava PNG com transparência no tamanho lógico (1 pixel da arte = 1 pixel do
arquivo). As páginas ampliam em múltiplos inteiros, com
image-rendering: pixelated. Com a pasta opcional, grava também uma folha
ampliada, só para conferir o desenho.

As formas usam as primitivas de design/pixel/gera_icones_v2.py e as cores dos
tokens do app. A cena da Ficha é um desenho de marcação: a cena de verdade vem
do playbook de fundos (F16.7).
"""
import math
import os
import random
import sys
import unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "pixel"))
from gera_icone_app import BAYER, estrela4, intersecao, png, raios  # noqa: E402
from gera_icones_v2 import anel, circ, icones, menos, poli, rect, uniao  # noqa: E402

# contorno (o), base (b), sombra (s) e luz (h)
SOL = {"o": "#4E2606", "b": "#F5A623", "s": "#B8560F", "h": "#FFE7A8"}
LUA = {"o": "#1C1248", "b": "#8B6CFF", "s": "#5A3FC2", "h": "#E6DDFF"}
VIDA = {"o": "#4A0E1E", "b": "#E5486B", "s": "#A62443", "h": "#FFD0DA"}
# azul do PM: token novo (--pm), para o PM não se confundir com o violeta da interface
PM = {"o": "#12265C", "b": "#74A8FF", "s": "#4A78D6", "h": "#DCE9FF"}
PERIGO = {"o": "#5C1212", "b": "#FF6B6B", "s": "#C23B3B", "h": "#FFD0D0"}
FAMILIAS = {"sol": SOL, "lua": LUA, "vida": VIDA, "pm": PM, "perigo": PERIGO}
OSSO = {"o": "#2A2440", "b": "#E6E0F5", "s": "#B7AED6", "h": "#FFFFFF"}
PANO = {"o": "#1C1248", "b": "#3B2C8F", "s": "#2A1F55", "h": "#5A3FC2"}
OURO, OURO_CLARO, OURO_ESCURO = "#F5A623", "#FFD27A", "#B8560F"


class Tela:
    """Grade de pixels; None é transparente."""

    def __init__(self, largura, altura):
        self.largura, self.altura = largura, altura
        self.px = [[None] * largura for _ in range(altura)]

    def chapado(self, forma, cor):
        for y in range(self.altura):
            for x in range(self.largura):
                if forma(x + 0.5, y + 0.5):
                    self.px[y][x] = cor

    def sombreado(self, forma, paleta, luz=None, fora=False):
        """Contorno, luz em cima e sombra embaixo e à direita, como nos ícones do app.

        `fora` diz se o que está além da borda da tela conta como parte da forma
        (para chão e nuvens que saem do quadro não ganharem contorno ali).
        """
        m = [[bool(forma(x + 0.5, y + 0.5)) for x in range(self.largura)]
             for y in range(self.altura)]

        def cheio(x, y):
            if not (0 <= x < self.largura and 0 <= y < self.altura):
                return fora
            return m[y][x]

        def borda(x, y):
            return cheio(x, y) and not (cheio(x - 1, y) and cheio(x + 1, y)
                                        and cheio(x, y - 1) and cheio(x, y + 1))

        for y in range(self.altura):
            for x in range(self.largura):
                if not m[y][x]:
                    continue
                if borda(x, y):
                    codigo = "o"
                elif borda(x, y - 1):
                    codigo = "h"
                elif borda(x, y + 1) or borda(x + 1, y):
                    codigo = "s"
                else:
                    codigo = "b"
                if codigo == "b" and luz and not luz(x + 0.5, y + 0.5):
                    codigo = "s"
                self.px[y][x] = paleta[codigo]

    def ponto(self, x, y, cor):
        if 0 <= x < self.largura and 0 <= y < self.altura:
            self.px[y][x] = cor

    def espelhar(self):
        """Completa a tela com o canto de cima à esquerda espelhado nos outros três."""
        for y in range(self.altura):
            for x in range(self.largura):
                ox = min(x, self.largura - 1 - x)
                oy = min(y, self.altura - 1 - y)
                self.px[y][x] = self.px[oy][ox]

    def linhas(self, escala=1, fundo=None):
        saida = []
        for linha in self.px:
            faixa = bytearray()
            for cor in linha:
                cor = cor or fundo or "#00000000"
                rgba = bytes.fromhex(cor[1:].ljust(8, "F") if len(cor) == 7 else cor[1:])
                faixa += rgba * escala
            saida.extend([bytes(faixa)] * escala)
        return saida

    def salvar(self, caminho):
        with open(caminho, "wb") as arquivo:
            arquivo.write(png(self.linhas(), canais=4))


# ---------- peças ----------

def estrela_polar(lado=16, cor=OURO, miolo=OURO_CLARO, centro="#FFF6D8"):
    """A Polaris do nome do app: marca títulos de seção e botões principais.

    Lados: 16 (título da página), 11 (título de seção) e 9 (botão e resets).
    """
    t = Tela(lado, lado)
    c = lado / 2
    # miolo gordo: a forma tem de ler como estrela, não como sinal de mais
    t.chapado(estrela4(c, c, c - 0.4, lado * 0.2), cor)
    t.chapado(estrela4(c, c, c * 0.55, lado * 0.12), miolo)
    if lado % 2:
        t.ponto(lado // 2, lado // 2, centro)
    else:
        t.chapado(rect(c - 1, c - 1, c + 1, c + 1), centro)
    return t


RESET = ("....#....",
         "....#....",
         "...###...",
         "#########",
         ".#######.",
         "..#####..",
         "..#####..",
         ".###.###.",
         ".#.....#.")


def reset(aceso):
    """Estrela de reset (0 a 7): cinco pontas, para não se confundir com a estrela polar."""
    t = Tela(9, 9)
    for y, linha in enumerate(RESET):
        for x, marca in enumerate(linha):
            if marca == "#":
                t.ponto(x, y, OURO if aceso else "#3B2C7A")
    if aceso:
        for x, y in ((4, 2), (3, 3), (4, 3), (3, 4)):
            t.ponto(x, y, OURO_CLARO)
    return t


def frasco(familia):
    """Vidro do frasco de Vida, Estamina e PM (F16.6): o líquido corre por baixo, em SVG."""
    t = Tela(43, 43)
    c = 21.5
    t.sombreado(menos(circ(c, c, 21.5), circ(c, c, 18.5)), FAMILIAS[familia])
    # reflexo do vidro, por cima do líquido
    t.chapado(intersecao(menos(circ(c, c, 16), circ(c, c, 14.4)), rect(6, 6, 14, 14)), "#FFFFFF8C")
    t.ponto(30, 33, "#FFFFFF59")
    t.ponto(31, 32, "#FFFFFF59")
    return t


def pata():
    """Ícone proposto para a sub-aba Familiares (F17.3)."""
    t = Tela(24, 24)
    forma = uniao(circ(12, 15.6, 4.8), circ(6.3, 10.4, 2.5), circ(10, 6.2, 2.6),
                  circ(14.6, 6.2, 2.6), circ(18.2, 10.4, 2.5))
    return forma


def moldura():
    """Moldura de 9 fatias (48 x 48, fatia de 16): fio dourado e filigrana nos cantos."""
    t = Tela(48, 48)
    # fio de dentro, bem fraco, e fio principal
    t.chapado(uniao(rect(9, 6, 24, 7), rect(6, 9, 7, 24)), "#F5A62338")
    t.chapado(uniao(rect(8, 3, 24, 4), rect(3, 8, 4, 24)), OURO)
    # voltas da filigrana, penduradas nos dois fios
    t.chapado(menos(anel(11.5, 7.5, 3.5, 1.1), rect(11.5, 0, 16, 7.5)), OURO)
    t.chapado(menos(anel(7.5, 11.5, 3.5, 1.1), rect(0, 11.5, 7.5, 16)), OURO)
    t.chapado(uniao(rect(11, 7, 12, 8), rect(7, 11, 8, 12)), OURO_CLARO)
    # joia do canto: losango dourado com o miolo da Lua
    t.chapado(estrela4(4.5, 4.5, 4.4, 2.2), OURO)
    t.chapado(estrela4(4.5, 4.5, 2.4, 1.2), "#8B6CFF")
    t.chapado(rect(4, 4, 5, 5), "#E6DDFF")
    # as fatias do meio são esticadas pelo CSS: nelas só cabem os fios retos
    t.espelhar()
    return t


def estandarte(faccao):
    t = Tela(28, 46)
    pano = poli([(5, 5), (23, 5), (23, 41), (14, 34), (5, 41)])
    t.sombreado(pano, PANO)
    debrum = menos(poli([(7, 7), (21, 7), (21, 37), (14, 31.5), (7, 37)]),
                   poli([(8, 8), (20, 8), (20, 35), (14, 30), (8, 35)]))
    t.chapado(debrum, OURO)
    if faccao == "sol":
        t.chapado(raios(14, 18, 4.6, 7.4, 6.0, largura=1.7), OURO)
        t.chapado(circ(14, 18, 3.4), OURO_CLARO)
        t.chapado(circ(14, 18, 1.6), OURO)
    else:
        t.chapado(menos(circ(13.5, 18.5, 5.6), circ(16.2, 16.6, 4.7)), "#C4B5FF")
        t.chapado(estrela4(17.5, 14.5, 1.6, 0.6), "#E6DDFF")
    # travessa dourada e franjas
    t.sombreado(uniao(rect(2, 2, 26, 6), circ(2.5, 4, 2), circ(25.5, 4, 2)), SOL)
    t.chapado(rect(13, 35, 15, 37), OURO_CLARO)
    return t


def caveira():
    """Marca de personagem morto (F17.1). Vai sempre com a palavra "Morto"."""
    t = Tela(24, 24)
    olhos = uniao(circ(8.6, 10.6, 2.5), circ(15.4, 10.6, 2.5))
    nariz = poli([(12, 13), (10.6, 15.6), (13.4, 15.6)])
    dentes = uniao(rect(9.5, 17.5, 10.5, 21), rect(11.5, 17.5, 12.5, 21), rect(13.5, 17.5, 14.5, 21))
    t.sombreado(uniao(circ(12, 10, 8.2), rect(7.5, 13, 16.5, 20.5)), OSSO)
    t.chapado(uniao(olhos, nariz, dentes), "#1C1248")
    return t


def coracao(cheio):
    """Medidor de afinidade das Relações e dos Familiares (F17.3), de 1 a 10."""
    t = Tela(24, 24)
    forma = icones()["Vida"][0]
    t.sombreado(forma, VIDA if cheio else {"o": "#6B5AA8", "b": "#1C1640", "s": "#1C1640", "h": "#2A1F55"})
    return t


def retrato():
    """Retrato de marcação, para o modelo não depender de imagem de ninguém."""
    t = Tela(48, 48)
    t.chapado(rect(0, 0, 48, 48), "#2A1F55")
    busto = uniao(circ(24, 19, 9.5), intersecao(circ(24, 52, 21), rect(0, 31, 48, 48)))
    t.sombreado(busto, {"o": "#1C1248", "b": "#8B6CFF", "s": "#5A3FC2", "h": "#C4B5FF"}, fora=True)
    return t


def icone(forma, familia):
    t = Tela(24, 24)
    t.sombreado(forma, FAMILIAS[familia])
    return t


def estrelas(lado, quantas, semente, cores, grandes=0):
    """Ladrilho de céu: cada camada tem um tamanho, para a repetição não aparecer."""
    t = Tela(lado, lado)
    sorteio = random.Random(semente)
    for _ in range(quantas):
        t.ponto(int(sorteio.random() * lado), int(sorteio.random() * lado),
                cores[int(sorteio.random() * len(cores))])
    for _ in range(grandes):
        x = 3 + int(sorteio.random() * (lado - 6))
        y = 3 + int(sorteio.random() * (lado - 6))
        t.chapado(estrela4(x + 0.5, y + 0.5, 2.6, 0.6), cores[-1])
        t.ponto(x, y, "#FFFFFF")
    return t


def nuvem(cx, cy, s):
    bolhas = uniao(circ(cx, cy, 6 * s), circ(cx + 7 * s, cy + 1.5 * s, 5 * s),
                   circ(cx - 7 * s, cy + 2 * s, 4.5 * s), circ(cx + 14 * s, cy + 3.5 * s, 3.5 * s),
                   circ(cx - 13 * s, cy + 3.5 * s, 3 * s), circ(cx + 2 * s, cy + 3 * s, 6.5 * s))
    return intersecao(bolhas, lambda x, y: y < cy + 5 * s)


def cena_ficha():
    """Horizonte com castelo, o Sol nascendo e a Lua crescente (o alto do exemplo do dono)."""
    largura, altura = 240, 72
    t = Tela(largura, altura)
    sol_x, sol_y, sol_r = 172, 56, 26

    # clarão do nascer do Sol, pontilhado, do violeta ao laranja
    brilho = [None, "#201645", "#3A1E58", "#6B2E5A", "#A9482F", "#E0862A"]
    for y in range(altura):
        for x in range(largura):
            d = math.hypot(x + 0.5 - sol_x, (y + 0.5 - sol_y) * 1.25)
            forca = max(0.0, 1 - d / 98) * (len(brilho) - 1)
            nivel = int(forca + (BAYER[y % 4][x % 4] + 0.5) / 16)
            t.px[y][x] = brilho[min(nivel, len(brilho) - 1)]

    sorteio = random.Random(7)
    for _ in range(70):
        x, y = int(sorteio.random() * largura), int(sorteio.random() * 50)
        if math.hypot(x - sol_x, y - sol_y) > 46:
            t.ponto(x, y, ["#5A3FC2", "#8B6CFF", "#C4B5FF", "#FFE7A8"][int(sorteio.random() * 4)])
    for x, y in ((96, 9), (203, 12), (58, 26)):
        t.chapado(estrela4(x + 0.5, y + 0.5, 3.6, 0.7), OURO_CLARO)
        t.ponto(x, y, "#FFFFFF")

    # disco do Sol: do miolo quase branco à borda dourada, pontilhado
    tons_sol = ["#FFF6D8", "#FFE7A8", "#FFD27A", "#F5A623"]
    for y in range(altura):
        for x in range(largura):
            d = math.hypot(x + 0.5 - sol_x, y + 0.5 - sol_y) / sol_r
            if d <= 1:
                nivel = int(d * 3.2 + (BAYER[y % 4][x % 4] + 0.5) / 16 - 0.3)
                t.px[y][x] = tons_sol[max(0, min(nivel, 3))]
    t.sombreado(menos(circ(116, 20, 9), circ(120.5, 17, 8.2)),
                {"o": "#5A3FC2", "b": "#C4B5FF", "s": "#8B6CFF", "h": "#FFFFFF"})

    # colinas ao fundo
    t.chapado(poli([(0, 72), (0, 63), (40, 59), (90, 62), (130, 58), (170, 61), (215, 57),
                    (240, 60), (240, 72)]), "#17112F")

    def torre(x0, x1, topo, ponta):
        meio = (x0 + x1) / 2
        return uniao(rect(x0, topo, x1, 64), poli([(x0 - 1.5, topo), (meio, ponta), (x1 + 1.5, topo)]))

    ameias = uniao(*[rect(x, 54, x + 2, 56) for x in range(141, 203, 4)])
    castelo = uniao(torre(166, 178, 37, 23), rect(171.5, 17, 172.5, 24), torre(154, 160, 45, 36),
                    torre(184, 190, 43, 33), torre(144, 149, 52, 46), torre(195, 200, 50, 43),
                    rect(141, 56, 203, 64), ameias)
    t.sombreado(castelo, {"o": "#2B1B55", "b": "#140E30", "s": "#0F0A26", "h": "#140E30"}, fora=True)
    for x, y in ((171, 42), (173, 42), (172, 49), (157, 50), (187, 48), (168, 59), (176, 59), (146, 56), (197, 55)):
        t.ponto(x, y, OURO_CLARO)

    violeta = {"o": "#4A3A96", "b": "#2A1F55", "s": "#211A46", "h": "#6B58C2"}
    dourada = {"o": "#D9781E", "b": "#3A2450", "s": "#2A1A44", "h": "#F5A623"}
    t.sombreado(nuvem(74, 50, 1.5), violeta, fora=True)
    t.sombreado(nuvem(120, 57, 1.0), violeta, fora=True)
    t.sombreado(nuvem(216, 47, 1.2), dourada, fora=True)
    t.sombreado(nuvem(30, 60, 1.3), violeta, fora=True)

    # chão na cor de fundo do app, para a cena emendar com a página
    t.chapado(poli([(0, 72), (0, 67), (60, 65), (120, 67), (180, 65), (240, 67), (240, 72)]), "#0C0A1D")

    # a borda esquerda some aos poucos, para a cena se misturar ao céu
    for y in range(altura):
        for x in range(56):
            if (BAYER[y % 4][x % 4] + 0.5) / 16 > (x / 56) ** 1.4:
                t.px[y][x] = None
    return t


def slug(nome):
    sem_acento = unicodedata.normalize("NFD", nome).encode("ascii", "ignore").decode("ascii")
    return "-".join("".join(c if c.isalnum() else " " for c in sem_acento.lower()).split())


def pecas():
    arte = {
        "estrela-polar": estrela_polar(),
        "moldura": moldura(),
        "estandarte-sol": estandarte("sol"),
        "estandarte-lua": estandarte("lua"),
        "caveira": caveira(),
        "coracao": coracao(True),
        "coracao-vazio": coracao(False),
        "retrato": retrato(),
        "cena-ficha": cena_ficha(),
        "estrelas-1": estrelas(128, 26, 11, ["#2A1F55", "#3B2C7A", "#5A3FC2"]),
        "estrelas-2": estrelas(192, 20, 23, ["#5A3FC2", "#8B6CFF", "#C4B5FF"]),
        "estrelas-3": estrelas(256, 8, 37, ["#C4B5FF", "#FFE7A8"], grandes=4),
    }
    arte["estrela-polar-p"] = estrela_polar(11)
    arte["estrela-polar-mini"] = estrela_polar(9)
    arte["reset"] = reset(True)
    arte["reset-apagado"] = reset(False)
    for familia in ("vida", "sol", "pm", "perigo"):
        arte[f"frasco-{familia}"] = frasco(familia)

    # Ícones que o app já tem (pixelArte.ts), nas duas famílias: Lua parado, Sol ativo.
    formas = {nome: forma for nome, (forma, _) in icones().items()}
    formas["Familiares"] = pata()
    for nome in ("Ficha", "Itens", "Conhecimentos", "Chat", "Mais", "Habilidades",
                 "Anotações", "Versões", "Familiares"):
        for familia in ("lua", "sol"):
            arte[f"icone-{slug(nome)}-{familia}"] = icone(formas[nome], familia)
    arte["icone-vida"] = icone(formas["Vida"], "vida")
    arte["icone-estamina"] = icone(formas["Estamina"], "sol")
    arte["icone-pm"] = icone(formas["PM"], "pm")
    return arte


def previa(arte, caminho):
    """Folha ampliada, sobre o fundo do app, só para conferir o desenho."""
    ordem = ["cena-ficha", "moldura", "estrela-polar", "estrela-polar-p", "estrela-polar-mini",
             "reset", "reset-apagado", "frasco-vida", "frasco-sol", "frasco-pm", "frasco-perigo",
             "icone-familiares-lua", "icone-familiares-sol", "icone-pm", "estandarte-sol",
             "estandarte-lua", "caveira", "coracao", "coracao-vazio", "retrato"]
    escala, margem = 4, 16
    largura = max(arte[n].largura for n in ordem) * escala + 2 * margem
    blocos = []
    linha_atual, x_atual = [], margem
    for nome in ordem:
        t = arte[nome]
        if x_atual + t.largura * escala + margem > largura and linha_atual:
            blocos.append(linha_atual)
            linha_atual, x_atual = [], margem
        linha_atual.append((x_atual, t))
        x_atual += t.largura * escala + margem
    blocos.append(linha_atual)
    saida = []
    fundo = bytes.fromhex("161233FF")
    for bloco in blocos:
        alto = max(t.altura for _, t in bloco) * escala
        faixa = [bytearray(fundo * largura) for _ in range(alto + margem)]
        for x0, t in bloco:
            for y, linha in enumerate(t.linhas(escala, fundo="#161233")):
                faixa[y + margem // 2][x0 * 4:(x0 + t.largura * escala) * 4] = linha
        saida.extend(bytes(f) for f in faixa)
    with open(caminho, "wb") as arquivo:
        arquivo.write(png(saida, canais=4))


if __name__ == "__main__":
    for saida in (sys.stdout, sys.stderr):
        if hasattr(saida, "reconfigure"):
            saida.reconfigure(encoding="utf-8")
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    destino = sys.argv[1]
    os.makedirs(destino, exist_ok=True)
    arte = pecas()
    for nome, tela in arte.items():
        tela.salvar(os.path.join(destino, f"{nome}.png"))
    print(f"{len(arte)} imagens em {destino}")
    if len(sys.argv) > 2:
        os.makedirs(sys.argv[2], exist_ok=True)
        previa(arte, os.path.join(sys.argv[2], "previa-pecas.png"))
        print(f"prévia em {sys.argv[2]}")
