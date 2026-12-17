---
name: tarefas-mvp
description: Use when implementing an MVP task from plano/tarefas.md, validating its acceptance criteria, or preparing its pull request.
---

# Execução das tarefas do MVP

Trabalhe em português do Brasil e use esta skill para executar uma tarefa por vez do plano do MVP.

## Antes de implementar

1. Leia a tarefa, o critério "Pronto quando", a versão mais recente da spec, o plano técnico e as instruções do repositório.
2. Se spec, plano e tarefa entrarem em conflito, pare e peça orientação.
3. Confira a branch e o estado do worktree. Preserve alterações não relacionadas e não inclua arquivos não rastreados sem confirmar que pertencem à tarefa.
4. Trabalhe em `feature/<nome-curto>` baseada na `develop` atualizada. Não descarte nem esconda alterações existentes para trocar de branch.
5. Não implemente tarefas marcadas como dependentes do dono. Registre o bloqueio e o que falta.
6. Implemente somente o escopo necessário para cumprir a tarefa. Não altere a spec, decisões ou dependências sem aprovação.

## Implementação e validação

1. Verifique o critério de aceite diretamente; não substitua por uma verificação indireta.
2. Acrescente testes focados para o comportamento novo ou corrigido, seguindo os padrões existentes.
3. Rode `npm run build`, `npm test` e `npm run test:e2e`. Se a tarefa alterar o banco, use somente o Supabase local e siga os comandos de teste documentados no repositório.
4. Nunca rode `supabase db push`, `supabase link` ou qualquer operação que altere banco remoto.
5. Não marque a tarefa como concluída enquanto o critério ou os checks estiverem falhando. Explique bloqueios explicitamente.
6. Se a validação exigir uma ação manual do usuário, peça que ele teste. Considere validada quando ele confirmar claramente ou enviar evidência inequívoca do critério atendido.

## Depois da confirmação

Quando a tarefa estiver implementada, os checks passarem e a validação do usuário estiver confirmada:

1. Marque a tarefa como `[x]` e registre `*Situação:*` em `plano/tarefas.md`, descrevendo a validação real.
2. Revise `git diff` e selecione somente arquivos da tarefa. Não inclua `.env`, credenciais ou alterações locais não relacionadas.
3. Faça um commit em português, com o trailer `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.
4. Envie a branch `feature/...` ao remoto.
5. Crie uma PR para `develop` com `gh pr create`, sem pedir uma autorização adicional para essa abertura. Se já houver uma PR para a branch, atualize-a em vez de criar outra.
6. Na PR, inclua as tarefas concluídas, resumo, checks executados e o manual correspondente. Use o título curto no formato definido nas instruções do repositório.
7. Informe ao usuário o link da PR e o resultado dos checks. Nunca faça merge; o merge é do dono do repositório.

Não abra PR se a tarefa ainda não estiver validada, os checks falharem, ou alterações não relacionadas não puderem ser separadas com segurança. Nesse caso, explique o que falta e deixe a tarefa pendente.
