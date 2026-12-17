---
name: tarefas-interface
description: Use when implementing, reviewing or preparing a PR for an interface task UI.x of the F13 phase (spec de interface v1.0), including pixel icons, tokens, Solar and Lunar factions and the ficha panels.
---

# Execução das tarefas de interface (F13)

Trabalhe em português do Brasil. Esta skill vale só para tarefas **UI.x** de `plano/tarefas.md`. Para as demais fases, use a skill `tarefas-mvp`.

## Antes de tudo

1. Leia, nesta ordem:
   - `spec/spec-interface-v1.0.md`, especialmente as seções 3 (identidade), 4 (navegação), 5 (Ficha) e 11 (fases).
   - `plano/contexto-interface.md`, inteiro. Ele tem as decisões do dono, a regra dos ícones pixel, o mapa de código, os desvios conhecidos e o checklist.
   - A tarefa UI.x em `plano/tarefas.md`, com o critério "Pronto quando" e a *Situação*.
2. Se spec, contexto e tarefa conflitarem, pare e pergunte. Não invente decisão. Decisões do dono estão na seção 1 do contexto.
3. Confira o estado do worktree. Não inclua arquivo sem relação com a tarefa.
4. Crie a branch `feature/f13-<n>-<nome-curto>` a partir da `develop` atualizada. Uma tarefa por branch e uma PR por tarefa.

## Regras que não podem ser quebradas

- **Ícones e emblemas pixel** vêm só de `src/ui/pixelArte.ts`, pelo componente `IconePixel`. Nada de emoji como ícone e nada de `src/ui/icones-nav.svg` em tela nova ou migrada.
- **Arte gerada não se edita à mão.** Para mudar o desenho, edite `design/pixel/gera_icones_v2.py` e regere com `python3 design/pixel/gera_icones_ts.py src/ui/pixelArte.ts` e `python3 design/pixel/gera_icones_v2.py design/pixel/icones-pixel-rascunho-v2.html`. Commite os dois juntos.
- **Cores vêm de tokens.** Use `var(--token)`. Não escreva hex em componente novo. Tokens são definidos em `src/ui/tokens.ts` e espelhados em `src/ui/tokens.css`. Texto normal precisa de 4,5:1. Componentes e ícones, 3:1. `--lua-500` não vai em texto normal.
- **Solares e Lunares.** Facção é selo no cabeçalho da ficha. Solar usa o tom do Sol; Lunar usa o tom da Lua. O dado é `ficha_sistema.faccao`, com lista fechada `solar` ou `lunar`. Sem facção, sem selo. Não é texto livre.
- **Regras de produto não mudam.** Permissão, visibilidade, RLS e cálculo (`src/features/fichas/regras/` e `calculo.ts`) ficam como estão. Se a tarefa parecer exigir mudança nelas, pare e pergunte.
- **Visibilidade.** Painel sem acesso não renderiza, nem como placeholder. Não revele que um dado existe.
- **Estilo.** CSS fica ao lado do componente. Não adicione estilo global novo em `app.css`.
- **Movimento.** Respeite `prefers-reduced-motion`. A variável `--transicao` já cuida disso.
- **Migrações.** Use só o Supabase local. Nunca rode `supabase db push` nem `supabase link`.

## Implementação

1. Faça o escopo da tarefa e nada além dele. Se encontrar um desvio de outra tarefa, registre na PR e não corrija fora de escopo.
2. Adicione testes focados. Para permissão, cubra os quatro casos: mestre, jogador, NPC liberado e NPC não liberado.
3. Rode os checks, nesta ordem: `npm ci`, `npm run build`, `npm test`, `npm run test:e2e`. Se o ambiente não tiver acesso ao registro npm, diga isso explicitamente. Não diga que passou.
4. Teste mobile em 390 px: sem rolagem horizontal e alvos de toque de 44 px.

## Antes de abrir a PR

1. Percorra o checklist da seção 7 do `plano/contexto-interface.md`.
2. Em `plano/tarefas.md`, **não marque `[x]`**. Atualize só a *Situação*, descrevendo o que foi feito, o que foi rodado e o que falta validar. Quem marca `[x]` é o dono, depois da validação.
3. Revise `git diff` e separe só os arquivos da tarefa.
4. Commit em português, com os trailers exigidos pelas instruções do repositório.
5. Envie a branch e abra a PR para `develop` com `gh api repos/Trafl/uni-app-mvp/pulls` (a API de GraphQL pode estar bloqueada). No corpo, liste: tarefa, resumo, checks rodados, checks não rodados e o que o dono precisa validar.
6. Nunca faça merge.

## Quando não abrir PR

- Algum check falhou e não dá para corrigir dentro do escopo.
- A tarefa depende de ação do dono (⚠, como a migração da UI.6 antes da aprovação registrada).
- A mudança mexeria em regra de produto sem aprovação.

Nesses casos, explique o bloqueio ao usuário e deixe a tarefa pendente.
