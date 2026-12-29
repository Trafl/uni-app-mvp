# Spec de interface v1.0: nova experiência do app

**Status:** aprovada pelo dono em 16/12/2026 (decisões na seção 13)
**Data:** 16/12/2026
**App:** UniPolaris
**Base:** spec de produto v1.39. Regras, acessos, visibilidade e cálculo não mudam.

---

## 0. Como ler esta spec

Esta spec define a **camada de interface**. Quando uma decisão encosta em regra de produto, ela aparece na seção 13 como pergunta para o dono. As mudanças de banco são duas: a tabela nova `preferencias_layout` (seção 6) e o campo `faccao` em `ficha_sistema` (seção 6.1).

## 1. Objetivo

Trocar a interface básica por uma experiência mais rica e organizada. O uso principal é no celular, na mesa, com uma mão. O desktop continua com densidade suficiente para o mestre.

Metas:

- Telas com muita informação organizadas em abas e seções que expandem e recolhem.
- Componentes separados por responsabilidade: visual, dados e regra.
- Aba Ficha com painéis que cada jogador reorganiza arrastando, protegidos por uma trava.
- Identidade Sol (laranja e amarelo) e Lua (roxo) em equilíbrio, com estética pixel suave e sem cara de retrô.
- Visual que funcione para o medieval e também para universos mais avançados.

Não-objetivos desta versão:

- Modo claro. Os tokens ficam prontos, mas o tema não entra.
- Personalização livre de cores pelo usuário.
- Animações complexas ou biblioteca nova de animação.
- Mudança em regra, permissão, RLS (exceto a tabela de layout) ou cálculo.
- Redesenho das telas do mestre além da organização em abas (fase posterior).

## 2. Princípios

1. **Mobile primeiro.** O app é usado na mesa, em telas de 360 a 430 px.
2. **Uma tela, uma tarefa principal.** Informação secundária fica em seção recolhida, com resumo na linha do título.
3. **Nada se perde ao arrastar.** Layout é preferência. Dado nunca muda de lugar.
4. **Decoração serve à leitura.** Ornamento nunca compete com número.
5. **Sol para ação e recurso, Lua para navegação e estrutura.** É um equilíbrio, não uma regra rígida.
6. **Trava antes de liberdade.** O layout só muda com a trava aberta.

## 3. Identidade visual

### 3.1 Dualidade Sol e Lua

Valores iniciais, a validar com contraste WCAG AA (4,5:1 para texto normal):

| Token | Uso | Valor proposto |
|---|---|---|
| `--sol-500` | ação principal, energia, destaque ativo | `#F5A623` (âmbar) |
| `--sol-300` | brilho e rótulos sobre fundo escuro | `#FFD27A` |
| `--sol-700` | borda de ação pressionada | `#B8560F` |
| `--lua-500` | navegação, seleção, superfícies de destaque | `#8B6CFF` (violeta) |
| `--lua-300` | texto de apoio em roxo | `#C4B5FF` |
| `--lua-800` | superfícies profundas | `#2A1F55` |
| `--noite-950` | fundo da aplicação | `#0C0A1D` |
| `--noite-900` | painéis | `#161233` |
| `--noite-800` | campos e divisórias | `#211A46` |
| `--texto` | texto principal | `#F4F0FF` |
| `--texto-suave` | texto de apoio | `#B7AED6` |
| `--perigo` | erro e vida baixa | `#FF6B6B` |

Regras de uso:

- `--lua-500` não serve para texto normal. Em texto usa-se `--lua-300`. O `--lua-500` fica para ícones, bordas e fundos.
- Recursos têm cor **e** rótulo e ícone. Vida é rosa-vermelho, Estamina é `--sol-500`, PM é `--lua-500`. Nenhuma informação depende só de cor.
- Sol e Lua são a dualidade do universo do jogo. Os **Solares** (Sol) e os **Lunares** (Lua) são duas forças e raças, e também facções opostas que governam o universo. Na interface, Solar usa a cor do Sol e Lunar usa a cor da Lua.
- A validação de contraste roda como script na tarefa UI.1.

### 3.2 Pixel suave

Regras:

- **Molduras:** cantos recortados em degraus de 2 a 4 px, borda de 1 a 2 px em `--sol-700` ou `--lua-800`, sombra interna suave. Implementação com SVG de 9 fatias ou `clip-path`.
- **Ícones:** grade de 16 ou 24 px, pixel-perfect, para navegação e recursos. Em tamanhos maiores aceita-se vetor com contorno pixelado.
- **Ilustrações pixel:** cabeçalhos de seção, estados vazios, avatar padrão. ~~No máximo uma ilustração visível por tela.~~ Revisto na F14.2 (dono, 20/12/2026): céu estrelado, cabeçalho ilustrado da ficha e os emblemas Lunares e Solares na barra lateral convivem; o modo sóbrio tira todos.
- **Emblemas de Sol e Lua:** desenhos próprios, no estilo dos emblemas de referência. O Sol tem raios alternados e anel central. A Lua é um crescente com crateras e estrelas. Estilo aprovado no rascunho v2 (`icones-pixel-rascunho-v2.html`).
- **Ícones:** grade de 24 × 24, com contorno escuro, luz no topo e sombra embaixo e à direita, em quatro tons da mesma família de cor.
- **Fundo:** céu noturno com sol e lua em baixa densidade de detalhe.
- **Não usar:** fonte pixel em texto corrido ou número, scanlines, efeito de CRT, neon fora da paleta, brilho forte no contorno.
- Ornamentos decorativos têm `alt=""` e `aria-hidden`.
- **Modo sóbrio** (preferência do usuário): remove molduras e ilustrações pixel, mantém paleta e tipografia.

### 3.3 Tipografia

- **Títulos e nomes de seção:** serif de display. Proposta: Cinzel (alternativa a avaliar: Cormorant SC). Fonte via Google Fonts.
- **Texto e números:** sans humanista. Proposta: Inter. Números com `font-variant-numeric: tabular-nums`, para atributos, vida e PM não "dançarem" ao mudar.
- **Tamanhos:** corpo mínimo de 16 px (inputs também, para evitar zoom no iOS). Rótulo mínimo de 13 px. Número de atributo de 28 px no celular.
- Máximo de duas famílias e três pesos.

### 3.4 Temas de era (universo)

A interface usa um **pacote de era**: tokens de ornamento trocáveis sem mudar componente.

- `medieval` (padrão): pedra, pergaminho sutil, vitrais, castelo.
- `cosmico`: órbitas, constelações, metal escuro, painéis de linha fina.
- `avancado` (futuro): circuitos e telas de dados, mesma paleta Sol e Lua.

Mecanismo: atributo `data-era` no `<html>`. Componentes usam apenas tokens e slots (`--ornamento-moldura`, `--ornamento-cabecalho`). Criar uma era nova é adicionar um pacote de assets, sem editar componente. A era é escolhida por cada usuário e guardada em `preferencias_usuario`, tabela que já existe no banco.

## 4. Navegação

### 4.1 Destinos por papel

| Área | Jogador | Mestre |
|---|---|---|
| Ficha | sim (PC ativo) | sim (PCs, NPCs e Contas, dentro de Fichas) |
| Itens | sim | Armazém (dentro de Mais) |
| Conhecimentos | sim | Lore |
| Relações | sim (dentro de Mais) | — |
| Anotações | sim (dentro de Mais) | — |
| Personagens (PCs e NPCs liberados) | sim (dentro de Mais) | — |
| Facções | sim (dentro de Mais) | sim (dentro de Mais) |
| Chat | sim | sim |
| Guia | — | sim |
| Sistema | sim (dentro de Mais) | sim (dentro de Mais) |

**Celular (abaixo de 768 px):** barra inferior com quatro destinos fixos e um botão "Mais".

- Jogador: Ficha · Itens · Conhecimentos · Chat · Mais (Relações, Anotações, Personagens, Facções, Biblioteca, Sistema).
- Mestre: Fichas (abas PCs, NPCs e Contas) · Lore · Chat · Guia · Mais (Armazém, Facções, Biblioteca, Sistema).
- O botão "Sair" fica só no fim de Sistema, para os dois papéis (decisão do dono, 19/12/2026).
- Chat mostra contador de não lidas (o hook `useNaoLidasChat` já existe).

**Tablet (768 a 1023 px):** trilho de ícones com rótulo ao toque.

**Desktop (a partir de 1024 px):** barra lateral com ícone e rótulo, recolhível para trilho.

### 4.2 Abas e seções expansíveis

- **Nível 1, abas:** trocam o contexto da tela. No celular rolam na horizontal, com indicador de que há mais.
- **Nível 2, seções expansíveis (`Secao`):** cabeçalho com título, resumo de uma linha (exemplo: "Maestrias · 4 · 1 sobe no reset") e chevron. Tocar expande. Estado aberto ou fechado é guardado por usuário.
- Padrão: as duas seções mais usadas abertas, o resto fechado.
- No topo da aba, ações "expandir tudo" e "recolher tudo".
- Limite: dois níveis. Nada além disso.
- Acessibilidade: `role="tablist"` com setas para trocar, `aria-expanded` e `aria-controls` nas seções.

### 4.3 Busca e atalhos (backlog)

Busca global: lupa no topo do celular, `Ctrl/Cmd+K` no desktop. Procura personagem, item, conhecimento e nó de lore. Entra depois de UI.7.

## 5. Tela Ficha

### 5.1 Cabeçalho do personagem

- Retrato, nome, classe, nível com resets em estrelas (0 a 7).
- **Ascensão:** selo Solar (tom do Sol) ou Lunar (tom da Lua), ao lado do nome. Vem do campo `faccao` de `ficha_sistema` (seção 6.1). Ficha sem ascensão não mostra selo. Quem edita é quem edita o bloco de recursos.
- **Raça (F17.4):** pílula com o texto, ao lado da classe. Vem do campo `raca` de `ficha_sistema` (seção 6.2). Ficha sem raça não mostra pílula. Quem edita é quem edita o bloco de recursos.
- Três barras: Vida, Estamina e PM, cada uma com atual e máximo.
- **Ajuste rápido:** um campo numérico, um seletor de três botões (Vida, Estamina, PM) e dois botões, **−** e **+**. O jogador digita o valor, escolhe o recurso e toca em − para descontar ou em + para somar. O último recurso escolhido fica marcado.
- Regras do ajuste:
  - Vida e PM não passam de 0 nem do máximo.
  - Estamina pode ficar negativa, como prevê o plano (`estamina_atual` aceita negativo), e não passa do máximo.
  - Campo vazio ou zero não faz nada.
  - Ao tocar, grava e a barra mostra o valor novo (exemplo: 42 → 35).
- Em celular, o campo abre teclado numérico e os botões têm 44 px.
- No celular, o cabeçalho vira uma faixa compacta fixa ao rolar.
- Os dados vêm de `ficha_sistema` e do cálculo já existente em `regras/`.

### 5.2 Sub-abas e painéis

A aba Ficha tem sub-abas. Cada uma tem seu próprio grid de painéis, com layout próprio.

| Sub-aba | Painéis | Padrão |
|---|---|---|
| Resumo | recursos, atributos, passivos, energia, bônus | recursos e atributos no topo |
| Habilidades | caminhos, maestrias, perícias | maestrias primeiro |
| Itens | itens e equipamentos (duas seções) | equipamentos primeiro |
| Anotações | anotações em markdown; abaixo do grid, seções com entradas e "Citado em" | único painel |
| Versões | salvar e restaurar | único painel |

A **Liberação da ficha** fica no fim da aba Ficha, depois das sub-abas, fora do grid (decisão do dono, 19/12/2026).

Painéis da v1.0, com id estável e tamanho padrão no desktop:

| id | Painel | Conteúdo | Tamanho |
|---|---|---|---|
| `recursos` | Recursos | nível, resets, classe, bases, valores atuais | M |
| `atributos` | Atributos | oito atributos, dado, principal, sacrifício | L |
| `passivos` | Passivos | carga, velocidade, reduções, ações, PM, bônus | M |
| `bonus` | Bônus manuais | lista com valor, nota e total por campo | S |
| `energia` | Energia | nível, categoria, teto e excedente de PM, refinamento, polaridade | S |
| `caminhos` | Caminhos | doze caminhos com domínio e anotações | M |
| `maestrias` | Maestrias | cards de leitura com próximo nível e Editar | L |
| `pericias` | Perícias | cards de leitura com Editar | M |
| `itens` | Itens | itens da ficha | L |
| `equipamentos` | Equipamentos | equipamentos da ficha | L |
| `anotacoes` | Anotações | markdown | M |
| `versoes` | Versões | salvar e restaurar | M |

Regras de cada painel: o id não muda. Ele aparece só se o usuário tem acesso pelo banco. Painel sem acesso não ocupa espaço e não deixa rastro visual, para NPC oculto não revelar que existe algo.

### 5.3 Modo de layout (cadeado)

- Um botão de **cadeado** fica ao lado do botão de ajuda "?" no cabeçalho de cada sub-aba com grid.
- **Travado (padrão):** painéis não arrastam. Campos, botões e seções funcionam normalmente. Ícone de cadeado fechado, rótulo "Layout travado".
- **Liberado:** ícone de cadeado aberto, rótulo "Layout liberado". Aparecem:
  - alça `⋮⋮` em cada painel, com área de toque de 44 px;
  - grade pontilhada de fundo e contorno tracejado em `--sol-500`;
  - em cada painel, botões de tamanho (S, M, L) e recolher;
  - barra inferior com "Restaurar padrão" e "Concluir".
- Arrastar só começa pela alça. Assim, campos e rolagem do painel continuam funcionando.
- Sair do modo liberado grava o layout. A trava volta sozinha em dois casos: após 5 minutos sem interação no modo liberado, e ao recarregar a página.
- Falha ao gravar: aviso "Layout não salvo. Tentar de novo". O layout continua na tela.
- Primeira vez: uma dica curta explica o cadeado. Não se repete.

### 5.4 Grade e arrasto

- **Desktop (a partir de 1024 px):** grade de 12 colunas. S ocupa 4, M ocupa 6, L ocupa 12.
- **Tablet (768 a 1023 px):** grade de 6 colunas. S ocupa 3, M e L ocupam 6.
- **Celular (abaixo de 768 px):** uma coluna. Tamanho é ignorado. Só a ordem muda, pela alça ou pelos botões "subir" e "descer".
- Arrasto com `@dnd-kit`, já usado no projeto (`Arrastavel`). Ao soltar, grava ordem e tamanho.
- **Teclado:** foco na alça, Espaço pega, setas movem, Espaço solta, Esc cancela.
- **Toque:** `touch-action: none` só na alça. O corpo do painel continua rolando a página.
- A ordem de leitura é a ordem da lista. No celular, o layout de desktop se reduz a essa ordem.

### 5.5 Regras do layout

- O layout guarda apenas: id do painel, sub-aba, ordem, tamanho e recolhido. Nunca guarda dado.
- Id desconhecido no layout é ignorado. Painel novo entra no fim com o tamanho padrão.
- Layout é pessoal. Mestre não vê layout do jogador, e o jogador não vê o do mestre. O mestre tem layout próprio para cada ficha que abre.
- "Restaurar padrão" apaga a linha de layout daquela sub-aba.
- Ficha arquivada: layout continua editável, porque não altera dado.

## 6. Persistência do layout (única mudança de banco)

Tabela `preferencias_layout`, sugestão de migração `20261217090000_preferencias_layout.sql`:

- `usuario_email text not null references usuarios_autorizados(email) on delete cascade`
- `personagem_id uuid not null references personagens(id) on delete cascade`
- `aba text not null` (`resumo`, `habilidades`, `itens`, `anotacoes`, `versoes`)
- `layout jsonb not null default '[]'`. Lista de `{ id, ordem, tamanho, recolhido }`. Check: `jsonb_typeof(layout) = 'array' and jsonb_array_length(layout) <= 30`.
- `atualizado_em timestamptz not null default now()`
- `primary key (usuario_email, personagem_id, aba)`

RLS:

- Leitura, inserção, alteração e apagar: `usuario_email = email_atual()`. Vale também para o mestre, sem exceção, porque é preferência pessoal.
- Inserção e alteração exigem também `exists (select 1 from personagens p where p.id = personagem_id)`. Como a RLS de `personagens` roda para quem consulta, usuário sem acesso à ficha não consegue gravar layout dela.
- Linha órfã (perdeu o acesso à ficha) é ignorada pela interface.

Por que banco e não `localStorage`: o layout vale em todos os aparelhos, celular e desktop. O cache offline usa o Dexie que já existe no projeto, com fila de escrita. `localStorage` não é fonte.

Testes SQL, nos quatro casos de permissão: mestre não lê o layout do jogador; jogador lê e grava o próprio; jogador não grava layout de ficha que não vê; NPC não liberado não aceita layout.

### 6.1 Campo `faccao` em `ficha_sistema`

Decisão do dono em 16/12/2026: a ascensão é um campo da ficha, não texto livre no cabeçalho.

- Coluna: `faccao text null check (faccao in ('solar', 'lunar'))`. Nulo significa sem ascensão, e a interface não mostra selo.
- Migração sugerida: `20261217093000_faccao_ficha.sql`. Depois de `preferencias_layout`.
- RLS: nenhuma policy nova. A coluna segue as policies de `ficha_sistema`, com a mesma visibilidade dos atributos e a mesma escrita (`pode_editar_ficha`).
- Versões: `salvar_versao` passa a gravar `faccao` dentro de `sistema`. `restaurar_versao` aplica o valor só se a chave existir, para não quebrar versões antigas.
- Testes SQL nos quatro casos de permissão (mestre, jogador, NPC liberado com atributos liberados, NPC sem atributos liberados). Também: valor fora da lista é recusado.
- Pendência de produto: a spec v1.39 e o plano F2R ainda não citam facção. Se o dono quiser, isso entra como decisão nova na próxima versão da spec de produto.

### 6.2 Campo `raca` em `ficha_sistema`

Decisão do dono no pedido de 21 e 22/12/2026 (item 12 de `plano/proximas-atualizacoes.md`, tarefa F17.4): a raça é um campo da ficha, em texto livre.

- Coluna: `raca text null`, de 1 a 40 letras, sem espaço nas pontas. Nulo significa sem raça, e a interface não mostra pílula. Migração `20270102000000_raca_ficha.sql`.
- RLS: nenhuma policy nova. A raça segue a parte "atributos", como o resto de `ficha_sistema`. A ficha arquivada mostra a todos.
- Versões e importação: `restaurar_versao` só aplica a raça se a versão tiver a chave; `importar_ficha` lê `sistema.raca`.
- O campo livre "Raça" do cabeçalho foi copiado para a coluna e continua guardado. Nas leituras ele some quando a ficha já mostra a raça.

## 7. Componentes e separação de código

Camadas:

1. **`src/ui/`**: design system sem regra de negócio. `Painel`, `Secao`, `Abas`, `BarraRecurso`, `Moldura`, `IconePixel`, `Gaveta` (folha inferior no celular), `Botao`, `Campo`, `Estado` (vazio, carregando, erro), `Selo` (Lunari e Solari), `Aviso`.
2. **`src/features/<área>/componentes/`**: telas e painéis. Recebem dados por props. Não chamam Supabase.
3. **Hooks de dados** (`use*`): `useFicha(personagemId)`, `useLayoutFicha(personagemId, subAba)`. Só eles falam com o banco.
4. **`src/features/fichas/widgets/registro.ts`**: lista de painéis com id, título, sub-aba, ícone, tamanho padrão e componente.
5. **`src/features/fichas/layout/`**: reducer puro (mover, redimensionar, recolher, restaurar, mesclar com o registro) e persistência.
6. **Estilo**: tokens em `src/ui/tokens.css` (`:root` com tema escuro, `[data-era]` para as eras, `[data-sobrio]` para o modo sóbrio). CSS Modules por componente, sem dependência nova. A partir da UI.2, `app.css` não recebe estilo novo.

Regras de separação: componente visual recebe props. Cálculo fica em `regras/`, que já existe. Nenhum painel chama o Supabase.

Dependências: nenhuma nova prevista. `@dnd-kit` já está no projeto. Qualquer biblioteca nova (animação, ícones, fontes além do Google Fonts) pede aprovação, conforme as regras do repositório.

## 8. Mobile em detalhe

- Telas de 360 a 430 px. Margem lateral de 16 px.
- Alvos de toque de no mínimo 44 × 44 px, com 8 px entre eles.
- Barra inferior respeita `env(safe-area-inset-bottom)`. O conteúdo nunca fica atrás dela.
- Edição em `Gaveta` inferior, não em modal central. Fecha ao arrastar para baixo ou pelo botão.
- Cabeçalho compacto fixo na Ficha.
- Nenhuma rolagem horizontal na página. Só as abas rolam, com indicador.
- Inputs com 16 px. `inputmode="numeric"` em atributos, vida e PM.
- Atributos em 4 colunas em 360 px, com número de 28 px. Em 2 colunas se não couber.
- Offline: o PWA já existe. A leitura da ficha continua com o cache, com aviso "sem conexão".
- Desempenho: aba inativa não monta (carregamento preguiçoso). Ilustrações em WebP de até 40 KB cada. No máximo duas famílias de fonte. LCP de até 2,5 s em 4G intermediário. INP de até 200 ms ao arrastar.

## 9. Acessibilidade

- WCAG 2.2 AA. Contraste de 4,5:1 para texto normal e 3:1 para componentes e ícones.
- Foco visível: contorno de 2 px em `--sol-300`.
- Estado nunca só por cor: categoria de energia com letra, vida com número e rótulo.
- `prefers-reduced-motion` desliga transições de arrasto e expansão. A troca passa a ser instantânea.
- Ícones decorativos com `aria-hidden`. Botões sempre com rótulo.
- Leitor de tela anuncia "Painel movido para a posição 3 de 8".
- Texto escala até 200% sem perder conteúdo.

## 10. Estados

- **Vazio:** ilustração pixel, uma frase e uma ação. Exemplo: "Sua ficha ainda não tem maestrias. Adicionar".
- **Carregando:** esqueleto com moldura pixel. Não é só um spinner.
- **Erro:** mensagem na linguagem da campanha e botão "Tentar de novo".
- **Sem acesso ou oculto:** o painel some. Não há placeholder.
- **Ficha arquivada:** somente leitura para o dono. Faixa "Ficha arquivada" no topo. Layout continua editável.

## 11. Fases propostas

Ficam depois de F2R.11, porque os painéis usam os componentes de cálculo que a F2R está refazendo. Sugestão de inclusão em `plano/tarefas.md` como fase própria (F13).

- **UI.1** Tokens Sol e Lua, tipografia, moldura pixel, emblemas e ícones aprovados (rascunho v2, com o ajuste do cadeado aberto). Página de amostra em rota de desenvolvimento. *Pronto quando:* script de contraste passa e as duas eras de teste renderizam.
- **UI.2** Shell de navegação: barra lateral no desktop, trilho no tablet, barra inferior com "Mais" no celular, contador do chat. *Pronto quando:* todas as áreas atuais são alcançáveis em 390 px.
- **UI.3** Componentes de seção: `Abas`, `Secao` expansível, `Gaveta`, `Estado`. *Pronto quando:* navegação por teclado, aria e reduced-motion testados.
- **UI.4** Registro de painéis e grade da Ficha, sem persistência: sub-abas, cabeçalho fixo, tamanhos e ordem no celular. *Pronto quando:* os doze painéis renderizam nos três tamanhos de tela.
- **UI.5** Modo cadeado e arrasto (mouse, toque e teclado), com reducer testado. *Pronto quando:* E2E arrasta e o layout se mantém até recarregar (em memória, sem banco).
- **UI.6** Persistência: migração `preferencias_layout`, RLS, testes dos quatro casos e hook com cache offline. *Pronto quando:* suíte SQL passa e layout persiste entre aparelhos. Exige aprovação do dono para a migração.
- **UI.7** Migração das telas restantes (itens, relações, conhecimentos, anotações, NPCs, lore, guia, armazém, sistema) para `src/ui/`. *Pronto quando:* CSS antigo de cada área removido e regressão E2E passando.
- **UI.8** Ascensão Solar ou Lunar: campo `faccao` em `ficha_sistema`, lista fechada, selo no cabeçalho (seção 6.1).
- **UI.9** Temas de era (`medieval` e `cosmico`), modo sóbrio e ilustrações. *Pronto quando:* trocar a era não exige editar nenhum componente.
- **UI.10** Auditoria final: axe no Playwright, desempenho no celular, screenshots aprovados pelo dono. *Pronto quando:* sem violação crítica ou séria nas telas principais.

Backlog: busca global, atalhos de teclado, modo claro.

## 12. Critérios de aceite gerais

- [ ] Nenhuma regra de produto, permissão ou cálculo mudou (revisão contra a spec v1.39 e o plano F2R).
- [ ] Celular de 390 px sem rolagem horizontal, alvos de 44 px.
- [ ] Layout travado por padrão. Arrasto só com a trava aberta. Persiste entre aparelhos. Não guarda dado.
- [ ] Dois usuários: o layout de um não aparece para o outro.
- [ ] Trocar a era não exige editar componente.
- [ ] axe sem violação crítica ou séria nas telas principais.
- [ ] Vitest e Playwright (desktop e celular) passam. Screenshots aprovados.

## 13. Decisões

### 13.1 Decididas

1. **Paleta:** aprovada (seção 3.1).
2. **Fontes:** Cinzel para títulos e Inter para texto.
3. **Era:** escolhida por cada usuário, em `preferencias_usuario`. Padrão medieval.
5. **Trava:** volta sozinha após 5 minutos sem interação e ao recarregar a página.
6. **Nome do app:** UniPolaris.
7. **Barra do jogador:** Ficha · Itens · Conhecimentos · Chat · Mais.
8. **Barra do mestre:** Fichas (com NPCs dentro) · Lore · Chat · Guia · Mais (Armazém, Facções, Biblioteca, Sistema). Interpretação a confirmar: Armazém e Sistema foram para "Mais".
4. **Layout:** por personagem e sub-aba. Cada ficha guarda a própria organização.
9. **Modo claro:** fora desta versão. Vai para o backlog.
10. **Migração `preferencias_layout`:** aprovada (seção 6).
11. **Estilo pixel, emblemas de Sol e Lua e ícones:** aprovados. Ajuste de acabamento pendente: o cadeado aberto. Entra na UI.1.
12. **Ascensão Solar ou Lunar:** selo no cabeçalho. Campo `faccao` em `ficha_sistema`, com lista fechada (solar, lunar), vazio para ficha sem ascensão (seção 6.1).

### 13.2 Em aberto

Nenhuma decisão pendente. Ficam só os ajustes de acabamento listados no item 11.

### 13.3 Backlog

- Modo claro (tokens prontos, tema fica para depois).
- Busca global e atalhos de teclado (seção 4.3).

## 14. Referências visuais

- **Imagem 1** (quatro telas com painéis de moldura dourada, fundo de castelo noturno, abas em pílula e cabeçalhos com ornamento): referência para molduras e para o tom de ornamento. Mais medieval.
- **Imagem 2** (barra lateral com ícones e rótulos, cabeçalho com sol e lua, cartões com barras de vida e mana com número, selo de energia em estrelas, afinidades Lunari e Solari): referência de layout e de hierarquia. Mais limpa e moderna.
- **Proposta:** estrutura da Imagem 2 com detalhes de moldura da Imagem 1. Os ícones e ilustrações serão criados do zero. Nenhuma arte das imagens é copiada.

## 15. Relação com as outras specs

- **Spec de produto v1.39:** não muda. Esta spec fica por cima, como camada de interface.
- **Plano F2R:** a UI começa depois de F2R.11.
- **Regras do repositório:** esta spec precisa de aprovação do dono antes da implementação. A execução segue as tarefas UI.x do `plano/tarefas.md`.
