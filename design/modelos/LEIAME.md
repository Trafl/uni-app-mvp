# Modelos de tela

Modelos parados das telas novas, para o dono aprovar antes da implementação (direção visual em `plano/proximas-atualizacoes.md`, item 3, e `design/pesquisa-ui-ux.md`, seção 8). Cada modelo aprovado vira a referência da tarefa correspondente em `plano/tarefas.md`.

## Como ver

Abra `index.html` no navegador: mostra a Ficha no celular (390 px) e no computador, lado a lado. Cada página também abre sozinha. Para ver o modo sóbrio, ponha `#sobrio` no fim do endereço (por exemplo `ficha.html#sobrio`).

As páginas usam as cores de `src/ui/tokens.css` e as fontes do app (Cinzel e Inter, carregadas da internet; sem rede, caem na fonte do sistema).

## O que há aqui

| Arquivo | O que é | Tarefa | Situação |
|---|---|---|---|
| `pecas.html` | Folha de peças: cores, estrela polar, moldura, botões, campos, abas, estandarte, frascos, corações, marca de morto e céu | F16.4, F16.6, F16.7, F17.1, F17.3 | aguardando o dono |
| `ficha.html` | Ficha do personagem (aba Resumo), no celular e no computador | F16.4 | aguardando o dono |
| `modelos.css` | Estilo compartilhado dos modelos | | |
| `gera_arte.py` | Script que desenha a arte em pixel de `arte/` | | |

Próximos modelos, na ordem combinada: Céu, Energia em movimento, Itens, e depois Familiares, Arquivados, Chat e Notificações.

## O que é proposta nova

- **Token de cor `--pm`** (#74A8FF): o azul que o PM já usa hoje, fixo no CSS do cabeçalho, vira token.
- **Frasco com líquido** no lugar do anel de Vida, Estamina e PM, com a marca do nível anterior.
- **Estandarte da facção** pendurado no cabeçalho da ficha, no lugar do selo ao lado do nome.
- **Estrela polar** de quatro pontas nos títulos e no botão principal; a estrela de reset fica com cinco pontas.
- **Abas em pílula** e o **ícone da aba Familiares**: duas estrelas ligadas por uma órbita, uma maior e a companheira dela.
- **Moldura** em 9 fatias com filigrana e joia nos cantos, igual em todas as eras por enquanto.

## Decisões do dono sobre o modelo (23/12/2026)

- **Sem o castelo com o Sol e a Lua** no alto da Ficha: o dono não gostou. Fica só o céu, e a cena da Ficha está por definir (F16.7).
- **O símbolo de Familiares não é uma patinha de pet.** Familiar não é só bicho.
- **A Ficha do PC não mostra "Equilibrado":** o jogador não precisa ver o próprio nível de ameaça (F17.2). O "Poder total" continua.

## O que é marcação

- O **retrato** é um boneco genérico.
- Os **números** da ficha são de exemplo.

## Refazer a arte

```
python design/modelos/gera_arte.py design/modelos/arte
```

Os PNG saem no tamanho da arte (1 pixel do desenho = 1 pixel do arquivo). As páginas ampliam em múltiplos inteiros com `image-rendering: pixelated`: 2x no celular, 2x ou 3x no computador.
