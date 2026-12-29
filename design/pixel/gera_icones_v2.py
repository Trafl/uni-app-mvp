#!/usr/bin/env python3
# Rascunho v2 de ícones e emblemas pixel.
# Formas são desenhadas por primitivas (círculo, retângulo, polígono, anel) e
# rasterizadas. Depois a máscara ganha contorno escuro, luz no topo e sombra
# embaixo/à direita, em 4 tons. Nada é copiado das imagens de referência.
import html
import math
import sys


# ---------- primitivas (coordenadas em unidades de pixel; pixel p cobre [p, p+1)) ----------

def rect(x0, y0, x1, y1):
    return lambda x, y: x0 <= x < x1 and y0 <= y < y1


def circ(cx, cy, r):
    return lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def anel(cx, cy, r, w):
    return lambda x, y: r - w <= math.hypot(x - cx, y - cy) <= r


def poli(pts):
    def dentro(x, y):
        inside = False
        j = len(pts) - 1
        for i in range(len(pts)):
            xi, yi = pts[i]
            xj, yj = pts[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                inside = not inside
            j = i
        return inside
    return dentro


def estrela4(cx, cy, r, q):
    """Estrela de quatro pontas."""
    return poli([(cx, cy - r), (cx + q, cy - q), (cx + r, cy), (cx + q, cy + q),
                 (cx, cy + r), (cx - q, cy + q), (cx - r, cy), (cx - q, cy - q)])


def uniao(*fs):
    return lambda x, y: any(f(x, y) for f in fs)


def menos(a, *bs):
    return lambda x, y: a(x, y) and not any(b(x, y) for b in bs)


# ---------- rasterização e sombreamento ----------

def mascara(fn, n):
    return [[bool(fn(x + 0.5, y + 0.5)) for x in range(n)] for y in range(n)]


def com_escuro(fn, escuro):
    """Forma com partes internas pintadas no tom do contorno (os olhos da caveira)."""
    def forma(x, y):
        return fn(x, y)
    forma.escuro = escuro
    return forma


def com_fio(fn, fio):
    """Forma com um traço fino no tom da sombra: só com contorno, sumiria no fundo escuro."""
    def forma(x, y):
        return fn(x, y) or fio(x, y)
    forma.fio = menos(fio, fn)
    return forma


def sombrear(m, n, escuro=None, fio=None):
    def cheio(x, y):
        return 0 <= x < n and 0 <= y < n and m[y][x]

    def borda(x, y):
        return cheio(x, y) and not (cheio(x - 1, y) and cheio(x + 1, y)
                                    and cheio(x, y - 1) and cheio(x, y + 1))

    codigos = {}
    for y in range(n):
        for x in range(n):
            if not m[y][x]:
                continue
            if fio and fio[y][x]:
                codigos.setdefault("s", []).append((x, y))
                continue
            if borda(x, y) or (escuro and escuro[y][x]):
                codigos.setdefault("o", []).append((x, y))
            elif borda(x, y - 1):
                codigos.setdefault("h", []).append((x, y))  # luz logo abaixo do contorno de cima
            elif borda(x, y + 1) or borda(x + 1, y):
                codigos.setdefault("s", []).append((x, y))  # sombra embaixo e à direita
            else:
                codigos.setdefault("b", []).append((x, y))  # cor base
    return codigos


# Desenho em partes: cada uma é sombreada sozinha, com contorno próprio, e cobre as de
# trás. O tom muda a parte inteira e separa duas partes da mesma família de cor.
TONS = {"base": {}, "claro": {"b": "h"}, "escuro": {"b": "s", "h": "b"},
        "contorno": {"b": "o", "s": "o", "h": "o"}}


def pilha(*partes):
    """Forma feita de partes (forma, tom), da de trás para a da frente."""
    def forma(x, y):
        return any(f(x, y) for f, _ in partes)
    forma.partes = partes
    return forma


def grupos_da_pilha(partes, n):
    grade = {}
    for forma, tom in partes:
        for classe, pixels in grupos_da_forma(forma, n).items():
            for p in pixels:
                grade[p] = TONS[tom].get(classe, classe)
    grupos = {}
    for p in sorted(grade, key=lambda p: (p[1], p[0])):
        grupos.setdefault(grade[p], []).append(p)
    return grupos


def mapa(meio, x0, y0):
    """Desenho simétrico feito à mão: metade esquerda, com # cheio e x no tom do contorno."""
    linhas = [m + m[::-1] for m in meio]

    def tem(simbolos):
        def f(x, y):
            i, j = int(y) - y0, int(x) - x0
            return 0 <= i < len(linhas) and 0 <= j < len(linhas[i]) and linhas[i][j] in simbolos
        return f
    return com_escuro(tem("#x"), tem("x"))


def grupos_da_forma(fn, n):
    if hasattr(fn, "partes"):
        return grupos_da_pilha(fn.partes, n)
    escuro, fio = getattr(fn, "escuro", None), getattr(fn, "fio", None)
    return sombrear(mascara(fn, n), n, mascara(escuro, n) if escuro else None,
                    mascara(fio, n) if fio else None)


def svg_forma(fn, n, nome_classe=""):
    grupos = grupos_da_forma(fn, n)
    caminhos = []
    for classe in ("o", "b", "s", "h"):
        pixels = grupos.get(classe, [])
        if not pixels:
            continue
        d = "".join(f"M{x} {y}h1v1h-1z" for x, y in pixels)
        caminhos.append(f'<path class="{classe}" d="{d}"/>')
    return (f'<svg viewBox="0 0 {n} {n}" shape-rendering="crispEdges" aria-hidden="true">'
            + "".join(caminhos) + "</svg>")


# ---------- Sol e Lua (emblemas) ----------

def forma_sol(n):
    c = n / 2
    r = n * 0.46
    disco = circ(c, c, r * 0.56)
    raios = []
    for i in range(16):
        ang = i * math.pi / 8
        longo = i % 2 == 0
        tip = r if longo else r * 0.82
        base = r * 0.66
        meio = 0.13 if longo else 0.09
        p_tip = (c + tip * math.cos(ang), c + tip * math.sin(ang))
        p1 = (c + base * math.cos(ang - meio), c + base * math.sin(ang - meio))
        p2 = (c + base * math.cos(ang + meio), c + base * math.sin(ang + meio))
        raios.append(poli([p1, p_tip, p2]))
    sol = uniao(disco, *raios)
    # anel interno: marca o "rosto" do sol, como nos emblemas de referência
    return menos(sol, anel(c, c, r * 0.36, max(1.0, n / 24)))


def forma_lua(n):
    c = n / 2
    R = n * 0.36
    cx, cy = c - R * 0.12, c
    crescente = menos(circ(cx, cy, R), circ(cx + R * 0.62, cy - R * 0.38, R * 0.92))
    crateras = uniao(circ(cx - R * 0.32, cy + R * 0.28, R * 0.16),
                     circ(cx - R * 0.05, cy - R * 0.42, R * 0.11))
    estrelas = uniao(circ(n * 0.82, n * 0.22, max(0.9, n / 26)),
                     circ(n * 0.9, n * 0.46, max(0.7, n / 34)),
                     circ(n * 0.74, n * 0.12, max(0.6, n / 40)))
    return uniao(menos(crescente, crateras), estrelas)


# ---------- ícones em partes, aprovados em design/modelos/icones-menu.html (F16.12) ----------

def espelho(f):
    return lambda x, y: f(24 - x, y)


def livro():
    capa = uniao(rect(1, 7, 23, 21), rect(10, 20, 14, 22))
    pagina = poli([(2, 5), (4, 4), (8, 4), (12, 7), (12, 20), (9, 18), (2, 18)])
    linhas = uniao(rect(5, 8, 9, 9), rect(5, 11, 10, 12), rect(5, 14, 10, 15))
    p = com_escuro(pagina, linhas)
    e = com_escuro(espelho(pagina), espelho(linhas))
    return pilha((capa, "escuro"), (p, "base"), (e, "base"))


def pagina_pena():
    folha = com_escuro(rect(2, 4, 17, 23),
                       uniao(rect(5, 9, 10, 10), rect(5, 12, 9, 13), rect(5, 19, 14, 20)))
    pena = poli([(23, 0), (23, 6), (19, 12), (13, 14.5), (11, 12), (14, 6), (19, 1.5)])
    haste = barra(7.5, 18, 20, 4, 1.3)
    return pilha((folha, "base"), (pena, "claro"), (haste, "contorno"))


def maos_dadas():
    """De frente: as mãos se cruzam e os quatro dedos aparecem embaixo."""
    mao_e = poli([(0, 3), (6, 3), (12, 5), (18, 10), (18, 14), (3, 14), (0, 12)])
    mao_d = poli([(24, 3), (18, 3), (12, 2), (8, 3), (4, 8), (4, 10), (7, 11), (11, 8), (14, 9), (20, 15), (24, 13)])
    dedos = [uniao(rect(x, 9, x + 5, y - 3), rect(x + 1, 9, x + 6, y - 1), rect(x + 2, 10, x + 5, y))
             for x, y in ((14, 18), (10, 21), (6, 22), (2, 19))]
    return pilha((mao_e, "base"), *[(d, "base") for d in dedos], (mao_d, "escuro"))


def bau_aberto():
    tampa = com_escuro(poli([(4, 1), (20, 1), (23, 9), (23, 12), (1, 12), (1, 9)]), rect(4, 5, 20, 12))
    moedas = uniao(circ(7.5, 11, 2.8), circ(12, 9.5, 3.4), circ(16.5, 11, 2.8))
    caixa = com_escuro(rect(1, 12, 23, 23), uniao(rect(5, 13, 6, 22), rect(18, 13, 19, 22)))
    fecho = rect(10, 11, 14, 17)
    return pilha((tampa, "escuro"), (moedas, "claro"), (caixa, "base"), (fecho, "claro"))


PEITORAL = ["..####....", ".######...", ".#########", "..########", "..########", ".########x", "#########x",
            "#########x", "#########x", "#########x", ".#x######x", ".##xxxxxxx", "..########", "..#######x",
            "..xxxxxxxx", "...######x", "...#######", "..xxxxxxxx", "..########", ".#########"]


def espada_cruzada(ponta, base):
    """Espada reta: lâmina clara, guarda atravessada e cabo no tom da sombra."""
    (px, py), (bx, by) = ponta, base
    c = math.hypot(bx - px, by - py)
    ux, uy = (bx - px) / c, (by - py) / c
    guarda = barra(bx - uy * 5, by + ux * 5, bx + uy * 5, by - ux * 5, 3.2)
    return [(barra(px, py, bx, by, 4), "claro"), (barra(bx, by, bx + ux * 6, by + uy * 6, 3.6), "escuro"),
            (guarda, "claro")]


def peitoral_com_espada():
    """Só o peitoral, inteiro, com a espada cruzada no canto de baixo."""
    return pilha((mapa(PEITORAL, 0, 0), "base"), *espada_cruzada((7.5, 23.5), (18.5, 12.5)))


def personagens():
    def busto(cx, topo):
        cabeca = uniao(rect(cx - 3, topo, cx + 3, topo + 8), rect(cx - 4, topo + 1, cx + 4, topo + 7))
        ombros = uniao(rect(cx - 5, topo + 9, cx + 5, 23), rect(cx - 6, topo + 10, cx + 6, 23),
                       rect(cx - 7, topo + 12, cx + 7, 23))
        return cabeca, ombros
    a, b = busto(17, 1), busto(8, 4)
    return pilha((a[1], "escuro"), (a[0], "escuro"), (b[1], "base"), (b[0], "base"))


# ---------- ícones 24 × 24 ----------

def icones():
    n = 24
    f = {}
    f["Ficha"] = (menos(rect(4, 2, 20, 22),
                        rect(7, 6, 17, 7), rect(7, 10, 17, 11),
                        rect(7, 14, 17, 15), rect(7, 18, 14, 19)), "lua")
    f["Itens"] = (bau_aberto(), "sol")
    f["Conhecimentos"] = (livro(), "lua")
    f["Chat"] = (menos(uniao(rect(3, 4, 21, 17), poli([(7, 16), (7, 22), (13, 16)])),
                       rect(7, 9, 8, 10), rect(11, 9, 12, 10), rect(15, 9, 16, 10)), "lua")
    f["Mais"] = (uniao(rect(3, 3, 11, 11), rect(13, 3, 21, 11),
                       rect(3, 13, 11, 21), rect(13, 13, 21, 21)), "lua")
    f["Lore"] = (menos(poli([(12, 1), (14, 10), (23, 12), (14, 14), (12, 23),
                             (10, 14), (1, 12), (10, 10)]), circ(12, 12, 2.2)), "sol")
    f["Guia"] = (uniao(rect(4, 2, 6, 22),
                       poli([(6, 3), (20, 3), (16, 8), (20, 13), (6, 13)])), "lua")
    f["Armazém"] = (menos(uniao(rect(3, 4, 21, 10), rect(3, 10, 21, 21)),
                          rect(3, 9.5, 21, 10.5), rect(11, 14, 13, 18)), "sol")
    # Quadro com montanhas e estrela (F19.1).
    f["Biblioteca"] = (uniao(menos(rect(1, 3, 23, 21), rect(4, 6, 20, 18)),
                             poli([(4, 18), (9, 9), (13, 15), (15.5, 12), (20, 18)]),
                             circ(16, 8.6, 1.6)), "sol")
    f["Vida"] = (uniao(circ(8, 9, 5), circ(16, 9, 5),
                       poli([(3.6, 11), (20.4, 11), (12, 21)])), "vida")
    f["Estamina"] = (poli([(15, 1), (5, 14), (11, 14), (9, 23), (19, 9), (13, 9), (16, 1)]), "sol")
    f["PM"] = (uniao(circ(12, 15, 7), poli([(12, 2), (5.5, 13.5), (18.5, 13.5)])), "lua")
    trinco = uniao(menos(anel(12, 9, 5, 3), rect(0, 11, 24, 24)))
    f["Cadeado fechado"] = (menos(uniao(rect(5, 11, 19, 22), trinco), circ(12, 16, 1.6)), "sol")
    f["Cadeado aberto"] = (menos(uniao(rect(5, 11, 19, 22),
                                       menos(anel(12, 6, 5, 3), rect(0, 9, 24, 24),
                                             rect(0, 0, 9.5, 9))),
                                 circ(12, 16, 1.6)), "sol")
    f["Alça de arrasto"] = (uniao(circ(9, 6, 1.8), circ(15, 6, 1.8),
                                  circ(9, 12, 1.8), circ(15, 12, 1.8),
                                  circ(9, 18, 1.8), circ(15, 18, 1.8)), "lua")
    f["Mais (+)"] = (uniao(rect(10, 4, 14, 20), rect(4, 10, 20, 14)), "sol")
    f["Menos (−)"] = (rect(4, 10, 20, 14), "sol")
    # Sub-abas da Ficha (UI.4): Habilidades, Anotações e Versões.
    def espada(espelho):
        def p(x, y):
            return (24 - x, y) if espelho else (x, y)
        return uniao(barra(*p(2.5, 2.5), *p(15, 15), 3.6),
                     barra(*p(10.5, 19.5), *p(19.5, 10.5), 2.8),
                     barra(*p(15, 15), *p(19, 19), 2.8),
                     circ(*p(20, 20), 2.3))
    f["Habilidades"] = (uniao(espada(False), espada(True)), "sol")
    f["Anotações"] = (pagina_pena(), "lua")
    f["Versões"] = (menos(uniao(rect(4, 2, 20, 5), rect(4, 19, 20, 22),
                                poli([(6, 5), (18, 5), (13.2, 12), (18, 19), (6, 19), (10.8, 12)])),
                          poli([(10, 7), (14, 7), (12, 9.5)])), "sol")
    # Marca de personagem morto (F17.1): vai sempre com a palavra "Morto".
    f["Caveira"] = (com_escuro(uniao(circ(12, 10, 8.2), rect(7.5, 13, 16.5, 20.5)),
                               uniao(circ(8.6, 10.6, 2.5), circ(15.4, 10.6, 2.5),
                                     poli([(12, 13), (10.6, 15.6), (13.4, 15.6)]),
                                     rect(9.5, 17.5, 10.5, 21), rect(11.5, 17.5, 12.5, 21),
                                     rect(13.5, 17.5, 14.5, 21))), "osso")
    # Sub-aba Familiares (F17.3): duas estrelas ligadas por uma órbita. Nunca pata:
    # familiar não é só bicho.
    grande, pequena = estrela4(9.5, 14.5, 7.4, 2.6), estrela4(17.5, 6.5, 5.0, 1.9)
    orbita = menos(circ(9.5, 14.5, 10.7), circ(9.5, 14.5, 9.3), circ(17.5, 6.5, 4.2))
    f["Familiares"] = (com_fio(uniao(grande, pequena), orbita), "sol")
    # Botão "Cálculos" da ficha (F17.7): uma calculadora, com visor e teclas.
    teclas = [rect(x, y, x + 2, y + 2) for x in (7, 11, 15) for y in (11, 14, 17)]
    f["Cálculos"] = (menos(rect(4, 2, 20, 22), rect(7, 5, 17, 8), *teclas), "sol")
    # Origem dos valores a mais na ficha (F17.11): maestria é uma espada com uma
    # estrela; bônus manual, um lápis com o sinal de mais.
    f["Maestria"] = (uniao(espada(True), estrela4(6.5, 6.5, 6.5, 2.4)), "lua")
    f["Bônus manual"] = (uniao(barra(8, 17, 19, 6, 5.6),
                               poli([(4.6, 14.4), (10.4, 20.2), (2.4, 22.2)]),
                               rect(1, 5, 11, 9), rect(4, 2, 8, 12)), "lua")
    # Relações e Personagens, no menu, e Itens dentro da ficha (F16.12).
    f["Relações"] = (maos_dadas(), "lua")
    f["Equipamento"] = (peitoral_com_espada(), "sol")
    f["Personagens"] = (personagens(), "lua")
    # Estandarte das facções (F20.1): no app, a cor é a de cada facção.
    f["Facções"] = (menos(uniao(rect(2, 2, 22, 5),
                                poli([(5, 5), (19, 5), (19, 22), (12, 17), (5, 22)])),
                          estrela4(12, 11, 4.6, 1.7)), "sol")
    return f


def barra(x0, y0, x1, y1, largura):
    """Faixa reta de (x0, y0) a (x1, y1), com a largura dada (lâminas, lápis)."""
    dx, dy = x1 - x0, y1 - y0
    comp = math.hypot(dx, dy)
    nx, ny = -dy / comp * largura / 2, dx / comp * largura / 2
    return poli([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)])


def caminhos(fn, n):
    """Mesmo sombreamento de svg_forma, mas devolve só os textos 'd' por camada."""
    grupos = grupos_da_forma(fn, n)
    return {classe: "".join(f"M{x} {y}h1v1h-1z" for x, y in grupos.get(classe, []))
            for classe in ("o", "b", "s", "h")}


def grupos_estrela_polar():
    """Estrela polar, o ícone do mestre no Chat (F18.3), em grade de 16.

    Tem o desenho do modelo aprovado (design/modelos/gera_arte.py): miolo claro,
    sem contorno escuro, para brilhar no fundo de noite.
    """
    n, c = 16, 8
    fora = mascara(estrela4(c, c, c - 0.4, n * 0.2), n)
    miolo = mascara(uniao(estrela4(c, c, c * 0.55, n * 0.12), rect(c - 1, c - 1, c + 1, c + 1)), n)
    pontos = [(x, y) for y in range(n) for x in range(n) if fora[y][x]]
    return {"b": [(x, y) for x, y in pontos if not miolo[y][x]],
            "h": [(x, y) for x, y in pontos if miolo[y][x]]}


def caminhos_estrela_polar():
    grupos = grupos_estrela_polar()
    return {classe: "".join(f"M{x} {y}h1v1h-1z" for x, y in grupos.get(classe, []))
            for classe in ("o", "b", "s", "h")}


def svg_estrela_polar():
    camadas = "".join(f'<path class="{classe}" d="{d}"/>'
                      for classe, d in caminhos_estrela_polar().items() if d)
    return f'<svg viewBox="0 0 16 16" shape-rendering="crispEdges">{camadas}</svg>'


def pagina():
    cartoes = []
    for nome, (fn, familia) in icones().items():
        svg = svg_forma(fn, 24)
        cartoes.append(
            f'<figure class="cartao {familia}">'
            f'<div class="g">{svg}</div><div class="m">{svg}</div><div class="p">{svg}</div>'
            f'<figcaption>{html.escape(nome)}</figcaption></figure>')
    emblema_sol = svg_forma(forma_sol(48), 48)
    emblema_lua = svg_forma(forma_lua(48), 48)
    estrela_polar = svg_estrela_polar()
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rascunho v2 de ícones e emblemas</title>
<style>
  :root {{ color-scheme: dark; }}
  body {{ margin: 0; background: #0C0A1D; color: #F4F0FF;
         font-family: Inter, system-ui, sans-serif; padding: 16px; }}
  h1 {{ font-family: Cinzel, Georgia, serif; color: #FFD27A; font-size: 22px; margin: 8px 0 4px; }}
  h2 {{ font-family: Cinzel, Georgia, serif; color: #FFD27A; font-size: 17px; margin: 24px 0 8px; }}
  p.intro {{ color: #B7AED6; font-size: 14px; line-height: 1.5; max-width: 62ch; }}
  .emblemas {{ display: flex; flex-wrap: wrap; gap: 16px; }}
  .emblema {{ background: #161233; border: 1px solid #2A1F55; border-radius: 8px;
             padding: 16px; display: grid; justify-items: center; gap: 8px; }}
  .emblema svg {{ width: 192px; height: 192px; }}
  .grade {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }}
  .cartao {{ margin: 0; background: #161233; border: 1px solid #2A1F55; border-radius: 8px;
             padding: 12px; display: grid; gap: 10px; justify-items: center; }}
  .cartao .g svg {{ width: 96px; height: 96px; }}
  .cartao .m svg {{ width: 48px; height: 48px; }}
  .cartao .p svg {{ width: 24px; height: 24px; }}
  .cartao .g, .cartao .m, .cartao .p {{ display: flex; align-items: flex-end; gap: 0; }}
  .cartao figcaption {{ font-size: 13px; color: #B7AED6; text-align: center; }}
  .linha {{ display: flex; align-items: flex-end; gap: 14px; }}
  /* paletas: contorno (o), base (b), sombra (s), luz (h) */
  .sol  {{ --o:#4E2606; --b:#F5A623; --s:#B8560F; --h:#FFE7A8; }}
  .lua  {{ --o:#1C1248; --b:#8B6CFF; --s:#5A3FC2; --h:#E6DDFF; }}
  .vida {{ --o:#4A0E1E; --b:#E5486B; --s:#A62443; --h:#FFD0DA; }}
  .osso {{ --o:#2A2440; --b:#E6E0F5; --s:#B7AED6; --h:#FFFFFF; }}
  svg path.o {{ fill: var(--o); }}
  svg path.b {{ fill: var(--b); }}
  svg path.s {{ fill: var(--s); }}
  svg path.h {{ fill: var(--h); }}
  .emblema.sol  {{ --o:#4E2606; --b:#F5A623; --s:#B8560F; --h:#FFE7A8; }}
  .emblema.lua  {{ --o:#1C1248; --b:#8B6CFF; --s:#5A3FC2; --h:#E6DDFF; }}
</style>
</head>
<body>
<h1>Rascunho v2: emblemas e ícones pixel</h1>
<p class="intro">Ícones em grade de 24 × 24, com contorno escuro, luz no topo e sombra embaixo e à direita.
Cada ícone aparece em 96, 48 e 24 px. Emblemas de Sol e Lua em grade de 48 × 48. São desenhos
próprios, no estilo dos emblemas de referência, sem cópia das imagens.</p>

<h2>Emblemas</h2>
<div class="emblemas">
  <div class="emblema sol">{emblema_sol}<span>Sol (Solares)</span></div>
  <div class="emblema lua">{emblema_lua}<span>Lua (Lunares)</span></div>
  <div class="emblema sol">{estrela_polar}<span>Estrela polar (o mestre, no Chat)</span></div>
</div>

<h2>Ícones de interface</h2>
<div class="grade">
{''.join(cartoes)}
</div>
</body>
</html>
"""


if __name__ == "__main__":
    destino = sys.argv[1]
    with open(destino, "w", encoding="utf-8") as arquivo:
        arquivo.write(pagina())
    print(f"gerado em {destino}")
