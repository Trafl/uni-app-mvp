# Instruções para agentes (Copilot e similares)

Este repositório é o app da campanha de RPG: uma SPA em React e TypeScript, com Supabase (Postgres, Auth, Storage, Realtime) e publicação na Vercel como PWA. O app é usado por um mestre e por jogadores de uma mesa.

Trabalhe sempre em português do Brasil, nos textos, nos commits, nas PRs e nos comentários.

## Onde estão as regras

- **Spec:** a versão mais recente de `spec/spec-rpg-mvp-v*.md`. Hoje é a v1.39. A spec define as regras de produto e não deve ser alterada por agente.
- **Plano técnico:** `plano/plano-tecnico.md`. Define arquitetura, stack e ordem de construção.
- **Reforma da ficha (F2R):** `plano/plano-reforma-ficha.md`. Schema alvo, módulo de cálculo, ordem de execução e armadilhas. Vale para as tarefas F2R.1 a F2R.12.
- **Tarefas:** `plano/tarefas.md`. Cada tarefa tem um critério de "Pronto quando". Uma tarefa só é concluída quando esse critério passa.
- **Schema do banco:** as migrações ativas ficam em `supabase/migrations/`, com nome de data. `supabase/referencia/` é só referência e não é executado.
- **Testes de permissão:** `supabase/tests/`.

Se a spec, o plano e as tarefas se contradisserem, pare e pergunte antes de implementar.

Para executar tarefas do MVP, siga também a skill `.github/skills/tarefas-mvp/SKILL.md`, que detalha validação e abertura automática da PR após confirmação.

## Fluxo de trabalho

1. Crie uma branch `feature/<nome-curto>` a partir da `develop` atualizada.
2. Faça só o que a tarefa pede. Não mude a spec, o plano nem as decisões.
3. Antes de abrir a PR, rode os checks locais (abaixo) e confirme que todos passam.
4. Abra a PR para a `develop` (nunca para a `main`). Na descrição, liste as tarefas do `tarefas.md` que ela conclui.
5. Marque a tarefa como `[x]` e acrescente uma linha `*Situação:*` no `tarefas.md`, na própria PR.
6. Não faça merge. O merge é feito pelo dono do repositório.

## Checks antes de abrir a PR

- `npm run build` (inclui a checagem de tipos)
- `npm test` (Vitest)
- `npm run test:e2e` (Playwright)
- Quando a tarefa mexe no banco: `npx supabase db reset` e a suíte de permissões rodada como `postgres`, a partir de `supabase/tests/`.

Não rode `supabase/tests/pg_stubs_supabase.sql` no Supabase local. Ele cria schemas que já existem ali. Os stubs servem só para um Postgres puro, de teste.

## Regras que valem para todas as tarefas

- **Permissões:** toda funcionalidade com permissão tem teste automatizado para os quatro casos: mestre, jogador, NPC liberado e NPC não liberado.
- **Listas:** toda lista (NPCs, fichas, itens, lore, guias e biblioteca de imagens) tem barra de pesquisa e paginação de 20 itens por página.
- **Manual:** cada PR que muda uma funcionalidade deve indicar o manual correspondente. Os manuais do README ficam para as tarefas F11.1 e F12.5.
- **Segurança:**
  - Nunca coloque no código, no git ou no chat a `secret key` do Supabase, o secret do Google, nem qualquer chave privada.
  - No navegador vai só a publishable key (`VITE_SUPABASE_PUBLISHABLE_KEY`). Os arquivos `.env`, `.env.local` e `supabase/.env` ficam fora do git.
  - O RLS filtra linhas, não colunas. Dado oculto ao jogador deve ficar em linha ou tabela separada.
- **Banco remoto:** não rode `supabase db push`, `supabase link` nem nenhum comando que altere o projeto remoto. Trabalhe só no banco local.
- **Dependências:** antes de adicionar uma biblioteca, peça aprovação. Ao adicionar, use versão exata, com pelo menos duas semanas de idade.

## Tarefas que dependem do dono (marcadas com ⚠)

Não tente fazer estas tarefas. Crie uma nota na PR dizendo o que falta do lado do dono: criar contas e projetos (Supabase, Vercel, Google Cloud), colar credenciais em painéis e definir decisões de produto.

## Tom das PRs e dos commits

- Títulos curtos, no formato `F1.3: tela de login com Google e leitura do papel`.
- Commits em português, com o corpo explicando o porquê quando não for óbvio.
- Termine as mensagens de commit e as descrições de PR com os trailers e a linha de geração que o harness indicar.
