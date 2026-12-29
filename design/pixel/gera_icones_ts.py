#!/usr/bin/env python3
# Gera src/ui/pixelArte.ts a partir do rascunho aprovado (design/pixel/gera_icones_v2.py).
# Uso: python3 design/pixel/gera_icones_ts.py src/ui/pixelArte.ts
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from gera_icones_v2 import caminhos, caminhos_estrela_polar, forma_lua, forma_sol, icones  # noqa: E402

IDS = {
    "Ficha": "ficha",
    "Itens": "itens",
    "Conhecimentos": "conhecimentos",
    "Chat": "chat",
    "Mais": "mais",
    "Lore": "lore",
    "Guia": "guia",
    "Armazém": "armazem",
    "Vida": "vida",
    "Estamina": "estamina",
    "PM": "pm",
    "Cadeado aberto": "cadeado-aberto",
    "Cadeado fechado": "cadeado-fechado",
    "Alça de arrasto": "alca-arrasto",
    "Mais (+)": "mais-sinal",
    "Menos (−)": "menos-sinal",
    "Habilidades": "habilidades",
    "Anotações": "anotacoes",
    "Versões": "versoes",
    "Caveira": "caveira",
    "Familiares": "familiares",
    "Cálculos": "calculos",
    "Maestria": "maestria",
    "Bônus manual": "bonus-manual",
    "Biblioteca": "biblioteca",
    "Relações": "relacoes",
    "Equipamento": "equipamento",
    "Personagens": "personagens",
    "Facções": "faccoes",
}


def bloco(grade, c):
    return (f"{{ grade: {grade}, camadas: {{ o: '{c['o']}', b: '{c['b']}', "
            f"s: '{c['s']}', h: '{c['h']}' }} }}")


def main():
    destino = sys.argv[1]
    linhas = [
        "// Gerado por design/pixel/gera_icones_ts.py. Não editar à mão.",
        "// Fonte: design/pixel/gera_icones_v2.py (rascunho v2 aprovado, com o cadeado aberto ajustado).",
        "",
        "export type CamadasPixel = { readonly o: string; readonly b: string; readonly s: string; readonly h: string };",
        "",
        "export const PIXEL_ARTE = {",
    ]
    for nome, (fn, _familia) in icones().items():
        linhas.append(f"  '{IDS[nome]}': {bloco(24, caminhos(fn, 24))},")
    linhas.append(f"  sol: {bloco(48, caminhos(forma_sol(48), 48))},")
    linhas.append(f"  lua: {bloco(48, caminhos(forma_lua(48), 48))},")
    linhas.append(f"  'estrela-polar': {bloco(16, caminhos_estrela_polar())},")
    linhas += ["} as const;", "", "export type NomePixelArte = keyof typeof PIXEL_ARTE;", ""]
    with open(destino, "w", encoding="utf-8") as arquivo:
        arquivo.write("\n".join(linhas))
    print(f"gerado em {destino}")


if __name__ == "__main__":
    main()
