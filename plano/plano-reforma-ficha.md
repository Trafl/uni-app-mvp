# Plano da reforma da ficha (fase F2R)

> **As contas mudaram na F17.9 (27/12/2026):** valem a spec v1.40 (5.11) e o código em `src/features/fichas/regras/`. As seções 4 e 8 abaixo já trazem as regras novas; o resto é o registro da reforma.

**Base:** spec v1.39 (`spec/spec-rpg-mvp-v1.39.md`), plano técnico e `plano/tarefas.md` (fase F2R).
**Para quem executa:** este arquivo é o roteiro das tarefas F2R.1 a F2R.12. Ele não repete regra de produto: quando algo for regra, vale a spec. Aqui ficam o schema alvo, o módulo de cálculo, a ordem de execução e as armadilhas.

---

## 1. O que muda e o que não muda

- **Muda:** a ficha. Oito atributos (sem ENE), dado escolhido, recursos e passivos calculados, bônus manuais, nível, resets e classe como campos próprios, maestrias e perícias estruturadas, caminhos de energia, categoria de item, cola de mesa.
- **Não muda:** login, papéis, abas do app e da ficha, imagens, biblioteca, liberação de NPC e de PC (lista de partes), lore, chat, backup (escopo), cor de ameaça (fórmula).
- **Visibilidade:** nenhuma parte de liberação nova. Os blocos novos seguem partes que já existem (spec 5.10 e seção 15).

## 2. Mapa de impacto: o que é refeito

| Tarefa concluída | Refeita em | O que muda |
|---|---|---|
| F2.1 | F2R.2 | Trigger e tipo com 8 atributos. Nova trigger de `ficha_sistema` |
| F2.3 | F2R.2, F2R.8 | Dado validado, `principal`, sacrifício. Editor de atributos novo |
| F2.4 | F2R.2 | Só os fixtures que usam ENE. A fórmula da cor não muda |
| F2.7 | F2R.4, F2R.9 | Maestrias e perícias saem de `textos_personagem`. Anotações ficam |
| F2.10 | F2R.7 | `salvar_versao` e `restaurar_versao` com os dados novos |
| F2.12 | F2R.12 | Suíte de permissão com as tabelas novas |
| F2.15, F2.16 | F2R.10 | Painel de liberação e leitura de NPC |
| F2.17, F2.18 | F2R.8, F2R.9, F2R.11 | Aba Ficha recomposta |

Tarefas pendentes alteradas (o texto delas já foi atualizado em `tarefas.md`): F2.19, F2.20, F4.1, F4.2, F4.9, F6.4, F10.1, F11.1, F12.1. Sem impacto: F0, F1, F3, F5, F6 (exceto F6.4), F7, F8, F9.

## 3. Schema alvo (v1.39)

Toda mudança é migração nova em `supabase/migrations/` (nunca editar uma aplicada). Nomes sugeridos, depois da última (`20261215090000`):

| Migração | Tarefa |
|---|---|
| `20261216090000_atributos_oito.sql` | F2R.2 |
| `20261216091000_ficha_sistema_bonus.sql` | F2R.3 |
| `20261216092000_maestrias_pericias_caminhos.sql` | F2R.4 e F2R.5 |
| `20261216093000_itens_categoria.sql` | F2R.6 |
| `20261216094000_versoes_ficha_nova.sql` | F2R.7 |

Depois de cada migração: `npx supabase db reset`, regenerar `src/tipos/database.ts` e rodar as suítes de `supabase/tests/`.

### 3.1 `atributos_personagem` (alterada)

- Remover as linhas ENE. O Postgres não remove valor de enum: converter a coluna para `text`, apagar o tipo `codigo_atributo`, recriá-lo com os 8 valores (`FOR, CON, DES, AGI, INT, VON, PER, CAR`) e converter a coluna de volta. A chave primária `(personagem_id, codigo)` continua.
- `dado text not null default ''` com `check (dado in ('', 'D4','D6','D8','D10','D12','D20','D100'))`. Antes do check, normalizar os valores existentes (`upper(trim(dado))`; o que não casar vira `''`).
- Renomear `destaque` para `principal`.
- Nova coluna `sacrificio_percentual numeric(5,2) not null default 0 check (sacrificio_percentual >= 0)`.
- Trigger `criar_atributos_base` continua usando `enum_range`, agora com 8.
- RLS: sem mudança (`atributos_ler`, `atributos_editar`).

### 3.2 `ficha_sistema` (nova, uma linha por personagem)

| Coluna | Tipo | Regra |
|---|---|---|
| `personagem_id` | uuid PK, FK `personagens` | `on delete cascade` |
| `classe_tipo` | text | `fisico` ou `magico`, padrão `fisico` |
| `nivel` | int | `>= 1`, padrão 1 |
| `resets` | smallint | 0 a 7, padrão 0 |
| `hp_base` | int | `>= 0`, padrão 0 |
| `estamina_base` | int | `>= 0`, padrão 0 |
| `hp_atual` | int | nulo = no máximo |
| `estamina_atual` | int | nulo = no máximo. Pode ser negativa |
| `pm_atual` | int | nulo = no máximo. `>= 0` |
| `bonus_sorte` | smallint | 0 a 6, padrão 0 |
| `pontos_fisicos_reservados` | int | `>= 0`, padrão 0 |
| `nivel_energetico` | smallint | 0 a 5, padrão 0 |
| `categoria_energia` | text | `D`, `C`, `B`, `A` ou `S`, padrão `D` |
| `teto_pm` | int | nulo = não informado |
| `excedente_pm` | int | nulo = não informado |
| `pontos_refinamento` | int | `>= 0`, padrão 0 |
| `polaridade` | text | padrão `''` |
| `faccao` | text | nulo = sem facção; `solar` ou `lunar`. Migração `20261217093000_faccao_ficha.sql` (ver `spec/spec-interface-v1.0.md`, seção 6.1) |
| `atualizado_em` | timestamptz | padrão `now()` |

- Trigger `criar_ficha_sistema` (after insert em `personagens`, `security definer`, como `criar_atributos_base`). Backfill para os personagens existentes na própria migração.
- RLS: `sistema_ler` com o mesmo predicado de `atributos_ler`; `sistema_editar` (update) com `pode_editar_ficha`. Sem policy de insert e delete (a linha nasce por trigger e morre por cascade).

### 3.3 `bonus_ficha` (nova)

`id uuid PK`, `personagem_id uuid FK cascade`, `campo text` (`hp`, `estamina`, `pm`, `carga`, `velocidade`, `reducao_fisica`, `reducao_magica`, `acoes_rapidas`, `acoes_turno`), `valor numeric(10,2) not null`, `nota text not null default ''`, `ordem int not null default 0`, `criado_em`.

- RLS: leitura com o predicado de `atributos_ler`; escrita (`for all`) com `pode_editar_ficha`.

### 3.4 `maestrias_personagem` (nova)

`id uuid PK`, `personagem_id uuid FK cascade`, `nome text not null`, `tipo text` (`aprendizado` ou `reset`), `raridade text` (`comum`, `rara`, `epica`, `lendaria`), `nivel smallint` (1 a 5, padrão 1), `atributo codigo_atributo not null`, `pontos int not null default 0 check (>= 0)`, `acoes_extras smallint not null default 0 check (between 0 and 5)`, `efeito_md text not null default ''`, `ordem int`, `visivel_ao_jogador boolean not null default false`.

- Trigger `limitar_maestrias_por_atributo` (before insert or update de `atributo`): no máximo 5 por `(personagem_id, atributo)`.
- Maestria de `reset`: `pontos` fica em 0 (check: `tipo = 'aprendizado' or pontos = 0`).
- RLS: leitura como `textos_ler` (`eh_mestre() or eh_dono(...) or (npc_liberado(...) and visivel_ao_jogador)`); escrita com `pode_editar_ficha`.
- Links: a origem `maestria` em `links` passa a apontar para `maestrias_personagem.id` (a F6.4 ainda não foi feita, então ela já nasce assim).

### 3.5 `pericias_personagem` (nova)

`id`, `personagem_id`, `nome text not null`, `nivel smallint` (nulo permitido, 1 a 5), `atributo codigo_atributo` (nulo permitido), `efeito_md text not null default ''`, `custo text not null default ''`, `ordem`, `visivel_ao_jogador boolean not null default false`. RLS igual a `maestrias_personagem`.

### 3.6 `caminhos_personagem` (nova)

`id`, `personagem_id`, `caminho text` (um de: `manipulacao`, `retencao`, `liberacao`, `ressonancia`, `conversao`, `vibracao`, `retorno`, `espaco`, `tempo`, `probabilidade`, `vitalidade`, `axioma`), `nivel_dominio smallint not null default 0 check (>= 0)`, `anotacoes text not null default ''`, `ordem`, `unique (personagem_id, caminho)`. RLS igual a `bonus_ficha` (segue atributos).

### 3.7 `itens` (alterada)

- `categoria text not null default 'item' check (categoria in ('item','equipamento'))`.
- `dado_arma text check (dado_arma is null or dado_arma in ('D4','D6','D8','D10','D12','D20','D100'))`.
- `bonus text not null default ''`.
- `check (categoria = 'equipamento' or (dado_arma is null and bonus = ''))`.
- RLS e funções (`reivindicar_item`, `transferir_item`, `retirar_item`) sem mudança.

### 3.8 `textos_personagem` e `fichas_versoes`

- `textos_personagem`: os tipos `maestrias` e `pericias` continuam existindo como **texto antigo**, só leitura na interface. O tipo `anotacoes` não muda. Não apagar dados.
- `fichas_versoes.conteudo` ganha chaves novas, sem apagar as antigas: `sistema` (objeto), `bonus` (lista), `lista_maestrias`, `lista_pericias`, `caminhos`. As chaves antigas `maestrias` e `pericias` (texto) continuam sendo gravadas e lidas.
- `salvar_versao` grava as chaves novas. `restaurar_versao`:
  - ignora no array `atributos` qualquer código que não esteja no enum atual (ENE em versão antiga). Hoje o cast `(x->>'codigo')::codigo_atributo` quebraria;
  - lê `principal` e, se não existir, `destaque`;
  - restaura `dado` só se for válido; senão `''`;
  - para cada chave nova: se existir no JSON, apaga e reinsere; se não existir (versão antiga), **não toca** nas linhas atuais.

## 4. Módulo de cálculo (F2R.1)

TypeScript puro, sem Supabase e sem React, em `src/features/fichas/regras/`. Vitest cobre tudo.

| Arquivo | Conteúdo |
|---|---|
| `tabelas.ts` | `DADOS`, `MULTIPLICADOR`, `BONUS_EFETIVO`, `ACOES_POR_TURNO`, `CUSTO_PROXIMO_NIVEL` (100, 200, 400, 800), `CUSTOS_ESTAMINA` (100, 140, 90, 50, 0), bases, ganhos, teto de PM e tetos de redução |
| `aritmetica.ts` | `meioParaCima(numerador, denominador, casas)` em inteiros; `centenas(pontos)` |
| `passivos.ts` | `calcularPassivos(entrada)` devolve carga, velocidade, reduções, ações rápidas, ações por turno, bônus efetivo e multiplicador por atributo, níveis de PER e CAR, poder total |
| `recursos.ts` | `calcularRecursos(entrada)` devolve HP, Estamina e PM máximos, com o detalhamento; `tetoPm`, `excedentePm` e `registrarReset` |
| `bonus.ts` | `aplicarBonus(campo, calculado, bonus[], teto?)` devolve `{ calculado, bonus, total }` |
| `maestrias.ts` | `proximoNivel(maestria)`, `contarPorAtributo`, `atributoTemMaestria` |

**Regras (spec 5.11):**

- Só centenas fechadas: `floor(pontos / 100) × taxa` (carga 75 kg, velocidade 4 m/s, reduções 0,5%). Outros degraus: ações rápidas (`floor(DES / 200)`, máximo 5 no calculado) e HP por CON (`500 × floor(CON / 100)`).
- Conta sempre em inteiros. Na redução mágica, a média de INT e VON vem antes das centenas.
- Carga em kg inteiro. Velocidade e percentuais com uma casa.
- Teto no total (calculado mais bônus): 60% na redução física da classe Física, 40% na mágica da classe Mágica; as outras não têm teto. O teto de 5 nas ações rápidas vale para o calculado; o bônus manual soma depois.
- Dado vazio: o que depende dele devolve `null` (a interface mostra traço).
- `pontosFormaFloor`: pontos de forma arredondam para baixo antes da conta (preparado para o backlog de formas; a entrada aceita pontos sobrescritos).
- **HP** = `hpBase + 200 × (nivel − 1) + 500 × floor(CON / 100) + 1000 × resets` (físico; mágico usa 75). Os ciclos anteriores ficam em `hpBase`, e "Registrar reset" faz essa soma. **Estamina** = `estaminaBase + 8 × CON + 500 × resets`, sem nível. A CON de equipamento só entra nas duas com o efeito marcado.
- **PM** físico = `max(INT + VON, 300)`; mágico = `pmBase + INT + VON + 4 × (nivel − 1)`. Os dois param no teto do nível energético e da categoria; o que passa é o excedente.

**Teste de referência (a ficha da Trafal):**

Entrada: nível 127, 1 reset (149 níveis do ciclo anterior), classe Físico, HP base 32.000, Estamina base 600. Atributos: FOR 435 D6, CON 530 D6, DES 620 D6, AGI 603 D6, PER 374 D6, INT 124 D4, CAR 57 D4, VON 181 D4. Maestrias: Corpo Relâmpago (AGI, ações extras 1) e as de DES, CON, INT e PER. Nenhuma de FOR e CAR.

| Saída | Valor |
|---|---|
| Poder total | 2.924 |
| Carga | 300 kg |
| Velocidade | 24,0 m/s |
| Redução física | 2,5% |
| Redução mágica | 0,5% |
| Ações rápidas | 3 |
| Ações por turno | 3 (2 do D6 e 1 da maestria) |
| PER e CAR | 374 e 57 pontos |
| HP máximo | 60.700 (32.000 + 25.200 + 2.500 + 1.000). A base já inclui os 149 níveis do ciclo anterior |
| Estamina máxima | 5.340 (600 + 4.240 + 500) |
| PM máximo | 305, antes do teto |
| Bônus efetivo | FOR +2 sem maestria, CON +2, DES +2, AGI +2, PER +2, INT +1, CAR +1 sem maestria, VON +1 sem maestria |
| Multiplicador | D6 ×200, D4 ×130 |
| Com bônus de +350 em Estamina | total 5.690 |

Casos extras de teste: o Luca, da classe Mágica (item 19 de `proximas-atualizacoes.md`), centenas fechadas, piso de 300 de PM, teto e excedente de PM, reset, tetos de redução por classe, dado vazio, nível 1 sem reset (HP base + 500 por 100 de CON), classe mágica, DES 1.000 (máximo 5), bônus negativo.

## 5. Interface (F2R.8 a F2R.11)

Aba **Ficha** (`FichaCompleta.tsx`), na ordem: resumo e cor de ameaça, cabeçalho, **Recursos**, **Atributos**, **Passivos**, **Energia**, imagens, **Maestrias**, **Perícias**, equipamentos ativos (leitura), cola de mesa, seções, versões.

| Componente novo ou alterado | Observação |
|---|---|
| `BlocoRecursos` | Nível, resets, classe, bases, valores atuais. Máximos calculados em leitura |
| `EstrelasReset` | Um ★ por reset (0 a 7) |
| `EditorAtributos` (alterado) | Dado em lista, Principal, Sacrifício. Mostra bônus efetivo ("sem maestria" quando for o caso) e multiplicador calculados |
| `BlocoPassivos` + `EditorBonus` | Cada campo mostra calculado, bônus e total. Lista de bônus com valor e nota, editar e remover |
| `BlocoEnergia` | Campos de `ficha_sistema` e lista de caminhos |
| `EditorMaestrias`, `EditorPericias` | Lista, dnd-kit para ordem. "Próximo" automático. Aviso se um atributo passar de 5 maestrias. Visível ao jogador por linha em NPC. Link `/` no efeito |
| `TextoAntigo` | Mostra o texto antigo de maestrias e perícias, só leitura, se existir |
| `EquipamentosAtivos` | Equipamentos ativos em leitura, com dado e bônus |
| `ColaDeMesa` | Tabelas do Códice a partir das constantes de `tabelas.ts` |
| `FichaNpcLeitura`, `PainelLiberacaoNpc` | Recursos, passivos, energia e bônus seguem a flag de atributos. Maestrias e perícias por linha |

O cálculo roda no navegador com os atributos que o usuário já recebeu. Quem não pode ler os atributos não recebe os números e não calcula.

## 6. Ordem de execução

Uma tarefa por vez, uma branch `feature/f2r-<nome-curto>` por grupo, PR para `develop`, como em `.github/skills/tarefas-mvp/SKILL.md`.

```
F2R.0  (feita com esta PR)
  └─ F2R.1  cálculo ───────────────────────────────┐
  └─ F2R.2  atributos ─┬─ F2R.3  sistema e bônus ──┤
                       ├─ F2R.4  maestrias/perícias │
                       ├─ F2R.5  caminhos           │
                       └─ F2R.6  itens              │
        F2R.3 + F2R.4 + F2R.5 + F2R.6 ─ F2R.7 versões
        F2R.1 + F2R.3 ─ F2R.8 recursos/atributos/passivos
        F2R.4 + F2R.5 ─ F2R.9 maestrias/perícias/caminhos
        F2R.8 + F2R.9 ─ F2R.10 NPC (leitura e liberação)
        F2R.6 + F2R.8 ─ F2R.11 equipamentos e cola
        tudo ─ F2R.12 suíte de permissão, E2E e fechamento
```

PRs sugeridas: **A** (F2R.1), **B** (F2R.2, F2R.3, F2R.7 parcial), **C** (F2R.4, F2R.5, F2R.6, F2R.7), **D** (F2R.8, F2R.9), **E** (F2R.10, F2R.11, F2R.12). A F2R.1 não depende do banco e pode ir primeiro.

Enquanto a F2R não terminar, **não** executar F2.19 a F2.22, F4.1, F4.2, F4.6 a F4.9 e F10.1. As fases F5, F6, F7, F8 e F9 podem seguir em paralelo (cuidado com a F6.4, que já nasce com a origem `maestria` apontando para `maestrias_personagem`).

## 7. Armadilhas

1. **Enum:** não dá para `alter type ... drop value`. Siga o passo a passo da seção 3.1.
2. **`restaurar_versao` com ENE:** o cast quebra com versões antigas. Teste restaurar uma versão salva antes da migração.
3. **Banco local:** `supabase db reset` apaga os usuários autorizados e as fichas de teste. Restaurar a lista local de e-mails depois (como nas tarefas anteriores).
4. **Testes SQL que assumem 9:** `supabase/tests/testes_schema_v1.26.sql` (linhas 75 a 82 e 113, ENE) e `supabase/tests/testes_fichas.sql` (linha 134, `v = 9`).
5. **Tipos gerados:** `CODIGOS_ATRIBUTO` em `atributos.ts` e o teste `atributos.test.ts` ("nove atributos") mudam para 8.
6. **Escala:** fichas cadastradas na escala antiga (×10) distorcem a cor de ameaça. Converter (arredondar para baixo, dividido por 10) antes de usar.
7. **Dado vazio:** a interface precisa tratar `null` em todo cálculo.
8. **Quatro casos de permissão:** toda tabela nova tem teste para mestre, jogador, NPC liberado e NPC não liberado.
9. **Manual:** cada PR indica o manual correspondente (F11.1 e F12.5).

## 8. Pontos que o executor deve confirmar com o dono

**Respondidos em 26/12/2026, com o Códice (F17.9):** a Estamina não sobe por nível; os custos são 100, 140, 90, 50 e 0; o teto e o excedente de PM são calculados; o PM mágico ganha 4 por nível acima do 1º. Continua em aberto a recuperação de HP por turno. As perguntas originais:

- Estamina: soma os níveis dos ciclos anteriores como o HP, ou só o ciclo atual (ficha atual: 8.280, base 1.480)?
- A ficha V2 da Trafal usa os custos de Estamina 100, 140 e 90 nos "Cálculos prontos" e na cola de mesa (82, 59 e 92 ações). A spec segue o Códice (50, 70 e 45; decisão 107). A ficha precisa ser corrigida, ou a decisão 107 revista.
- A ficha V2 traz "Recuperação de HP por turno (CON D6 = 1%)", regra que não aparece nos capítulos do Códice recebidos. Fica no backlog (bloco de cálculos prontos) até o dono indicar a fonte.
- A ficha V2 traz teto de PM 120 (nível energético 0, categoria C) e excedente +30%, que batem com o Códice, capítulo 6. A spec mantém esses campos digitados (decisão 112); calcular entra se o dono pedir.
- PM máximo da classe mágica: "+4 por nível" ou "+4 por nível acima do 1º" (seção 4).
- Se houver fichas reais já cadastradas em escala antiga, quando converter (seção 7, item 6).
