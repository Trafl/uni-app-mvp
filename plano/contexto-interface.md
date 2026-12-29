# Contexto para agentes: interface (F13)

Leia este arquivo antes de executar qualquer tarefa **UI.x** de `plano/tarefas.md`.
Fontes, em ordem de autoridade: `spec/spec-interface-v1.0.md` (aprovada pelo dono em 16/12/2026), `plano/tarefas.md` (fase F13) e este arquivo. Se elas conflitarem, pare e pergunte. Não invente decisão.

Regras de produto (permissões, visibilidade, RLS, cálculo) não mudam nesta fase. A fase só mexe na camada de interface, mais a migração de `preferencias_layout` (UI.6) e o campo `faccao` (UI.8).

## 1. Decisões já tomadas pelo dono

| Tema | Decisão |
|---|---|
| Solares e Lunares | Duas forças e raças, e também facções opostas que governam o universo. Na UI, aparecem como estandarte no cabeçalho da ficha (pílula no modo sóbrio). |
| Cor da facção | Solar usa o tom do Sol (`--sol-500`, `--sol-300`). Lunar usa o tom da Lua (`--lua-500`, `--lua-300`). |
| Dado da facção | Campo `faccao` em `ficha_sistema`, com lista fechada `solar` ou `lunar`. Nulo = sem facção = sem selo. Não é texto livre. Migração `20261217093000_faccao_ficha.sql` (UI.8). |
| Layout da Ficha | Por personagem e por sub-aba. Guardado em `preferencias_layout` (aprovada). |
| Trava do layout | Volta sozinha após 5 minutos sem interação no modo liberado, e ao recarregar a página. |
| Era visual | Escolhida por usuário, guardada em `preferencias_usuario`. Padrão: medieval. |
| Tema | Escuro Sol e Lua em todas as telas, desde a correção da UI.1 (19/12/2026). |
| Modo claro | Fora desta versão (backlog). |
| Nome do app | UniPolaris. |
| Barra do jogador | Ficha · Itens · Conhecimentos · Chat · Mais (Relações, Anotações, Sistema). |
| Barra do mestre | Fichas (NPCs dentro) · Lore · Chat · Guia · Mais (Armazém, Sistema). Interpretação a confirmar pelo dono. |
| Estilo | Pixel suave, aprovado. Ícones e emblemas em `design/pixel/icones-pixel-rascunho-v2.html`. |

## 2. Identidade visual

- **Tokens de cor:** fonte única em `src/ui/tokens.ts`. `src/ui/tokens.css` repete os mesmos valores. O teste `src/ui/tokens.test.ts` confere os dois e o contraste. Não escreva hex solto em componente novo: use `var(--token)`.
- **Fontes:** Cinzel 700 para títulos. Inter 400, 600 e 700 para texto e números. Números com `font-variant-numeric: tabular-nums`.
- **Contraste:** texto normal 4,5:1. Componentes e ícones 3:1. `--lua-500` não serve para texto normal; use `--lua-300`.
- **Ornamento:** slots em `tokens.css`: `--ornamento-moldura` (valor de `border-image`, arte de 48 × 48 em 9 fatias), `--ornamento-estrela` e `--ornamento-estrela-mini` (títulos e botões principais), `--ornamento-estandarte-solar` e `-lunar` (facção no cabeçalho da ficha). As estrelas de reset (`--estrela-reset` e `--estrela-reset-apagada`) são informação e ficam no modo sóbrio. Os pacotes de era ficam em `src/ui/eras.css`, gerado por `python design/pixel/gera_eras.py css src/ui/eras.css` (rascunho para o dono: `python design/pixel/gera_eras.py pagina design/pixel/eras-rascunho.html`), com o desenho de `design/modelos/gera_arte.py`. A moldura é a mesma nas duas eras; muda a joia do canto. A era é `data-era` no `<html>`; o modo sóbrio é `data-sobrio="true"` e esvazia os slots. Os dois vêm de `preferencias_usuario` (seção Aparência da aba Sistema, UI.9). Era nova: pacote novo no gerador e valor novo no `check` da coluna `era`, sem editar componente.
- **Peças comuns (F16.4):** `src/ui/Moldura.css` (moldura de `.secao--cartao`, `.moldura-joias` e `.cabecalho-ficha`), `src/ui/Botao.css` (pílulas; a estrela entra sozinha em `.botao--primario`, menos no pequeno) e `src/ui/Campo.css` (`.campo`). São importadas em `src/main.tsx`, depois de `base.css`. Não repita borda, fundo ou sombra da moldura no CSS da tela.
- **Fundo (F16.7):** o céu é um só, em `src/ui/Ceu.tsx` e `Ceu.css`, fixo atrás de tudo (`z-index: -1`). Nem `body` nem `.shell` têm fundo próprio: se um elemento de tela cheia ganhar fundo opaco, o céu some. Entre por `CeuDeFundo`, que espera o conteúdo e não derruba o app se a arte falhar. A arte de `src/ui/ceu/` sai de `python design/modelos/gera_ceu.py --app src/ui/ceu`: não edite à mão. Os planetas e as cenas não são fixos: moram em faixas próprias, no alto e no fim do `<main>`, e rolam com a página, para nunca passar atrás de texto.
- **Movimento:** respeite `prefers-reduced-motion` (já está em `tokens.css`, pela variável `--transicao`).

## 3. Ícones e emblemas (obrigatório)

- **Fonte da arte:** `design/pixel/gera_icones_v2.py`, o rascunho aprovado. Não edite a arte à mão.
- **Arte usada no app:** `src/ui/pixelArte.ts`, gerado por `python3 design/pixel/gera_icones_ts.py src/ui/pixelArte.ts`. Se mudar o desenho, regere os dois arquivos e commite juntos.
- **Familiares:** o ícone `familiares` são duas estrelas ligadas por uma órbita. Nunca uma pata: familiar não é só bicho.
- **Componente:** `IconePixel` em `src/ui/IconePixel.tsx`.

```tsx
import { IconePixel } from '../ui/IconePixel';

<IconePixel nome="vida" familia="vida" tamanho={24} titulo="Vida" />
```

- **Nomes disponíveis:** `ficha`, `itens`, `conhecimentos`, `chat`, `mais`, `lore`, `guia`, `armazem`, `vida`, `estamina`, `pm`, `cadeado-aberto`, `cadeado-fechado`, `alca-arrasto`, `mais-sinal`, `menos-sinal`, `habilidades`, `anotacoes`, `versoes` (sub-abas da Ficha, aguardam aprovação do dono), `caveira` (marca de morto, F17.1; sempre com a palavra "Morto", pelo `SeloMorto`), `calculos` (calculadora, no botão "Cálculos" da ficha, F17.7), `maestria` (espada com estrela) e `bonus-manual` (lápis com sinal de mais), os dois das pílulas de origem (F17.11), `estrela-polar` (o mestre e o título do Chat, F18.3; grade 16 e sem contorno, como no modelo aprovado), e os emblemas `sol` e `lua` (grade 48).
- **Famílias:** `sol`, `lua`, `vida`, `pm` (o azul do PM, F16.4) e `osso` (só da caveira). No menu e nas sub-abas, o ativo é `sol` e os outros, `lua`. A escolha de família por item é uma sugestão. Se o dono quiser outra, ele decide.
- **Emblemas `sol` e `lua`:** para cabeçalho e estado vazio. Na barra lateral do desktop, o alto tem a marca UniPolaris e o pé, a era (F16.4). Desde a F14.2 (aprovada pelo dono em 20/12/2026) a regra de uma ilustração por tela caiu: céu, moldura e estandarte da ficha convivem. O modo sóbrio tira todos.
- **Proibido em telas novas:** emoji como ícone, e os ícones de contorno de `src/ui/icones-nav.svg`. Eles são legado da barra atual e devem sair à medida que cada tela migrar.

## 4. Mapa de código

| Caminho | O que é |
|---|---|
| `src/ui/amostra/` | Página de amostra em `/amostra`, em `npm run dev` e no build do E2E (`--mode e2e`), nunca em produção: tokens, contraste, emblemas, ícones e os componentes da UI.3. Testada em `tests/e2e/componentes.spec.ts`. |
| `src/ui/` | Componentes base: `Abas`, `Secao`, `Gaveta`, `Estado`, `Shell`, `IconePixel`, `Parcela`, `Chave`. Exportados em `src/ui/index.ts`. |
| `src/ui/FundoAba.tsx` e `FundoAba.css` | A faixa do alto e a peça do fim de cada aba (F16.7). `fundoDaAba` decide: cena, se houver; senão, planetas na era cósmica; senão, nada. No modo sóbrio, nada. Com faixa, `.shell__main--faixa` desce o conteúdo, e o título fica no pé dela; a Ficha não desce, porque o cabeçalho passa por cima. Aba nova com título mais longo: confira `--cena-titulo`. |
| `src/ui/cenas.ts` e `src/ui/cenas/` | As cenas por aba e por era (F16.7), achadas pelo nome do arquivo (`itens-medieval-topo.webp`); era sem cena usa a da outra. O pedido para a IA está em `design/fundos/playbook-fundos.md`, e `design/fundos/ajusta_cena.mjs` põe o arquivo no lugar. No E2E, a arte de teste entra por `window.__cenasDeTeste`, que não existe em produção. |
| `src/features/aparencia/useAparenciaAtual.ts` | A era e o modo sóbrio em JS, lidos do `<html>`, para quem não resolve só com CSS. |
| `src/ui/SeletorPersonagem.tsx` | Campo com busca para escolher um personagem (F17.8). Use em todo lugar em que se escolhe um PC ou NPC; `detalhe` é o texto extra da linha ("morto", "ligado a Lyra"). |
| `src/shared/ListaPaginada.tsx` | Lista com busca, contagem, filtros em pílulas e páginas de 20 (F17.8). O estado (`LISTA_INICIAL`) fica na aba que usa a lista, para continuar ao abrir uma ficha e voltar. |
| `src/ui/tokens.*`, `src/ui/pixel.css`, `src/ui/pixelArte.ts` | Tokens, estilo pixel e arte gerada. |
| `src/features/fichas/SubAbasFicha.tsx` | Sub-abas da Ficha. |
| `src/features/fichas/GradePainel.tsx` | Grade de painéis, com recolher, mover e tamanho S, M e L. No Resumo com a ordem e os tamanhos padrão (`temArranjoPadrao`), a classe `grade-painel--resumo` empilha Passivos e Bônus ao lado de Recursos no computador; com o cadeado aberto, ou depois que alguém arruma os painéis, valem os tamanhos reais. |
| `src/features/fichas/layoutFicha.ts` | Reducer do layout, mescla com o registro e trava automática. |
| `src/features/fichas/layout/` | Persistência do layout (UI.6): `useLayoutFicha`, sincronizador com cache Dexie e fila, acesso a `preferencias_layout`. |
| `src/features/fichas/widgets/registro.ts` | Registro dos painéis e das sub-abas. Fonte única de ids e tamanhos padrão. |
| `src/features/fichas/widgets/Painel*.tsx` | Um componente por painel. Recebem dados por props. |
| `src/features/fichas/CabecalhoFicha.tsx` | Cabeçalho: retrato, identidade, estandarte da facção, poder total, frascos e ajuste rápido (F16.4). O cheio rola com a página; ao sair da tela, `FichaCompleta` o troca pela faixa compacta fixa, em qualquer largura. Na faixa, o bloco tem 1 px e a margem guarda a altura cheia, para a página não pular. |
| `src/features/fichas/FichaCompleta.tsx` | Montagem da ficha e troca para a ficha de um familiar (F17.3): o mestre abre outra `FichaCompleta`, o jogador abre `FichaFamiliarLeitura`. |
| `src/features/fichas/AneisRecursos.tsx`, `AtalhoRecursos.tsx` e `useRecursosFicha.ts` | Frascos e ajuste rápido de Vida, Estamina e PM, com a leitura dos máximos (F17.3). Servem ao cabeçalho e aos cartões; `de` põe o nome do personagem nos rótulos quando há mais de um na tela. |
| `src/features/fichas/AnelRecurso.tsx` | O frasco com líquido (F16.6), a 86 px (129 px no cabeçalho a partir de 1280 px; 43 px na faixa compacta; 86 px com a gaveta Cálculos aberta, até 1647 px). O componente só passa `--nivel` (0 a 100); o CSS move o líquido, a onda e a marca do nível anterior, que é a mesma altura com atraso. O movimento mora num bloco só, fora do "reduzir movimento" e do modo sóbrio. O vidro é `src/ui/frascoArte.ts`, gerado por `python design/pixel/gera_frasco_ts.py src/ui/frascoArte.ts`: não edite à mão. As cores são `--pm`, `--vida-claro`, `--pm-claro` e os tons do frasco, em `tokens.css`. |
| `src/features/fichas/OrbitasEnergia.tsx`, `galaxia.ts` e `Energia.css` | O desenho da energia, em movimento (F16.5). O componente desenha tudo no ângulo de partida e só marca o planeta novo; o movimento mora num bloco só do CSS, fora do "reduzir movimento" e do modo sóbrio. `--volta` é o tempo de cada órbita, e `--sentido` vem da polaridade. O traço de luz só aparece em movimento: parado, o desenho não muda. As formas são `galaxiaArte.ts`, gerado por `design/energia/gera_galaxia.py`: não edite à mão. |
| `src/features/fichas/coresEnergia.ts` e `CoresEnergiaCampos.tsx` | As cores de energia do PC (F16.11) e do familiar (F17.10). Três cores guardadas em `ficha_sistema` (`cor_nucleo`, `cor_bracos` e `cor_brilho`, nulas = padrão) viram as 7 variáveis `--galaxia-*`, postas no `style` do desenho. `clarearParaDesenho` sobe a cor escura até 4,4:1 sobre o fundo, só no desenho. `PainelEnergia` passa `comCores` ao `BlocoEnergia` na ficha de PC e na de quem está ligado a alguém (`familiar`, em `PainelProps`). O NPC sem vínculo fica no padrão, com as cores guardadas. Na leitura do familiar, quem desenha é `EnergiaNpc` com `comGalaxia`. |
| `src/features/fichas/regras/` | As contas do Códice (F17.9, spec 5.11). Os números moram só em `tabelas.ts`; `calculo.ts` junta tudo em `montarVisaoCalculo`. Para mostrar o valor atual de um recurso, use `valorAtual`. |
| `src/features/fichas/cola.ts` e `Calculos.tsx` | A gaveta "Cálculos", só do mestre (F17.7). `cola.ts` monta o texto das regras e a conta da ficha; os números vêm de `regras/tabelas.ts`, nunca digitados. Regra ou tabela nova entra aqui também: `colaNumeros.test.tsx` falha se um número de `tabelas.ts` não aparecer na cola. `ColaDeMesa.tsx` é a seção "Consulta de mesa". |
| `src/ui/Parcela.tsx` | A pílula de origem (F17.11): ícone do tipo, valor com sinal e nome. Negativa, perde o ouro. `Parcelas` junta várias, com nome para o leitor de tela. |
| `src/features/fichas/regras/origens.ts`, `OrigensBonus.tsx` e `TabelaPassivos.tsx` | De onde veio cada valor (F17.11). `montarVisaoCalculo` devolve `parcelas` em cada atributo e campo; calculado + parcelas = total, antes do teto. Todo modificador novo entra como parcela. O tipo `familiar` vem da divisão de status (F17.10) e leva `deId`, de quem deu. Origem com nome nulo vira "de equipamento", sem a porcentagem. |
| `src/ui/Gaveta.tsx` com `modal={false}` | A página atrás continua em uso: rola, recebe cliques, e o Esc só fecha com o foco na gaveta. Quem abre reserva o espaço dela (veja `Calculos.css`). |
| `src/features/fichas/RegistrarReset.tsx` | Botão e diálogo de reset, no painel Recursos (F17.9). |
| `scripts/relatorio-codice.ts` e `supabase/conversoes/` | Antes e depois de cada ficha, a partir do backup do app, e a conversão única das bases (F17.9). |
| `src/features/fichas/DivisaoStatus.tsx` | Divisão de status na ficha do familiar (F17.10): os controles do mestre e a frase que o jogador lê. O CSS muda pela largura do painel (`@container`), porque a gaveta Cálculos aperta a ficha. |
| `src/features/fichas/OqueVinculoDa.tsx` | "O que este vínculo dá", no cartão da aba Familiares, e a tabela do bônus de afinidade. |
| `src/features/fichas/regras/divisao.ts`, `divisaoVinculo.ts` e `useMaximosDivisao.ts` | A conta do que é recebido, a frase e a gravação. O banco tira a porcentagem (`divisao_recebida`), mas não sabe o máximo de Vida, Estamina e PM: o app grava o de quem dá, sem o recebido, quando a ficha dele muda. |
| `src/features/fichas/Coracoes.tsx` | Afinidade de 1 a 10 em corações, com nome para o leitor de tela. |
| `src/features/fichas/familiares.ts` | Leitura e escrita dos vínculos (spec 5.14). Peça colunas explícitas em `personagens`: `select('*')` é recusado pelo banco. |
| `src/features/chat/` | Chat da mesa (F18.3). A mensagem leva `autor` (id do personagem ou `mestre`) e o nome, nunca o e-mail: `identidade.ts` diz quem é a pessoa do aparelho. `historico.ts` guarda 2 dias no Dexie; `conversa.ts` separa os dias e junta as mensagens seguidas; `IconeAutor.tsx` é o ícone de quem fala. `OuvinteChat.tsx` fica montado em toda aba: grava, apaga as vencidas e mostra o aviso na tela. |
| `src/features/notificacoes/` | Notificações (F18.1). `aparelho.ts` liga e desliga este aparelho; `preferencias.ts`, as chaves por assunto; `envio.ts` chama as funções do servidor; `destino.ts` abre a aba pedida pelo toque; `sessao.ts` e `ProximaSessao.tsx` são o cartão do jogador. Assunto novo: coluna em `preferencias_usuario`, linha em `preferencias.ts` e caso em `destinatarios_push`. O de familiar (F17.10) sai de `DialogoVinculo.tsx`, só quando o vínculo é com um PC; o app manda o id do familiar, e o banco diz os nomes (`aviso_de_familiar`) e quem recebe. O destino `familiares` abre a sub-aba da Ficha (`pedidoFamiliares`, de `App.tsx` a `FichaCompleta.tsx`). O lembrete (F18.2) não passa pelo app: o banco marca a hora (`refazer_lembrete_sessao`), e o agendador `lembrete-sessao` do `pg_cron` chama `notify-lembrete` a cada 15 minutos, se houver o que mandar. O campo do mestre é `src/features/guia/LembreteSessao.tsx`. |
| `supabase/functions/_shared/` | `textosPush.ts` tem as frases dos popups, usadas também pelo app na confirmação do mestre, e as contas de hora em Brasília; `push.ts` tem o envio comum a `notify-chat`, `notify-sessao`, `notify-lembrete` e `notify-familiar`; `chaves.ts` lê as chaves do projeto, as novas antes das antigas: função nova usa ele, e não `Deno.env` direto. |
| `src/features/texto/CampoMarkdown.tsx` | O campo de markdown do app (F16.9): "Editar" e "Visualizar", nunca os dois juntos. Abre em Visualizar com texto e em Editar vazio; quem limpa o campo sem sair da tela troca a `key` (veja `FormularioItem.tsx`). Todo markdown novo passa por ele: `CampoMarkdownLinks` tem "/" e "Inserir imagem" (Lore e Guia), `EditorTextoImagem` tem "/imagem" e a legenda editável (Anotações, entradas e Conhecimentos). Se o rótulo se repete na tela, passe `nome`. |
| `src/ui/Chave.tsx` | Chave de liga e desliga que vale na hora (F18.1). `parada` impede o uso sem sair do caminho do teclado: diga o motivo em `ajuda` ou `descritaPor`. |
| `Toast` de `src/ui/Estado.tsx` com `onAbrir` | O corpo inteiro vira botão, que abre e fecha o aviso (F18.3). Aceita `icone` e `className`. |
| `.shell--chat` em `src/ui/Shell.css` | No Chat, a tela tem a altura da janela e só a lista de mensagens rola. |
| `src/ui/DialogoConfirmacao.tsx` | Diálogo de confirmação. Com `formulario`, leva campos: o foco começa no primeiro, e o Enter confirma (F17.3). |
| `src/features/fichas/regras/` e `calculo.ts` | Cálculo da ficha. **Não mexer nesta fase.** |

Estilo: CSS do componente, ao lado dele. Não adicione estilo global novo em `app.css`.

## 5. Desvios conhecidos (a corrigir)

Estes itens existem no `develop` hoje e não estão de acordo com a spec. Corrija na tarefa indicada.

1. ~~**Sub-abas com emoji**~~ Corrigido na UI.4 (`feature/f13-4-correcoes-ficha`): `IconePixel` nas sub-abas e no cadeado.
2. ~~**Registro tem 11 painéis.**~~ Corrigido na UI.4: painel `caminhos` na sub-aba Habilidades.
3. **Selo de facção não existe no markup.** Há só as classes `cabecalho-ficha__faccao` em `CabecalhoFicha.css`. Nem o dado nem o JSX existem. Tarefa: UI.8.
4. ~~**Ícones de navegação** usam `icones-nav.svg`.~~ A barra já usa `IconePixel`; o arquivo saiu na UI.2 (`feature/f13-2-amostra`). Resta o botão de recolher a barra lateral, com SVG de contorno, sem ícone pixel equivalente.
5. ~~**Teste de tokens** lê o CSS com `fs`.~~ Conferido na UI.1 (`feature/f13-1-correcoes-tokens`): o `tsc` não reclama, porque `@types/node` vem pelas dependências. Fica como está.
6. ~~**Nome do app** ainda é "Campanha RPG".~~ Já é UniPolaris no `index.html` e no manifesto.
7. ~~**`tokens.css` não é importado no app.**~~ Corrigido na UI.1 (`feature/f13-1-correcoes-tokens`), por decisão do dono em 19/12/2026: `main.tsx` importa `tokens.css`, `app.css` usa só tokens e `src/ui/base.css` cuida dos campos nativos. CSS novo pode usar `var(--token)` sem reserva.

## 6. Como executar uma tarefa UI.x

1. Crie a branch `feature/f13-<n>-<nome-curto>` a partir da `develop` atualizada. Uma tarefa por branch, uma PR por tarefa.
2. Leia a spec, o critério "Pronto quando" da tarefa e este arquivo.
3. Rode os checks: `npm ci`, `npm run build`, `npm test`, `npm run test:e2e`. Se o ambiente não tiver acesso ao registro npm, diga isso e não marque a tarefa como concluída.
4. Não marque `[x]` em `plano/tarefas.md` antes de o dono validar. Registre `*Situação:*` descrevendo o que foi feito e o que falta validar.
5. Abra a PR para `develop`. Se a tarefa exige ação do dono (⚠), diga o que falta no corpo da PR.
6. Nunca rode `supabase db push` ou `supabase link`.

## 7. Checklist antes de mesclar uma tarefa UI.x

- [ ] Ícones e emblemas vêm de `IconePixel` e `pixelArte.ts`. Sem emoji e sem `icones-nav.svg` em tela nova.
- [ ] Cores vêm de tokens. Contraste de texto passa de 4,5:1.
- [ ] Nenhuma regra de produto, permissão ou cálculo mudou.
- [ ] Painel sem acesso não renderiza, nem como placeholder.
- [ ] Testes dos quatro casos de permissão, quando a tarefa tem permissão: mestre, jogador, NPC liberado e NPC não liberado.
- [ ] Tela de 390 px sem rolagem horizontal, com alvos de toque de 44 px.
- [ ] Layout persiste só como preferência, sem guardar dado.
