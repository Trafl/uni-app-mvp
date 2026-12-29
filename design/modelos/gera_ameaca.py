#!/usr/bin/env python3
# Desenha os emblemas dos sete níveis de ameaça e monta o modelo, com a legenda que o jogador vê.
# Uso: python design/modelos/gera_ameaca.py design/modelos/ameaca.html
# O dono escolheu as insígnias (grade de 48): o símbolo num escudo que ganha pontas, asas e
# coroa a cada nível. O símbolo sozinho (grade de 32) fica só para a comparação. Desenhos próprios. O app usa o
# mesmo desenho: python design/modelos/gera_ameaca.py --app src/features/fichas/insigniasAmeaca.ts
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "pixel"))

from gera_icones_v2 import (TONS, barra, circ, com_escuro, estrela4,  # noqa: E402
                            grupos_da_forma, menos, poli, rect, uniao)

# contorno, sombra, base e luz de cada família de cor
CORES = {
    "inofensivo": ("#26324A", "#6F87A8", "#A9C1DA", "#E6F2FF"),
    "fraco": ("#12265C", "#2F62C9", "#5B95F5", "#CFE2FF"),
    "equilibrado": ("#0D3B22", "#1D8A4A", "#34C46E", "#C3F7D3"),
    "desafio": ("#4A3003", "#C98A12", "#FFD23F", "#FFF3B8"),
    "perigoso": ("#4A1A06", "#C2410C", "#FF7A2B", "#FFD7B0"),
    "letal": ("#3D0610", "#9C1227", "#E5263F", "#FFB3BB"),
    "deus": ("#2A0B52", "#7C3AED", "#C084FC", "#FDF4FF"),
    "aco": ("#1B2233", "#7D8AA5", "#C3CEE0", "#FFFFFF"),
    "madeira": ("#3A2010", "#7A4A22", "#A9703A", "#DCA86A"),
    "ouro": ("#4E2606", "#B8560F", "#F5A623", "#FFE7A8"),
    "fio": ("#C3CEE0", "#C3CEE0", "#C3CEE0", "#C3CEE0"),
    "noite": ("#0B0820", "#161233", "#211A47", "#2A1F55"),
}

# chave, nome, leitura, razão mínima e máxima (soma do personagem dividida pela do PC)
NIVEIS = [
    ("inofensivo", "Inofensivo", "Não ameaça ninguém.", None, 0.5),
    ("fraco", "Fraco", "Perde para o seu personagem.", 0.5, 0.8),
    ("equilibrado", "Equilibrado", "Um contra um, de igual para igual.", 0.8, 1.25),
    ("desafio", "Desafio", "Mais forte, mas dá para vencer.", 1.25, 2),
    ("perigoso", "Perigoso", "Sozinho, a chance é pequena.", 2, 3),
    ("letal", "Letal", "Sozinho, é morte quase certa.", 3, 5),
    ("deus", "Deus", "Outra ordem de poder.", 5, None),
]


# ---------- símbolos, em grade de 32: lista de (forma, cor, tom), da de trás para a da frente ----------

def broto(c):
    haste = uniao(rect(15, 15, 17, 30), rect(14, 26, 18, 30))
    esq = poli([(16, 18), (9, 18), (3, 12), (2, 5), (9, 6), (15, 11)])
    dir_ = poli([(16, 15), (17, 8), (22, 3), (30, 2), (29, 9), (24, 14)])
    return [(haste, c, "escuro"), (esq, c, "base"), (dir_, c, "claro")]


def espada_quebrada(c):
    """A lâmina partida no meio e a ponta caída ao lado."""
    lamina = poli([(8, 20), (8, 4), (11, 8), (13, 5), (18, 11), (18, 20)])
    ponta = poli([(21, 13), (26, 1), (31, 10), (28, 13), (25, 11)])
    return [(rect(10, 22, 16, 30), "madeira", "base"), (lamina, c, "base"), (ponta, c, "claro"),
            (rect(3, 18, 23, 23), "aco", "base"), (circ(13, 29, 3), "aco", "base")]


def balanca(c):
    pratos = [(menos(circ(x, 19, 6), rect(0, 0, 32, 19)), c, "base") for x in (7, 25)]
    fios = [(uniao(barra(x, 8, x - 5, 19, 1.3), barra(x, 8, x + 5, 19, 1.3)), "fio", "base") for x in (7, 25)]
    return [*fios, *pratos, (rect(14, 5, 18, 28), c, "base"), (rect(9, 26, 23, 30), c, "escuro"),
            (rect(4, 6, 28, 9.5), c, "claro"), (circ(16, 5, 3.4), c, "claro")]


def espada(px, py, bx, by, c):
    k = math.hypot(bx - px, by - py)
    ux, uy = (bx - px) / k, (by - py) / k
    return [(barra(bx, by, bx + ux * 6, by + uy * 6, 3.4), "madeira", "base"),
            (barra(px, py, bx, by, 5), "aco", "base"),
            (barra(bx - uy * 5.5, by + ux * 5.5, bx + uy * 5.5, by - ux * 5.5, 3.6), c, "base")]


def espadas(c):
    return espada(3, 3, 21.5, 21.5, c) + espada(29, 3, 10.5, 21.5, c)


def garras(c):
    def risco(x, topo, fim, g):
        return poli([(x + 5, topo), (x + 5 + g, topo + 5), (x + 3 + g, topo + 13), (x - 4, fim),
                     (x - 2, topo + 14), (x + 1, topo + 6)])
    return [(risco(5, 3, 27, 2), c, "base"), (risco(14, 1, 31, 3), c, "base"), (risco(23, 3, 27, 2), c, "base")]


def foice(c):
    lamina = menos(poli([(27, 4), (24, 11), (15, 9.5), (8, 13), (2, 21), (3, 11), (9, 4), (18, 1)]),
                   circ(13, 24, 11.5))
    return [(barra(25, 3, 13, 31, 3.6), "madeira", "base"), (lamina, c, "base"),
            (uniao(rect(21, 4, 28, 10)), "aco", "base")]


# Asa cheia, com a ponta para cima e penas recortadas embaixo; a raiz fica em (0, 0).
ASA = [(0, -4), (4, -9), (9, -13), (16, -16), (15, -10), (17, -9), (14, -4), (15.5, -2), (11.5, 2),
       (12, 4), (8, 6), (7, 9), (0, 8)]


def asa(cx, cy, k, lado):
    return poli([(cx + x * k * lado, cy + y * k) for x, y in ASA])


def penas(cx, cy, k, lado):
    """Os riscos que separam as penas."""
    r = [((3, 1), (13, -6)), ((3, 4), (10.5, 0))]
    return uniao(*[barra(cx + a * k * lado, cy + b * k, cx + d * k * lado, cy + e * k, 1.2) for (a, b), (d, e) in r])


def asas(cx, cy, k, cor, tom, meia):
    return [(com_escuro(asa(cx + meia * d, cy, k, d), penas(cx + meia * d, cy, k, d)), cor, tom) for d in (-1, 1)]


def coroa(cx, y, meia, alt):
    return poli([(cx - meia, y), (cx - meia - 1, y - alt), (cx - meia / 2, y - alt * 0.45), (cx, y - alt * 1.25),
                 (cx + meia / 2, y - alt * 0.45), (cx + meia + 1, y - alt), (cx + meia, y)])


def divino(c):
    return [*asas(16, 19, 0.86, c, "claro", 2), (estrela4(16, 21, 10.5, 4.2), "ouro", "claro"),
            (circ(16, 21, 3.2), c, "base"), (coroa(16, 11, 5.5, 7), "ouro", "claro")]


SIMBOLOS = {"inofensivo": broto, "fraco": espada_quebrada, "equilibrado": balanca, "desafio": espadas,
            "perigoso": garras, "letal": foice, "deus": divino}


# ---------- insígnias, em grade de 48 ----------

def menor(partes, k, ox, oy):
    def mover(f):
        nova = lambda x, y: f((x - ox) / k, (y - oy) / k)  # noqa: E731
        return nova
    return [(mover(f), c, t) for f, c, t in partes]


def escudo(cx, cy, meia, alto, baixo):
    return poli([(cx, cy - alto - 2), (cx + meia * 0.55, cy - alto), (cx + meia, cy - alto - 1),
                 (cx + meia, cy + baixo * 0.25), (cx + meia * 0.62, cy + baixo * 0.7), (cx, cy + baixo),
                 (cx - meia * 0.62, cy + baixo * 0.7), (cx - meia, cy + baixo * 0.25),
                 (cx - meia, cy - alto - 1), (cx - meia * 0.55, cy - alto)])


def estrela(c):
    return [(estrela4(16, 16, 16, 6.4), "ouro", "claro"), (circ(16, 16, 5), c, "base")]


def raios(cx, cy, r):
    return [(poli([(cx + 12 * math.cos(a - .16), cy + 12 * math.sin(a - .16)),
                   (cx + r * math.cos(a), cy + r * math.sin(a)),
                   (cx + 12 * math.cos(a + .16), cy + 12 * math.sin(a + .16))]), "ouro", "base")
            for a in [i * math.pi / 8 for i in range(16)]]


def insignia(chave):
    c = chave
    s = menor(SIMBOLOS[chave](c), 0.74, 12.2, 13)
    if chave == "inofensivo":
        return [(circ(24, 25, 17), "aco", "escuro"), (circ(24, 25, 14), "noite", "base"), *menor(broto(c), 0.7, 12.8, 13.8)]
    if chave == "fraco":
        return [(escudo(24, 24, 16, 13, 20), "madeira", "base"), (escudo(24, 24, 13, 10, 16), "noite", "base"), *s]
    partes, moldura, fundo = [], c, "noite"
    if chave == "desafio":
        partes = [(poli([(24 + 12 * d, 12), (24 + 23 * d, 6), (24 + 21 * d, 24), (24 + 12 * d, 33)]), c, "escuro")
                  for d in (-1, 1)]
    if chave == "perigoso":
        partes = asas(24, 22, 0.82, c, "escuro", 11)
        partes += [(poli([(24 + 5 * d, 13), (24 + 13 * d, 1), (24 + 15 * d, 13)]), c, "claro") for d in (-1, 1)]
    if chave == "letal":
        partes = asas(24, 23, 0.95, c, "escuro", 8)
        partes += [(poli([(24 + 3 * d, 13), (24 + 10 * d, 8), (24 + 9 * d, 0), (24 + 16 * d, 6), (24 + 15 * d, 14)]),
                    "aco", "base") for d in (-1, 1)]
        partes += [(poli([(18, 38), (30, 38), (24, 48)]), "aco", "base")]
    if chave == "deus":
        partes = raios(24, 26, 23) + asas(24, 25, 1.05, c, "claro", 6)
        moldura = "ouro"
        s = menor(estrela(c), 0.68, 13.2, 15.5)
    partes += [(escudo(24, 24, 15, 12, 20), moldura, "base"), (escudo(24, 24, 12, 9, 16), fundo, "base"), *s]
    if chave == "deus":
        partes.append((coroa(24, 14, 8, 10), "ouro", "claro"))
    return partes


# ---------- desenho ----------

def grade(partes, n):
    g = {}
    for forma, cor, tom in partes:
        for classe, pixels in grupos_da_forma(forma, n).items():
            cor_px = CORES[cor]["osbh".index(TONS[tom].get(classe, classe))]
            for p in pixels:
                g[p] = cor_px
    return g


def caminhos(g, n):
    por_cor = {}
    for y in range(n):
        x = 0
        while x < n:
            cor = g.get((x, y))
            if cor is None:
                x += 1
                continue
            fim = x
            while g.get((fim, y)) == cor:
                fim += 1
            por_cor.setdefault(cor, []).append(f"M{x} {y}h{fim - x}v1H{x}z")
            x = fim
    return {cor: "".join(d) for cor, d in por_cor.items()}


def svg(g, n, tam):
    return (f'<svg width="{tam}" height="{tam}" viewBox="0 0 {n} {n}" shape-rendering="crispEdges" aria-hidden="true">'
            + "".join(f'<path fill="{c}" d="{d}"/>' for c, d in caminhos(g, n).items()) + "</svg>")


def num(v):
    return f"{v:g}".replace(".", ",")


def faixa(a, b):
    if a is None:
        return f"até {num(b)} vez"
    if b is None:
        return f"{num(a)} vezes ou mais"
    return f"{num(a)} a {num(b)} vezes" if b > 1 else f"{num(a)} a {num(b)} vez"


def escada(gs, n, tam):
    return '<ol class="escada">' + "".join(
        f'<li style="--cor:{CORES[k][2]};--claro:{CORES[k][3]}">{svg(gs[k], n, tam)}<strong>{nome}</strong>'
        f'<span>{faixa(a, b)}</span><small>{texto}</small></li>' for k, nome, texto, a, b in NIVEIS) + "</ol>"


# Nomes inventados: o repositório é público.
LISTA = [("Ovelha do moinho", "inofensivo"), ("Batedor novato", "fraco"), ("Guarda da ponte", "equilibrado"),
         ("Capitã Mirela", "desafio"), ("Fera do pântano", "perigoso"), ("Carrasco de Orm", "letal"),
         ("Aquele que dorme", "deus")]


def lista(titulo, gs, n, tam):
    nomes = {k: nome for k, nome, *_ in NIVEIS}
    linhas = "".join(
        f'<li class="linha linha--{k}" style="--cor:{CORES[k][2]};--claro:{CORES[k][3]}"><span class="avatar">{quem[0]}</span>'
        f'<span class="quem">{quem}</span><span class="selo">{svg(gs[k], n, tam)}<b>{nomes[k]}</b></span></li>'
        for quem, k in LISTA)
    return f'<div class="celular"><h3>{titulo}</h3><ul>{linhas}</ul></div>'


PODER = 3000  # Poder total inventado, do PC de quem olha.


def milhar(v):
    return f"{round(v):,}".replace(",", ".")


def em_palavras(a, b):
    if a is None:
        return "Menos da metade do seu poder"
    if b is None:
        return f"{num(a)} vezes o seu poder ou mais"
    if b <= 1:
        return f"De {num(a * 100)}% a {num(b * 100)}% do seu poder"
    if a < 1:
        return "Quase o mesmo poder que o seu"
    return f"De {num(a)} a {num(b)} vezes o seu poder"


def em_numeros(a, b):
    if a is None:
        return f"abaixo de {milhar(b * PODER)}"
    if b is None:
        return f"{milhar(a * PODER)} ou mais"
    return f"{milhar(a * PODER)} a {milhar(b * PODER - 1)}"


def legenda(gs, quem=None, chave=None):
    """Do mais forte ao mais fraco. Aberta por uma insígnia, marca o nível dela."""
    linhas = "".join(
        f'<li class="{"aqui" if k == chave else ""}" style="--cor:{CORES[k][2]};--claro:{CORES[k][3]}">{svg(gs[k], 48, 48)}'
        f'<div><strong>{nome}</strong><span>{em_palavras(a, b)}</span>'
        + (f'<em>{quem} está aqui</em>' if k == chave else "")
        + f'</div><b>{em_numeros(a, b)}</b></li>' for k, nome, _, a, b in reversed(NIVEIS))
    return (f'<div class="legenda moldura-joias"><h3>Níveis de ameaça</h3>'
            f'<p>Comparam a soma dos atributos do personagem com a do seu. Seu Poder total: <strong>{milhar(PODER)}</strong>.</p>'
            f'<ul>{linhas}</ul><p class="nota">Contam só os atributos. Vida, equipamentos, maestrias e energia ficam de fora: '
            f'um Desafio bem equipado pode ser pior do que parece.</p>'
            f'<div class="fim"><button type="button">Fechar</button></div></div>')


def pagina():
    a = {k: grade(f(k), 32) for k, f in SIMBOLOS.items()}
    b = {k: grade(insignia(k), 48) for k in SIMBOLOS}
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Modelo dos níveis de ameaça · UniPolaris</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="modelos.css" />
<style>
  /* Gerado por gera_ameaca.py. Não editar à mão. */
  .folha {{ max-width: 1240px; margin: 0 auto; padding: 24px 16px 48px; }}
  h1, h2 {{ font-family: var(--fonte-titulo); color: var(--sol-300); }}
  h1 {{ font-size: 1.5rem; }}
  h2 {{ font-size: 1.25rem; margin: 32px 0 4px; }}
  h3 {{ font-size: 1rem; color: var(--sol-300); margin: 0 0 10px; }}
  .folha p {{ color: var(--texto-suave); max-width: 72ch; }}
  .escada {{ list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 10px;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }}
  .escada li {{ display: grid; justify-items: center; align-content: start; gap: 4px; padding: 14px 8px; text-align: center;
    background: var(--noite-900); border: 1px solid var(--cor); border-radius: 10px; }}
  .escada strong {{ color: var(--claro); font-size: 1.0625rem; margin-top: 6px; }}
  .escada span {{ font-size: .875rem; font-weight: 600; }}
  .escada small {{ color: var(--texto-suave); font-size: .8125rem; }}
  .listas {{ display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); margin-top: 14px; }}
  .celular {{ background: var(--noite-950); border: 1px solid var(--lua-800); border-radius: 12px; padding: 14px 12px; }}
  .celular ul {{ list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }}
  .linha {{ display: flex; align-items: center; gap: 10px; min-height: 60px; padding: 4px 10px; border: 1px solid var(--cor);
    border-radius: 10px; background: linear-gradient(90deg, color-mix(in srgb, var(--cor) 18%, var(--noite-900)), var(--noite-900) 65%); }}
  .linha--letal, .linha--deus {{ border-width: 2px; box-shadow: 0 0 12px color-mix(in srgb, var(--cor) 55%, transparent); }}
  .avatar {{ flex: none; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center;
    background: var(--lua-800); font-weight: 700; }}
  .quem {{ flex: 1; min-width: 0; font-weight: 600; }}
  .selo {{ display: grid; justify-items: center; width: 84px; flex: none; }}
  .celular .entenda {{ margin: 0 0 12px; background: none; border: 1px solid var(--lua-700, #4a3a8f); border-radius: 999px;
    color: var(--sol-300); font: inherit; font-weight: 600; min-height: 44px; padding: 0 16px; }}
  .legenda {{ background: var(--noite-900); border: 2px solid var(--sol-500); border-radius: 4px; padding: 18px 14px; }}
  .legenda h3 {{ font-family: var(--fonte-titulo); font-size: 1.25rem; margin: 0 0 6px; }}
  .legenda p {{ font-size: .9375rem; margin: 0 0 10px; }}
  .legenda p strong {{ color: var(--texto); }}
  .legenda ul {{ list-style: none; margin: 0 0 12px; padding: 0; }}
  .legenda li {{ display: flex; align-items: center; gap: 10px; padding: 6px; border-top: 1px solid var(--lua-800); }}
  .legenda li svg {{ flex: none; }}
  .legenda li div {{ flex: 1; min-width: 0; display: grid; }}
  .legenda li strong {{ color: var(--claro); }}
  .legenda li span {{ font-size: .875rem; color: var(--texto-suave); }}
  .legenda li em {{ font-style: normal; font-weight: 700; font-size: .8125rem; color: var(--claro); }}
  .legenda li b {{ flex: none; width: 84px; text-align: right; font-size: .875rem; font-variant-numeric: tabular-nums; }}
  .legenda li.aqui {{ border: 2px solid var(--cor); border-radius: 8px; background: color-mix(in srgb, var(--cor) 16%, var(--noite-900)); }}
  .legenda .nota {{ font-size: .875rem; }}
  .legenda .fim {{ text-align: right; }}
  .legenda button {{ min-height: 44px; padding: 0 22px; border-radius: 999px; border: 1px solid var(--fio-ouro);
    background: var(--botao-fundo); color: var(--texto); font: inherit; font-weight: 700; }}
  .selo b {{ color: var(--claro); font-size: .75rem; }}
</style>
</head>
<body>
<main class="folha">
  <h1>Níveis de ameaça: insígnias e legenda</h1>
  <p>O nível é a soma dos atributos do personagem dividida pela soma do PC de quem olha. Os cortes esperam o mestre.</p>
  {escada(b, 48, 96)}
  <h2>A legenda, como o jogador vê</h2>
  <p>Abre pelo botão no alto da lista ou ao tocar numa insígnia. Pela insígnia, marca o nível daquele personagem.</p>
  <div class="listas">{lista("Personagens", b, 48, 48).replace("</h3>", '</h3><button type="button" class="entenda">Entenda os níveis</button>', 1)}
  {legenda(b)}{legenda(b, "Capitã Mirela", "desafio")}</div>
  <h2>Não escolhido: só os símbolos</h2>
  {escada(a, 32, 96)}
</main>
</body>
</html>
"""


def modulo():
    """O módulo do app, com uma lista de [cor, desenho] por insígnia."""
    linhas = ["// Gerado por design/modelos/gera_ameaca.py --app. Não editar à mão.", "",
              "import type { ChaveFaixaAmeaca } from './faixaAmeaca';", "",
              "export const INSIGNIAS_AMEACA: Record<ChaveFaixaAmeaca, readonly (readonly [string, string])[]> = {"]
    for chave in SIMBOLOS:
        camadas = caminhos(grade(insignia(chave), 48), 48)
        linhas += [f"  {chave}: [", *[f"    ['{cor}', '{d}']," for cor, d in camadas.items()], "  ],"]
    return "\n".join([*linhas, "};", ""])


if __name__ == "__main__":
    app = sys.argv[1] == "--app"
    destino = sys.argv[2 if app else 1]
    with open(destino, "w", encoding="utf-8", newline="\n") as arquivo:
        arquivo.write(modulo() if app else pagina())
    print(f"gerado em {destino}")
