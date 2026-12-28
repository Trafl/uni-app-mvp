#!/usr/bin/env python3
# Gera src/ui/frascoArte.ts, o vidro do frasco de Vida, Estamina e PM (F16.6), a
# partir do desenho aprovado nos modelos (frasco, em design/modelos/gera_arte.py).
# As cores não vão no arquivo: cada camada é pintada pelo CSS.
# Uso: python design/pixel/gera_frasco_ts.py src/ui/frascoArte.ts
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "modelos"))

from gera_arte import FAMILIAS, frasco  # noqa: E402


def caminho(tela, cor):
    """Um retângulo de 1 px de altura por trecho seguido da mesma cor."""
    partes = []
    for y, linha in enumerate(tela.px):
        x = 0
        while x < tela.largura:
            inicio = x
            while x < tela.largura and linha[x] == cor:
                x += 1
            if x > inicio:
                partes.append(f"M{inicio} {y}h{x - inicio}v1h-{x - inicio}z")
            x += 1
    return "".join(partes)


def main():
    paleta = FAMILIAS["vida"]
    tela = frasco("vida")
    nomes = {paleta["o"]: "contorno", paleta["b"]: "base", paleta["s"]: "sombra", paleta["h"]: "luz",
             "#FFFFFF8C": "reflexo", "#FFFFFF59": "brilho"}
    usadas = {cor for linha in tela.px for cor in linha if cor}
    if usadas - set(nomes):
        sys.exit(f"Cor sem camada: {sorted(usadas - set(nomes))}")
    linhas = [
        "// Gerado por design/pixel/gera_frasco_ts.py. Não editar à mão.",
        "// Fonte: frasco() em design/modelos/gera_arte.py (modelo aprovado).",
        "",
        "export const FRASCO_ARTE = {",
        f"  grade: {tela.largura},",
        "  camadas: {",
    ]
    linhas += [f"    {nome}: '{caminho(tela, cor)}'," for cor, nome in nomes.items() if cor in usadas]
    linhas += ["  },", "} as const;", ""]
    with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as arquivo:
        arquivo.write("\n".join(linhas))


if __name__ == "__main__":
    main()
