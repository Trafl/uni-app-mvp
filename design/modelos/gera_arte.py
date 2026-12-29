#!/usr/bin/env python3
"""Arte em pixel dos modelos de tela (F16.4): as peças e o céu.

Uso:
    python design/modelos/gera_arte.py design/modelos/arte [pasta_de_previa]

Grava PNG com transparência no tamanho lógico (1 pixel da arte = 1 pixel do
arquivo). As páginas ampliam em múltiplos inteiros, com
image-rendering: pixelated. Com a pasta opcional, grava também uma folha
ampliada, só para conferir o desenho.

As formas usam as primitivas de design/pixel/gera_icones_v2.py e as cores dos
tokens do app. As cenas de fundo de verdade não saem daqui: vêm do playbook de
fundos (F16.7). A cena da aba Itens que está aqui é só marcação de lugar e tamanho,
e os ícones dos familiares também são marcação.
"""
import math
import os
import random
import sys
import unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "pixel"))
from gera_icone_app import BAYER, estrela4, intersecao, png, raios  # noqa: E402
from gera_icones_v2 import anel, circ, grupos_da_forma, icones, menos, poli, rect, uniao  # noqa: E402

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
# só da cena de marcação
MADEIRA = {"o": "#2B1408", "b": "#8A4B1F", "s": "#5E2F10", "h": "#C27A3A"}
PEDRA = {"o": "#120E2A", "b": "#2A1F55", "s": "#1C1640", "h": "#3B2C7A"}
CERA = {"o": "#4A3F6B", "b": "#F4F0FF", "s": "#B7AED6", "h": "#FFFFFF"}
CRISTAL = {"o": "#1C1248", "b": "#C4B5FF", "s": "#8B6CFF", "h": "#FFFFFF"}
# só dos retratos de marcação
MATA = {"o": "#0E3A1E", "b": "#7BD389", "s": "#3F9A55", "h": "#D8F7DD"}
LUZ_OURO = ["#F5A6231F", "#F5A62338", "#FFD27A55", "#FFD27A7A"]
LUZ_LUA = ["#8B6CFF1F", "#8B6CFF38", "#C4B5FF4D"]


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


def vinculo(familia):
    """Ícone da sub-aba Familiares (F17.3): duas estrelas ligadas por uma órbita.

    Uma estrela maior e a companheira dela. Não é pata: familiar não é só bicho.
    """
    paleta = FAMILIAS[familia]
    t = Tela(24, 24)
    t.chapado(menos(circ(9.5, 14.5, 10.7), circ(9.5, 14.5, 9.3)), paleta["s"])
    t.sombreado(estrela4(9.5, 14.5, 7.4, 2.6), paleta)
    t.sombreado(estrela4(17.5, 6.5, 4.4, 1.7), paleta)
    return t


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


def retrato(cores=None):
    """Retrato de marcação, para o modelo não depender de imagem de ninguém.

    Sem cores, é o lilás de sempre. O Chat usa outras quatro, para dar para ver quem fala.
    """
    t = Tela(48, 48)
    t.chapado(rect(0, 0, 48, 48), "#2A1F55")
    busto = uniao(circ(24, 19, 9.5), intersecao(circ(24, 52, 21), rect(0, 31, 48, 48)))
    t.sombreado(busto, cores or {"o": "#1C1248", "b": "#8B6CFF", "s": "#5A3FC2", "h": "#C4B5FF"}, fora=True)
    return t


def icone(forma, familia):
    t = Tela(24, 24)
    if hasattr(forma, "partes"):  # ícone em partes: cada pixel já vem com o seu tom
        for tom, pixels in grupos_da_forma(forma, 24).items():
            for x, y in pixels:
                t.chapado(rect(x, y, x + 1, y + 1), FAMILIAS[familia][tom])
        return t
    t.sombreado(forma, FAMILIAS[familia])
    return t


def icone_chapado(forma, familia):
    """Ícone de traço fino (a estrela da Lore): sem contorno, senão sobra só a borda escura."""
    t = Tela(24, 24)
    t.chapado(forma, FAMILIAS[familia]["b"])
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


def nebulosa(tons, semente):
    """Nuvem de luz pontilhada, para a opção "mais vivo" do modelo do Céu (F16.7).

    `tons` vai do mais fraco ao mais forte; o que sobra fica transparente.
    """
    largura, altura = 160, 96
    t = Tela(largura, altura)
    sorteio = random.Random(semente)
    bolhas = [(sorteio.uniform(34, 126), sorteio.uniform(26, 62), sorteio.uniform(22, 40))
              for _ in range(5)]
    for y in range(altura):
        for x in range(largura):
            forca = max(1 - math.hypot(x + 0.5 - bx, (y + 0.5 - by) * 1.5) / br for bx, by, br in bolhas)
            # some perto das bordas do desenho, para não aparecer o corte
            borda = min(x, largura - 1 - x, y, altura - 1 - y) / 14
            forca = max(0.0, forca) * min(1.0, borda) * len(tons)
            nivel = int(forca + (BAYER[y % 4][x % 4] + 0.5) / 16)
            if nivel > 0:
                t.px[y][x] = tons[min(nivel, len(tons)) - 1]
    return t


# ---------- cena de marcação da aba Itens (F16.7) ----------

def luzes(t, fontes):
    """Clarões pontilhados; em cada pixel vale a fonte mais forte ali.

    Cada fonte é (x, y, raio, tons), com os tons do mais fraco ao mais forte.
    """
    for y in range(t.altura):
        for x in range(t.largura):
            forca, tons = max(((1 - math.hypot(x + 0.5 - cx, y + 0.5 - cy) / raio, tons)
                               for cx, cy, raio, tons in fontes), key=lambda par: par[0])
            if forca <= 0:
                continue
            nivel = int(forca * len(tons) + (BAYER[y % 4][x % 4] + 0.5) / 16)
            if nivel > 0:
                t.px[y][x] = tons[min(nivel, len(tons)) - 1]


def vela(t, x, base, altura):
    """Vela de 5 px de largura, apoiada em `base`, com a chama acesa."""
    topo = base - altura
    t.sombreado(rect(x, topo, x + 5, base), CERA)
    for dx, dy, cor in ((2, -5, OURO), (1, -4, OURO), (2, -4, OURO_CLARO), (3, -4, OURO),
                        (1, -3, OURO), (2, -3, "#FFF6D8"), (3, -3, OURO),
                        (2, -2, OURO_CLARO), (2, -1, "#4E2606")):
        t.ponto(x + dx, topo + dy, cor)


def cristal(t, x, base, largura, altura, paleta, inclina=0):
    """Cristal facetado: ponta em cima e ombros a dois terços da altura."""
    ombro = base - altura * 0.62
    forma = poli([(x, base), (x - 1 + inclina * 0.6, ombro), (x + largura / 2 + inclina, base - altura),
                  (x + largura + 1 + inclina * 0.6, ombro), (x + largura, base)])
    t.sombreado(forma, paleta)
    if largura >= 7:
        # faceta clara, do ombro para baixo
        coluna = int(x + largura / 2 + inclina * 0.3) - 1
        for y in range(int(ombro) + 2, base - 2):
            t.ponto(coluna, y, paleta["h"])


def pocao(t, x, base):
    """Frasco de poção com rolha, 11 px de largura."""
    t.sombreado(uniao(circ(x + 5.5, base - 5.5, 5.5), rect(x + 4, base - 14, x + 7, base - 8)), VIDA)
    t.sombreado(rect(x + 3, base - 16, x + 8, base - 13), MADEIRA)
    t.ponto(x + 3, base - 7, "#FFFFFF")


def moedas(t, pontos):
    for x, y in pontos:
        for dx in range(3):
            t.ponto(x + dx, y, OURO_CLARO)
            t.ponto(x + dx, y + 1, OURO_ESCURO)


def bau(t, x, base):
    """Baú aberto de 46 px de largura, com o ouro passando da borda."""
    t.sombreado(poli([(x + 1, base - 18), (x + 45, base - 18), (x + 42, base - 38), (x + 4, base - 38)]), MADEIRA)
    # forro da tampa e friso dourado
    t.chapado(poli([(x + 5, base - 20), (x + 41, base - 20), (x + 39, base - 35), (x + 7, base - 35)]), "#3A1230")
    t.chapado(rect(x + 6, base - 36, x + 40, base - 35), OURO)
    monte = uniao(circ(x + 12, base - 20, 5), circ(x + 23, base - 22, 6.5), circ(x + 34, base - 20, 5.5),
                  rect(x + 5, base - 21, x + 41, base - 16))
    t.sombreado(monte, SOL)
    for dx, dy in ((10, -22), (21, -25), (32, -22), (27, -20), (16, -19)):
        t.ponto(x + dx, base + dy, "#FFF6D8")
    t.sombreado(rect(x, base - 18, x + 46, base), MADEIRA)
    t.chapado(rect(x + 1, base - 9, x + 45, base - 8), MADEIRA["s"])
    # ferragens douradas e fechadura
    for x0 in (x + 6, x + 36):
        t.chapado(rect(x0, base - 17, x0 + 4, base - 1), OURO)
        t.chapado(rect(x0, base - 17, x0 + 1, base - 1), OURO_CLARO)
        t.chapado(rect(x0 + 3, base - 17, x0 + 4, base - 1), OURO_ESCURO)
    t.chapado(rect(x + 1, base - 17, x + 45, base - 15), OURO)
    t.chapado(rect(x + 1, base - 17, x + 45, base - 16), OURO_CLARO)
    t.sombreado(rect(x + 20, base - 13, x + 26, base - 6), SOL)
    t.chapado(rect(x + 22, base - 11, x + 24, base - 8), "#4E2606")


def cena_itens():
    """Cena de marcação da aba Itens, era medieval: baú aberto, cristais e velas.

    Só mostra o lugar e o tamanho da faixa do alto. A arte de verdade vem da IA,
    pelo playbook de fundos (F16.7).
    """
    t = Tela(200, 64)
    base = 56
    luzes(t, [(129, base - 24, 36, LUZ_OURO), (88.5, base - 22, 11, LUZ_OURO),
              (96.5, base - 16, 9, LUZ_OURO), (174, base - 22, 22, LUZ_LUA)])
    # chão de pedra, de fora a fora
    t.sombreado(rect(0, base, 200, 64), PEDRA, fora=True)
    for x0 in range(6, 200, 23):
        t.chapado(rect(x0, base + 2, x0 + 1, 64), PEDRA["o"])
    # nada à esquerda do x 80: ali fica o título da aba
    vela(t, 86, base, 18)
    vela(t, 94, base, 12)
    bau(t, 106, base)
    cristal(t, 157, base, 5, 14, LUA, inclina=-1)
    cristal(t, 164, base, 9, 34, LUA)
    cristal(t, 176, base, 7, 22, CRISTAL, inclina=2)
    pocao(t, 187, base)
    moedas(t, [(81, base - 2), (101, base - 2), (153, base - 2)])
    for cx, cy in ((119.5, 11.5), (147.5, 7.5), (186.5, 24.5)):
        t.chapado(estrela4(cx, cy, 2.6, 0.6), "#FFF6D8")
    for x, y, cor in ((133, 6, "#FFE7A8"), (160, 18, "#C4B5FF"), (176, 10, "#C4B5FF"), (108, 20, "#FFE7A8")):
        t.ponto(x, y, cor)
    return t


def canto_itens():
    """Peça de canto da aba Itens (marcação): cristais, vela e moedas num monte de pedra."""
    t = Tela(80, 56)
    base = 48
    luzes(t, [(41, base - 18, 26, LUZ_LUA), (18.5, base - 16, 10, LUZ_OURO)])
    t.sombreado(intersecao(circ(40, base + 86, 90), rect(0, base - 2, 80, 56)), PEDRA, fora=True)
    vela(t, 16, base + 1, 12)
    cristal(t, 27, base + 1, 6, 16, LUA, inclina=-2)
    cristal(t, 36, base, 10, 36, LUA)
    cristal(t, 48, base, 8, 24, CRISTAL, inclina=2)
    cristal(t, 59, base + 1, 5, 12, LUA, inclina=2)
    moedas(t, [(8, base + 1), (66, base), (23, base + 4)])
    t.chapado(estrela4(54.5, 9.5, 2.6, 0.6), "#FFF6D8")
    t.ponto(30, 14, "#C4B5FF")
    t.ponto(64, 24, "#FFE7A8")
    return t


def item_pocao():
    """Imagem de marcação de um item, para o modelo não depender de foto de ninguém."""
    t = Tela(24, 24)
    pocao(t, 6, 21)
    return t


def familiar(tipo):
    """Ícone de marcação de um familiar (F17.3), para o modelo não depender de imagem de ninguém.

    Um espírito de chama e um espírito da noite: familiar não é só bicho.
    """
    t = Tela(24, 24)
    t.chapado(rect(0, 0, 24, 24), "#2A1F55")
    if tipo == "chama":
        t.sombreado(uniao(circ(12, 15, 7), poli([(12, 2), (5.5, 13.5), (18.5, 13.5)])), SOL)
        t.chapado(uniao(circ(12, 16.5, 3.8), poli([(12, 8.5), (8.6, 15.5), (15.4, 15.5)])), "#FFE7A8")
        olhos = ((10, 15), (10, 16), (14, 15), (14, 16))
        cor_olho = "#4E2606"
    else:
        barra_de_baixo = [poli([(x, 21.5), (x + 2.5, 17.5), (x + 5, 21.5)]) for x in (4.5, 9.5, 14.5)]
        t.sombreado(menos(uniao(circ(12, 10.5, 7.5), rect(4.5, 10.5, 19.5, 21)), *barra_de_baixo), LUA)
        olhos = ((9, 10), (9, 11), (14, 10), (14, 11))
        cor_olho = "#1C1248"
    for x, y in olhos:
        t.ponto(x, y, cor_olho)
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
        "estrelas-1": estrelas(128, 26, 11, ["#2A1F55", "#3B2C7A", "#5A3FC2"]),
        "estrelas-2": estrelas(192, 20, 23, ["#5A3FC2", "#8B6CFF", "#C4B5FF"]),
        "estrelas-3": estrelas(256, 8, 37, ["#C4B5FF", "#FFE7A8"], grandes=4),
    }
    arte["nebulosa-lua"] = nebulosa(["#120E2A", "#1A1440", "#241B55", "#30246E"], 5)
    arte["nebulosa-sol"] = nebulosa(["#150D20", "#201226", "#2E1929", "#40222A"], 9)
    arte["cena-itens"] = cena_itens()
    arte["canto-itens"] = canto_itens()
    arte["item-pocao"] = item_pocao()
    # O mesmo retrato em outras cores, para o Chat mostrar quem é quem (F18.3).
    for nome, cores in (("sol", SOL), ("vida", VIDA), ("mar", PM), ("mata", MATA)):
        arte[f"retrato-{nome}"] = retrato(cores)
    arte["familiar-chama"] = familiar("chama")
    arte["familiar-sombra"] = familiar("sombra")
    arte["estrela-polar-p"] = estrela_polar(11)
    arte["estrela-polar-mini"] = estrela_polar(9)
    arte["reset"] = reset(True)
    arte["reset-apagado"] = reset(False)
    for familia in ("vida", "sol", "pm", "perigo"):
        arte[f"frasco-{familia}"] = frasco(familia)

    # Ícones que o app já tem (pixelArte.ts), nas duas famílias: Lua parado, Sol ativo.
    formas = {nome: forma for nome, (forma, _) in icones().items()}
    for familia in ("lua", "sol"):
        for nome in ("Ficha", "Itens", "Conhecimentos", "Chat", "Mais", "Habilidades",
                     "Anotações", "Versões", "Guia"):
            arte[f"icone-{slug(nome)}-{familia}"] = icone(formas[nome], familia)
        arte[f"icone-lore-{familia}"] = icone_chapado(formas["Lore"], familia)
        arte[f"icone-familiares-{familia}"] = vinculo(familia)
    arte["icone-vida"] = icone(formas["Vida"], "vida")
    arte["icone-estamina"] = icone(formas["Estamina"], "sol")
    arte["icone-pm"] = icone(formas["PM"], "pm")
    return arte


def previa(arte, caminho):
    """Folha ampliada, sobre o fundo do app, só para conferir o desenho."""
    ordem = ["cena-itens", "canto-itens", "nebulosa-lua", "nebulosa-sol", "moldura", "estrela-polar", "estrela-polar-p", "estrela-polar-mini",
             "reset", "reset-apagado", "frasco-vida", "frasco-sol", "frasco-pm", "frasco-perigo",
             "icone-familiares-lua", "icone-familiares-sol", "icone-pm", "estandarte-sol",
             "estandarte-lua", "caveira", "coracao", "coracao-vazio", "retrato",
             "familiar-chama", "familiar-sombra", "icone-lore-lua", "icone-guia-lua"]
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
