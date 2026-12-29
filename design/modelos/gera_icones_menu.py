#!/usr/bin/env python3
# Desenha os ícones novos do menu e da ficha e monta o modelo para o dono escolher.
# Uso: python design/modelos/gera_icones_menu.py design/modelos/icones-menu.html
# Os desenhos escolhidos moram em design/pixel/gera_icones_v2.py; aqui ficam as opções que
# não foram escolhidas e os desenhos antigos, para o modelo continuar mostrando a comparação.
# As cores são as famílias Sol e Lua do app (src/ui/tokens.css). Nada aqui muda o app.
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "pixel"))

from gera_icones_v2 import (PEITORAL, anel, barra, bau_aberto, circ, espada_cruzada,  # noqa: E402
                            grupos_da_forma, icones, livro, maos_dadas, mapa, menos, pagina_pena,
                            peitoral_com_espada, personagens, pilha, poli, rect, uniao)

N = 24

# O que o app mostrava antes da troca.
ANTES = {
    "Itens": uniao(menos(rect(4, 11, 20, 22), rect(11, 15, 13, 17)),
                   menos(anel(12, 9, 4.5, 2), rect(0, 11, 24, 24))),
    "Conhecimentos": uniao(poli([(3, 5), (11, 7), (11, 21), (3, 19)]),
                           poli([(13, 7), (21, 5), (21, 19), (13, 21)])),
    "Anotações": menos(uniao(barra(7, 17, 19.5, 4.5, 6.4), poli([(3.6, 14.4), (9.6, 20.4), (2, 22)])),
                       barra(13.6, 5.4, 18.6, 10.4, 1.0)),
}


def maos_a():
    """De lado: quatro dedos grossos, um a um, fechados em cima da outra mão."""
    mao_d = uniao(rect(16, 8, 24, 18), poli([(8, 4), (15, 4), (20, 8), (20, 18), (16, 21), (8, 21)]))
    mao_e = uniao(rect(0, 8, 5, 18), poli([(2, 8), (6, 4), (9, 4), (9, 21), (5, 21), (2, 18)]))
    dedos = [uniao(rect(5, 5 + 4 * i, f, 10 + 4 * i), rect(5, 6 + 4 * i, f + 1, 9 + 4 * i))
             for i, f in enumerate((14, 16, 15, 13))]
    polegar = uniao(barra(18, 7.5, 11, 3.6, 4.8), circ(10.5, 3.5, 2.4))
    return pilha((mao_d, "escuro"), (mao_e, "base"), *[(d, "base") for d in reversed(dedos)],
                 (polegar, "escuro"))


def armadura_a():
    """Só o peitoral, com a espada na frente."""
    return pilha((mapa(PEITORAL, 2, 2), "base"), *espada_cruzada((23, 1), (6.5, 17.5)))


NOVOS = {"livro": livro, "pagina-pena": pagina_pena, "maos-a": maos_a, "maos-b": maos_dadas,
         "bau": bau_aberto, "armadura-a": armadura_a, "armadura-b": peitoral_com_espada,
         "personagens": personagens}


# ---------- a página ----------

def pixels(forma):
    return {p: c for c, grupo in grupos_da_forma(forma, N).items() for p in grupo}


def hoje(nome):
    return pixels(ANTES[nome] if nome in ANTES else icones()[nome][0])


def svg(grade, familia, tam):
    d = {c: "".join(f"M{x} {y}h1v1h-1z" for (x, y), k in sorted(grade.items()) if k == c) for c in "obsh"}
    return (f'<svg class="{familia}" width="{tam}" height="{tam}" viewBox="0 0 24 24" '
            f'shape-rendering="crispEdges" aria-hidden="true">'
            + "".join(f'<path class="{c}" d="{v}"/>' for c, v in d.items() if v) + "</svg>")


def cartao(titulo, texto, grade):
    fundos = "".join(
        f'<div class="fundo {fundo}">' + "".join(
            f'<div class="trio">{svg(grade, fam, 24)}{svg(grade, fam, 48)}{svg(grade, fam, 96)}</div>'
            for fam in ("lua", "sol")) + "</div>" for fundo in ("noite", "claro"))
    return f'<article class="cartao"><h3>{titulo}</h3><p>{texto}</p>{fundos}</article>'


def menu(titulo, itens, ativo):
    linhas = "".join(
        f'<li class="{"ativo" if nome == ativo else ""}">{svg(g, "sol" if nome == ativo else "lua", 24)}'
        f"<span>{nome}</span></li>" for nome, g in itens)
    return f'<div class="menu"><h3>{titulo}</h3><ul>{linhas}</ul></div>'


def pagina():
    n = {k: pixels(f()) for k, f in NOVOS.items()}
    h = {k: hoje(k) for k in ("Ficha", "Itens", "Conhecimentos", "Chat", "Mais", "Armazém", "Lore", "Guia",
                              "Biblioteca", "Habilidades", "Anotações", "Versões")}

    def jogador(novo, maos="maos-a", pessoas=False):
        return [("Ficha", h["Ficha"]), ("Itens", n["bau"] if novo else h["Itens"]),
                ("Conhecimentos", n["livro"] if novo else h["Conhecimentos"]), ("Chat", h["Chat"]),
                ("Relações", n[maos] if novo else h["Conhecimentos"]),
                ("Anotações", n["pagina-pena"] if novo else h["Conhecimentos"]),
                ("Personagens", n["personagens"] if pessoas else h["Ficha"]), ("Sistema", h["Mais"])]

    def abas(armadura=None):
        return [("Resumo", h["Ficha"]), ("Habilidades", h["Habilidades"]),
                ("Itens", n[armadura] if armadura else h["Itens"]),
                ("Anotações", n["pagina-pena"] if armadura else h["Anotações"]), ("Versões", h["Versões"])]

    menus = (menu("Hoje", jogador(False), "Itens") + menu("Novo, mãos A", jogador(True), "Itens")
             + menu("Novo, mãos B", jogador(True, "maos-b"), "Relações")
             + menu("Novo, com Personagens", jogador(True, "maos-a", True), "Anotações"))
    fichas = (menu("Hoje", abas(), "Itens") + menu("Novo, armadura A", abas("armadura-a"), "Itens")
              + menu("Novo, armadura B", abas("armadura-b"), "Resumo"))
    cartoes = "".join([
        cartao("Conhecimentos: hoje", "Duas páginas soltas.", h["Conhecimentos"]),
        cartao("Conhecimentos: novo", "Livro aberto, com linhas e capa.", n["livro"]),
        cartao("Anotações: hoje, na ficha", "Um lápis. No menu, é o de Conhecimentos.", h["Anotações"]),
        cartao("Anotações: novo", "Página com uma pena escrevendo.", n["pagina-pena"]),
        cartao("Relações A", "De lado, com os quatro dedos por cima.", n["maos-a"]),
        cartao("Relações B", "De frente, com os dedos embaixo.", n["maos-b"]),
        cartao("Itens: hoje", "O mesmo no menu e na ficha.", h["Itens"]),
        cartao("Itens do menu: novo", "Baú aberto, com o tesouro à vista.", n["bau"]),
        cartao("Itens da ficha A", "Só o peitoral, com a espada na frente.", n["armadura-a"]),
        cartao("Itens da ficha B", "Só o peitoral, com a espada no canto.", n["armadura-b"]),
        cartao("Armazém (fica como está)", "Baú fechado, só no menu do mestre.", h["Armazém"]),
        cartao("Personagens: novo", "Duas pessoas, no lugar da folha repetida.", n["personagens"]),
    ])
    lado = "".join(f"<figure>{svg(g, 'lua', 24)}{svg(g, 'lua', 96)}{svg(g, 'sol', 96)}<figcaption>{t}</figcaption></figure>"
                   for t, g in (("Itens (jogador)", n["bau"]), ("Armazém (mestre)", h["Armazém"])))
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Modelo dos ícones do menu e da ficha · UniPolaris</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="modelos.css" />
<style>
  /* Gerado por gera_icones_menu.py. Não editar à mão. */
  .folha {{ max-width: 1240px; margin: 0 auto; padding: 24px 16px 48px; }}
  h1, h2 {{ font-family: var(--fonte-titulo); color: var(--sol-300); }}
  h1 {{ font-size: 1.5rem; }}
  h2 {{ font-size: 1.25rem; margin: 36px 0 12px; }}
  h3 {{ font-size: 1rem; color: var(--sol-300); }}
  .folha p {{ color: var(--texto-suave); max-width: 70ch; }}
  .menus, .grade, .lado {{ display: grid; gap: 16px; align-items: start; }}
  .menus {{ grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); }}
  .grade {{ grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }}
  .lado {{ grid-template-columns: repeat(auto-fit, minmax(260px, 340px)); }}
  .menu, .cartao, .lado figure {{ margin: 0; padding: 14px; background: var(--noite-900);
    border: 1px solid var(--lua-800); border-radius: 10px; }}
  .menu li {{ display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px;
    border: 1px solid transparent; border-radius: 999px; color: var(--texto-suave); font-weight: 600; }}
  .menu li.ativo {{ border-color: var(--fio-ouro); background: var(--botao-fundo); color: var(--sol-300); }}
  .menu ul {{ margin-top: 8px; }}
  .fundo {{ margin-top: 10px; padding: 10px; border-radius: 8px; }}
  .noite {{ background: var(--noite-950); }}
  .claro {{ background: #F4F0FF; }}
  .trio {{ display: flex; align-items: flex-end; gap: 14px; padding: 4px 0; }}
  .lado figcaption {{ margin-top: 8px; }}
  svg {{ flex: none; }}
  .sol {{ --o: #4E2606; --b: #F5A623; --s: #B8560F; --h: #FFE7A8; }}
  .lua {{ --o: #1C1248; --b: #8B6CFF; --s: #5A3FC2; --h: #E6DDFF; }}
  svg .o {{ fill: var(--o); }} svg .b {{ fill: var(--b); }}
  svg .s {{ fill: var(--s); }} svg .h {{ fill: var(--h); }}
</style>
</head>
<body>
<main class="folha">
  <h1>Ícones do menu e da ficha</h1>
  <p>Violeta é o item parado; dourado, o item aberto. Nos menus, os ícones estão no tamanho real, 24 px.</p>
  <h2>Menu do jogador</h2>
  <div class="menus">{menus}</div>
  <h2>Abas da ficha</h2>
  <div class="menus">{fichas}</div>
  <h2>Os dois baús, lado a lado</h2>
  <div class="lado">{lado}</div>
  <h2>Cada ícone em 24, 48 e 96 px</h2>
  <div class="grade">{cartoes}</div>
</main>
</body>
</html>
"""


if __name__ == "__main__":
    with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as arquivo:
        arquivo.write(pagina())
    print(f"gerado em {sys.argv[1]}")
