"""Gera o rascunho da galáxia da energia (F16.1) e as formas usadas pelo app.

Uso:
    py -3 design/energia/gera_galaxia.py pagina design/energia/galaxia-rascunho.html
    py -3 design/energia/gera_galaxia.py ts src/features/fichas/galaxiaArte.ts

O mesmo cálculo (braços em espiral e poeira de estrelas, com semente fixa)
vira as constantes de src/features/fichas/galaxiaArte.ts (modo ts):
nada é sorteado na hora de desenhar, então o desenho é sempre igual.
"""

import math
import random
import sys

C = 85  # centro do viewBox 0 0 170 170, igual ao OrbitasEnergia
RAIOS = [24, 38, 52, 66, 80]
ANGULOS = [200, 270, 0, 135, 315]
CATEGORIAS = ['D', 'C', 'B', 'A', 'S']
# O que aparece em cada categoria (só descrição do desenho; a UI não mostra nomes de estágio).
ESTAGIOS = [
    'Só as órbitas, como hoje.',
    'O núcleo acende.',
    'Dois braços em espiral e um disco de luz.',
    'Braços cheios, braços menores e poeira de estrelas.',
    'Galáxia inteira, núcleo radiante e halo além da última órbita.',
]
POLARIDADES = [('', 'Sem polaridade'), ('positiva', 'Positiva'), ('negativa', 'Negativa')]
BRILHO_RAIO = [0, 24, 27, 30, 34]
CORACAO_RAIO = [0, 4, 4.5, 5, 6]


def f(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


def espiral(t, fase, r0=13.0, r1=78.0, voltas=0.8):
    """Ponto da espiral logarítmica em t de 0 a 1."""
    tmax = voltas * 2 * math.pi
    b = math.log(r1 / r0) / tmax
    th = t * tmax
    r = r0 * math.exp(b * th)
    a = th + fase
    return C + r * math.cos(a), C + r * math.sin(a), r, a


def braco(fase, largura, voltas=0.8, r1=78.0, n=40):
    """Braço afinado nas pontas: polígono fechado em volta da espiral."""
    esq, dir_ = [], []
    for i in range(n + 1):
        t = i / n
        x, y, _, _ = espiral(t, fase, r1=r1, voltas=voltas)
        x2, y2, _, _ = espiral(min(1, t + 0.01), fase, r1=r1, voltas=voltas)
        if t >= 1:
            x0, y0, _, _ = espiral(t - 0.01, fase, r1=r1, voltas=voltas)
            dx, dy = x - x0, y - y0
        else:
            dx, dy = x2 - x, y2 - y
        comp = math.hypot(dx, dy) or 1
        nx, ny = -dy / comp, dx / comp
        w = largura * (math.sin(math.pi * min(1, t * 1.25)) ** 0.9 if t < 0.8 else (1 - t) / 0.2 * 0.95)
        w = max(0.0, w)
        esq.append((x + nx * w, y + ny * w))
        dir_.append((x - nx * w, y - ny * w))
    pts = esq + dir_[::-1]
    return 'M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in pts) + ' Z'


def espinha(fase, voltas=0.8, r1=78.0, n=30, ate=0.92):
    pts = [espiral(i / n * ate, fase, r1=r1, voltas=voltas)[:2] for i in range(n + 1)]
    return 'M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in pts)


def poeira(qtd, fases, semente, espalha=5.0, fora=0):
    rnd = random.Random(semente)
    pts = []
    for k in range(qtd):
        fase = fases[k % len(fases)]
        t = 0.15 + rnd.random() * 0.8
        x, y, _, _ = espiral(t, fase)
        x += rnd.uniform(-espalha, espalha)
        y += rnd.uniform(-espalha, espalha)
        r = rnd.choice([0.6, 0.7, 0.8, 1.0, 1.2])
        tom = rnd.choice(['a', 'a', 'b', 'c'])
        pts.append((x, y, r, tom))
    for k in range(fora):
        a = rnd.uniform(0, 2 * math.pi)
        rr = rnd.uniform(70, 83)
        pts.append((C + rr * math.cos(a), C + rr * math.sin(a), rnd.choice([0.6, 0.8]), 'c'))
    return pts


def faiscas():
    out = []
    for k in range(8):
        a = math.radians(22.5 + k * 45)
        x, y = C + 82 * math.cos(a), C + 82 * math.sin(a)
        s = 2.2 if k % 2 == 0 else 1.5
        out.append(f'<path class="g-faisca" d="M{f(x)} {f(y - s)} L{f(x + s * 0.3)} {f(y - s * 0.3)} L{f(x + s)} {f(y)} '
                   f'L{f(x + s * 0.3)} {f(y + s * 0.3)} L{f(x)} {f(y + s)} L{f(x - s * 0.3)} {f(y + s * 0.3)} '
                   f'L{f(x - s)} {f(y)} L{f(x - s * 0.3)} {f(y - s * 0.3)} Z"/>')
    return ''.join(out)


P0, P1 = 0.0, math.pi           # braços principais
S0, S1 = math.pi / 2, 3 * math.pi / 2  # braços secundários

CAMADAS = {
    # estágio: conteúdo do grupo que gira (braços e poeira)
    2: ''.join(f'<path class="g-braco g-braco--fino" d="{braco(p, 2.6)}"/>' for p in (P0, P1)),
    3: ''.join(f'<path class="g-braco g-braco--sec" d="{braco(p, 3.2, voltas=0.7, r1=66)}"/>' for p in (S0, S1))
       + ''.join(f'<path class="g-braco" d="{braco(p, 6.5)}"/>' for p in (P0, P1)),
    4: ''.join(f'<path class="g-braco g-braco--sec" d="{braco(p, 4.2, voltas=0.75, r1=72)}"/>' for p in (S0, S1))
       + ''.join(f'<path class="g-braco g-braco--pleno" d="{braco(p, 8)}"/>' for p in (P0, P1))
       + ''.join(f'<path class="g-espinha" d="{espinha(p)}"/>' for p in (P0, P1)),
}
POEIRA = {
    3: poeira(30, [P0, P1, S0, S1], 7, espalha=4.5),
    4: poeira(56, [P0, P1, P0, P1, S0, S1], 11, espalha=5.5, fora=12),
}


def estrelas(est):
    return ''.join(f'<circle class="g-estrela g-estrela--{t}" cx="{f(x)}" cy="{f(y)}" r="{f(r)}"/>'
                   for x, y, r, t in POEIRA.get(est, []))


def svg(est, nivel, sobrio=False, pol=''):
    """Mesmo desenho que o componente faria: galáxia (estágio) + órbitas (nível)."""
    partes = []
    bloco_defs, sfx = defs()
    partes.append(bloco_defs)
    if not sobrio:
        g = []
        if est >= 4:
            g.append(f'<circle class="g-halo" cx="{C}" cy="{C}" r="84"/>')
            g.append(f'<circle class="g-halo-anel" cx="{C}" cy="{C}" r="83"/>')
        if est >= 2:
            g.append(f'<circle class="g-disco g-disco--{est}" cx="{C}" cy="{C}" r="72"/>')
        if est >= 2:
            g.append(f'<g class="g-giro">{CAMADAS[est]}{estrelas(est)}</g>')
        if est >= 4:
            g.append(f'<g class="g-faiscas">{faiscas()}</g>')
        if est >= 1:
            g.append(f'<circle class="g-brilho g-brilho--{est}" cx="{C}" cy="{C}" r="{BRILHO_RAIO[est]}"/>')
        grupo = ''.join(g)
        for nome in ('brilho', 'disco', 'halo'):
            grupo = grupo.replace(f'class="g-{nome} ', f'fill="url(#grad{sfx}-{nome})" class="g-{nome} ')
            grupo = grupo.replace(f'class="g-{nome}"', f'fill="url(#grad{sfx}-{nome})" class="g-{nome}"')
        grupo = grupo.replace('class="g-braco', f'fill="url(#grad{sfx}-braco)" class="g-braco')
        partes.append(f'<g class="orbitas-energia__galaxia" aria-hidden="true">{grupo}</g>')
    acesas = max(0, min(5, nivel))
    for i, r in enumerate(RAIOS):
        cls = 'o-orbita o-orbita--acesa' if i < acesas else 'o-orbita'
        partes.append(f'<circle class="{cls}" cx="{C}" cy="{C}" r="{r}"/>')
    partes.append(f'<circle class="o-nucleo" cx="{C}" cy="{C}" r="12"/>')
    if not sobrio and est >= 1:
        partes.append(f'<circle class="g-coracao g-coracao--{est}" cx="{C}" cy="{C}" r="{CORACAO_RAIO[est]}" aria-hidden="true"/>')
    for i, r in enumerate(RAIOS[:acesas]):
        a = math.radians(ANGULOS[i])
        partes.append(f'<circle class="o-planeta" cx="{f(C + math.cos(a) * r)}" cy="{f(C + math.sin(a) * r)}" r="4"/>')
    rotulo = f'Nível energético {acesas} de 5, categoria {CATEGORIAS[est]}'
    classe = f'o-grafico o-grafico--{pol}' if pol else 'o-grafico'
    return (f'<svg class="{classe}" viewBox="0 0 170 170" role="img" aria-label="{rotulo}">'
            + ''.join(partes) + '</svg>')


def dados(est, nivel, teto):
    return (f'<div class="o-dados"><p><span class="o-nivel">{nivel}</span> / 5 órbitas</p>'
            f'<p>Categoria <strong>{CATEGORIAS[est]}</strong></p>'
            f'<p>Teto de PM <strong>{teto}</strong></p></div>')


# Os degradês ficam dentro de cada desenho (ids únicos), como no componente:
# assim herdam as cores da polaridade do próprio SVG.
DEFS = '''<defs>
  <radialGradient id="grad-brilho" cx="85" cy="85" r="34" gradientUnits="userSpaceOnUse">
    <stop offset="0" class="s-centro" stop-opacity="0.95"/>
    <stop offset="0.35" class="s-meio" stop-opacity="0.45"/>
    <stop offset="1" class="s-meio" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="grad-braco" cx="85" cy="85" r="80" gradientUnits="userSpaceOnUse">
    <stop offset="0" class="s-centro"/>
    <stop offset="0.35" class="s-meio"/>
    <stop offset="0.7" class="s-borda"/>
    <stop offset="1" class="s-ponta"/>
  </radialGradient>
  <radialGradient id="grad-disco" cx="85" cy="85" r="72" gradientUnits="userSpaceOnUse">
    <stop offset="0" class="s-meio" stop-opacity="0.35"/>
    <stop offset="0.45" class="s-borda" stop-opacity="0.18"/>
    <stop offset="1" class="s-borda" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="grad-halo" cx="85" cy="85" r="85" gradientUnits="userSpaceOnUse">
    <stop offset="0.6" class="s-halo" stop-opacity="0"/>
    <stop offset="0.88" class="s-halo" stop-opacity="0.22"/>
    <stop offset="0.96" class="s-texto" stop-opacity="0.18"/>
    <stop offset="1" class="s-halo" stop-opacity="0"/>
  </radialGradient>
</defs>'''
CONTADOR = [0]


def defs():
    CONTADOR[0] += 1
    sfx = f'-{CONTADOR[0]}'
    return DEFS.replace('id="grad-', f'id="grad{sfx}-'), sfx

CSS = r'''
/* ===== Tokens copiados de src/ui/tokens.css (só para o rascunho abrir sozinho) ===== */
:root {
  --sol-500: #F5A623; --sol-300: #FFD27A; --sol-700: #B8560F;
  --lua-500: #8B6CFF; --lua-300: #C4B5FF; --lua-800: #2A1F55;
  --noite-950: #0C0A1D; --noite-900: #161233; --noite-800: #211A46;
  --texto: #F4F0FF; --texto-suave: #B7AED6;
  --fonte-titulo: 'Cinzel', Georgia, serif; --fonte-texto: 'Inter', system-ui, sans-serif;
  --espaco-1: 4px; --espaco-2: 8px; --espaco-3: 12px; --espaco-4: 16px; --espaco-6: 24px; --espaco-8: 32px;
  --texto-pequeno: 0.875rem;
  --borda: rgba(139, 108, 255, 0.35);
  --moldura-borda: rgba(245, 166, 35, 0.55);
  --moldura-raio: 14px;
  --moldura-fundo: linear-gradient(180deg, rgba(33, 26, 70, 0.92), rgba(22, 18, 51, 0.94));
  --moldura-sombra: inset 0 0 0 3px rgba(12, 10, 29, 0.9), inset 0 0 0 4px rgba(245, 166, 35, 0.22), 0 10px 30px rgba(0, 0, 0, 0.35);
  --ceu-estrelas:
    radial-gradient(1.5px 1.5px at 30px 40px, var(--texto) 50%, transparent 51%),
    radial-gradient(1px 1px at 120px 90px, var(--lua-300) 50%, transparent 51%),
    radial-gradient(1px 1px at 200px 20px, var(--texto) 50%, transparent 51%),
    radial-gradient(1.2px 1.2px at 260px 150px, var(--sol-300) 50%, transparent 51%),
    radial-gradient(1px 1px at 80px 190px, var(--texto) 50%, transparent 51%);
  --ceu-estrelas-tamanho: 300px 220px;
  --ceu-nebulosa:
    radial-gradient(ellipse 60% 40% at 15% 0%, rgba(139, 108, 255, 0.28), transparent 70%),
    radial-gradient(ellipse 50% 35% at 90% 5%, rgba(245, 166, 35, 0.16), transparent 70%);
  color-scheme: dark;
}
/* O modo sóbrio do app é html:root[data-sobrio='true']; aqui uma classe faz o mesmo papel. */
.sobrio { --ceu-estrelas: none; --ceu-nebulosa: none; --moldura-sombra: none; }

/* ===== Página do rascunho ===== */
* { box-sizing: border-box; }
body {
  margin: 0; padding: var(--espaco-6) var(--espaco-4) var(--espaco-8);
  font-family: var(--fonte-texto); color: var(--texto);
  background-color: var(--noite-950);
  background-image: var(--ceu-estrelas), var(--ceu-nebulosa);
  background-size: var(--ceu-estrelas-tamanho), var(--ceu-estrelas-tamanho), var(--ceu-estrelas-tamanho),
    var(--ceu-estrelas-tamanho), var(--ceu-estrelas-tamanho), 100% 100%, 100% 100%;
}
main { max-width: 1180px; margin: 0 auto; }
h1, h2 { font-family: var(--fonte-titulo); color: var(--sol-300); margin: 0 0 var(--espaco-2); }
h1 { font-size: 1.6rem; }
h2 { font-size: 1.15rem; margin-top: var(--espaco-8); }
.nota { color: var(--texto-suave); max-width: 72ch; line-height: 1.5; margin: 0 0 var(--espaco-4); }
.controles { display: flex; flex-wrap: wrap; gap: var(--espaco-4); margin: var(--espaco-4) 0; color: var(--texto-suave); font-size: var(--texto-pequeno); }
.controles label { display: inline-flex; gap: var(--espaco-2); align-items: center; min-height: 44px; cursor: pointer; }
.controles input { accent-color: var(--sol-500); width: 18px; height: 18px; }
.defs { position: absolute; width: 0; height: 0; overflow: hidden; }

.grade { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: var(--espaco-4); }
.cartao {
  background: var(--moldura-fundo); border: 1px solid var(--moldura-borda);
  border-radius: var(--moldura-raio); box-shadow: var(--moldura-sombra);
  padding: var(--espaco-4); display: flex; flex-direction: column; align-items: center; gap: var(--espaco-2);
  text-align: center;
}
.cartao__letra { font-family: var(--fonte-titulo); font-size: 1.75rem; color: var(--sol-300); line-height: 1; }
.cartao__nome { font-family: var(--fonte-titulo); font-size: 0.95rem; color: var(--texto); }
.cartao__texto { color: var(--texto-suave); font-size: var(--texto-pequeno); line-height: 1.45; margin: 0; }
.seta { color: var(--texto-suave); font-size: var(--texto-pequeno); text-align: center; margin: var(--espaco-2) 0 0; letter-spacing: 0.08em; }

/* ===== O que viria para Energia.css (mesmos tokens, sem hex) ===== */
.o-grafico { width: var(--tam, 150px); height: var(--tam, 150px); flex: none; overflow: visible; }
.o-orbita { fill: none; stroke: var(--borda); stroke-width: 1; stroke-dasharray: 2 5; }
.o-orbita--acesa { stroke: var(--sol-500); stroke-opacity: 0.85; stroke-dasharray: none; stroke-width: 1; }
.o-nucleo, .o-planeta { fill: var(--sol-300); }
.o-planeta { stroke: var(--noite-950); stroke-width: 1; }

/* Cores da galáxia por polaridade: sem polaridade, Sol no centro e Lua nas
   pontas; positiva, toda do Sol e girando no sentido horário; negativa, toda
   da Lua e girando no sentido anti-horário. */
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

.g-brilho--1 { opacity: 0.55; }
.g-brilho--2 { opacity: 0.7; }
.g-brilho--3 { opacity: 0.85; }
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

/* Giro lento: só os braços e a poeira, só sem redução de movimento. */
.g-giro { transform-box: view-box; transform-origin: 85px 85px; }
@media (prefers-reduced-motion: no-preference) {
  .com-giro .g-giro { animation: g-girar 240s linear infinite; }
  .com-giro .g-faisca { animation: g-pulsar 6s ease-in-out infinite; }
  .com-giro .g-faisca:nth-child(2n) { animation-delay: -3s; }
  .com-giro .o-grafico--positiva .g-giro { animation-name: g-girar-horario; }
}
@keyframes g-girar { to { transform: rotate(-360deg); } }
@keyframes g-girar-horario { to { transform: rotate(360deg); } }
@keyframes g-pulsar { 50% { opacity: 0.3; } }

/* Modo sóbrio: a galáxia some; fica o desenho de hoje. */
.sobrio .orbitas-energia__galaxia, .sobrio .g-coracao { display: none; }

/* Painel como na ficha (BlocoEnergia) */
.o-painel { display: flex; flex-wrap: wrap; align-items: center; gap: var(--espaco-4); }
.o-dados { display: flex; flex-direction: column; gap: var(--espaco-1); color: var(--texto-suave); text-align: left; }
.o-dados p { margin: 0; }
.o-dados strong { color: var(--texto); }
.o-nivel { font-family: var(--fonte-titulo); font-size: 1.875rem; font-weight: 700; color: var(--sol-300); }
.ampliado { --tam: 240px; }
.ampliado .grade { grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); }

/* Coluna de 390 px */
.celular {
  width: 390px; max-width: 100%; margin: 0 auto; border: 1px solid var(--borda); border-radius: 24px;
  padding: var(--espaco-4); background-color: var(--noite-950);
  background-image: var(--ceu-estrelas), var(--ceu-nebulosa);
  background-size: var(--ceu-estrelas-tamanho), var(--ceu-estrelas-tamanho), var(--ceu-estrelas-tamanho),
    var(--ceu-estrelas-tamanho), var(--ceu-estrelas-tamanho), 100% 100%, 100% 100%;
  overflow-x: hidden;
}
.celular .cartao { align-items: stretch; text-align: left; margin-bottom: var(--espaco-4); }
.celular h3 { font-family: var(--fonte-titulo); color: var(--sol-300); margin: 0 0 var(--espaco-2); font-size: 1rem; }
.lado { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(390px, 100%), 1fr)); gap: var(--espaco-6); align-items: start; }
'''


def pagina():
    cart = []
    for est, texto in enumerate(ESTAGIOS):
        cart.append(f'<article class="cartao"><span class="cartao__letra">{CATEGORIAS[est]}</span>'
                    f'{svg(est, 3)}<p class="cartao__texto">{texto}</p></article>')
    sob = ''.join(f'<article class="cartao"><span class="cartao__letra">{CATEGORIAS[est]}</span>{svg(est, 3, sobrio=True)}'
                  f'</article>' for est in range(5))
    pols = ''.join(f'<article class="cartao"><span class="cartao__letra">{CATEGORIAS[e]} · {nome}</span>{svg(e, 3, pol=pol)}</article>'
                   for pol, nome in POLARIDADES for e in (2, 4))
    indep = ''.join(f'<article class="cartao"><span class="cartao__letra">{CATEGORIAS[e]} · nível {n}</span>{svg(e, n)}</article>'
                    for e, n in [(0, 5), (2, 0), (4, 0), (4, 5)])
    tetos = ['250', '480', '900', '1.600', '3.200']
    cel = ''.join(f'<section class="cartao"><h3>Energia</h3><div class="o-painel">{svg(e, n)}{dados(e, n, tetos[e])}</div></section>'
                  for e, n in [(0, 1), (2, 3), (4, 5)])
    cel_sob = ''.join(f'<section class="cartao"><h3>Energia</h3><div class="o-painel">{svg(e, n, sobrio=True)}{dados(e, n, tetos[e])}</div></section>'
                      for e, n in [(4, 5)])
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rascunho: galáxia da energia por categoria (F16.1)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>{CSS}</style>
</head>
<body class="com-giro">
<main>
<h1>Galáxia da energia</h1>
<p class="nota">Rascunho para o dono aprovar (F16.1). As órbitas acesas continuam mostrando o <strong>nível</strong> (0 a 5).
A <strong>categoria</strong> (D, C, B, A, S) desenha por trás delas uma galáxia cada vez mais completa, e a
<strong>polaridade</strong> muda as cores e o sentido do giro. Todos os exemplos abaixo usam nível 3, no tamanho real da ficha (150 px).
Gerado por <code>design/energia/gera_galaxia.py</code>.</p>

<div class="controles">
  <label><input type="checkbox" id="giro" checked> Giro lento (some sozinho com "reduzir movimento" no sistema)</label>
  <label><input type="checkbox" id="ampliar"> Ampliar desenhos (só para olhar de perto)</label>
</div>

<h2>Da categoria D à S</h2>
<div class="grade">{''.join(cart)}</div>

<h2>Polaridade</h2>
<p class="nota">Sem polaridade: núcleo do Sol e pontas da Lua. Positiva: galáxia toda do Sol, girando no sentido horário.
Negativa: galáxia toda da Lua, girando no sentido anti-horário. O texto do campo Polaridade é lido assim: começa com
"posit" ou "+" é positiva; começa com "negat", "-" ou "−" é negativa; o resto fica sem polaridade.</p>
<div class="grade">{pols}</div>

<h2>Nível e categoria são independentes</h2>
<p class="nota">O nível acende órbitas e planetas; a categoria desenha a galáxia. Um personagem pode ter nível alto e categoria baixa, e o contrário.</p>
<div class="grade">{indep}</div>

<h2>Modo sóbrio</h2>
<p class="nota">Com o modo sóbrio ligado, a galáxia some inteira e fica o desenho de hoje. A categoria continua escrita no texto ao lado.</p>
<div class="grade sobrio">{sob}</div>

<h2>Como fica no celular (390 px)</h2>
<p class="nota">Painel Energia como na ficha, em 390 px de largura, sem rolagem horizontal.</p>
<div class="lado">
  <div class="celular">{cel}</div>
  <div class="celular sobrio"><p class="nota">Mesmo painel em modo sóbrio (categoria S, nível 5):</p>{cel_sob}</div>
</div>
</main>
<script>
  const corpo = document.body;
  document.getElementById('giro').addEventListener('change', (e) => corpo.classList.toggle('com-giro', e.target.checked));
  document.getElementById('ampliar').addEventListener('change', (e) =>
    corpo.classList.toggle('ampliado', e.target.checked));
</script>
</body>
</html>
'''


def ts():
    """Formas fixas para src/features/fichas/galaxiaArte.ts (arte gerada: não editar à mão)."""
    def caminhos(est):
        import re
        return [(c, d) for c, d in re.findall(r'<path class="([^"]+)" d="([^"]+)"/>', CAMADAS[est])]
    linhas = ['// Gerado por design/energia/gera_galaxia.py (modo ts). Não editar à mão.',
              '// Formas da galáxia da energia (F16.1), com semente fixa: o desenho é sempre igual.',
              '',
              'export type CaminhoGalaxia = { classe: string; d: string };',
              "export type EstrelaGalaxia = { x: number; y: number; r: number; tom: 'a' | 'b' | 'c' };",
              '',
              f'export const BRILHO_RAIO = {BRILHO_RAIO} as const;',
              f'export const CORACAO_RAIO = {CORACAO_RAIO} as const;',
              '',
              'export const BRACOS: Record<2 | 3 | 4, CaminhoGalaxia[]> = {']
    for est in (2, 3, 4):
        linhas.append(f'  {est}: [')
        for c, d in caminhos(est):
            classe = c.replace('g-', 'galaxia__')
            linhas.append(f"    {{ classe: '{classe}', d: '{d}' }},")
        linhas.append('  ],')
    linhas.append('};')
    linhas.append('')
    linhas.append('export const ESTRELAS: Record<3 | 4, EstrelaGalaxia[]> = {')
    for est in (3, 4):
        linhas.append(f'  {est}: [')
        for x, y, r, tom in POEIRA[est]:
            linhas.append(f"    {{ x: {f(x)}, y: {f(y)}, r: {f(r)}, tom: '{tom}' }},")
        linhas.append('  ],')
    linhas.append('};')
    linhas.append('')
    import re
    linhas.append('export const FAISCAS: string[] = [')
    for d in re.findall(r'd="([^"]+)"', faiscas()):
        linhas.append(f"  '{d}',")
    linhas.append('];')
    return '\n'.join(linhas) + '\n'


if __name__ == '__main__':
    modo = sys.argv[1] if len(sys.argv) > 1 else 'pagina'
    destino = sys.argv[2] if len(sys.argv) > 2 else 'design/energia/galaxia-rascunho.html'
    with open(destino, 'w', encoding='utf-8', newline='\n') as arq:
        arq.write(ts() if modo == 'ts' else pagina())
    print('ok', destino)
