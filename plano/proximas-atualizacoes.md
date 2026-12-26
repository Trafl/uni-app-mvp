# Próximas atualizações do UniPolaris

Pedidos do dono em 21 e 22/12/2026, **revisados com as respostas dele (dez rodadas, a última em 22/12/2026)**. Este documento só anota e planeja: nada do app mudou. **Em 23/12/2026 o dono avisou que as regras dos cálculos automáticos estão sendo revisadas pelo mestre e que vem um documento com as correções: os itens 17 e 19 esperam por ele.** Cada item diz o que foi decidido, onde está no código hoje, como fazer, quando está pronto e o esforço.

- Pesquisa de interface e direção visual: [`design/pesquisa-ui-ux.md`](../design/pesquisa-ui-ux.md).
- Imagens que o dono mandou como referência: [`design/referencias/`](../design/referencias/).

**Esforço:** P = pequeno (até meio dia), M = médio (1 a 2 dias), G = grande (3 dias ou mais, ou mexe no banco e em várias telas).

**Numeração (as tarefas estão em `plano/tarefas.md` desde 23/12/2026):** os pedidos visuais continuam a F16 (Perfumaria da interface, última F16.2); os que mexem em dados abrem uma **F17. Conteúdo da ficha**; as notificações e o chat abrem uma **F18. Notificações e chat**.

## Resumo

| # | Item | Tarefa | Esforço | Mexe no banco? | Observação |
|---|---|---|---|---|---|
| 1 | Ícone do app (Sol e Lua juntos) | F16.3 | P a M | Não | O dono escolhe entre 3 rascunhos, dentro da tarefa |
| 2 | Aba de arquivados, marca de morto, desarquivar e apagar PC | F17.1 | M | Sim | Usa o diálogo do item 13 |
| 3 | Direção visual em pixel art | F16.4 | M a G | Não | Rascunho da Ficha aprovado pelo dono em 23/12/2026 (`design/modelos/`) |
| 4a | Energia em movimento | F16.5 | P a M | Não | |
| 4b | Cores de energia na galáxia do PC | F16.11 | M | Sim | |
| 5 | Vida, Estamina e PM como líquido, no anel | F16.6 | M | Não | |
| 6 | Cenas de fundo por aba e por era, e céu estrelado | F16.7 | M (+ arte) | Não | A arte vem do dono, pelo playbook de fundos |
| 7 | Enquadramento: dado "D4" e retrato | F16.8 | P | Não | |
| 8 | Markdown com Editar / Visualizar | F16.9 | M | Não | |
| 9 | Tirar o castelo e o planeta do cabeçalho | F16.10 | P | Não | |
| 10 | PC não vê a própria ameaça | F17.2 | P | Não | |
| 11 | Familiares (antes "Pets"): quem está ligado ao personagem | F17.3 | M a G | Sim | Depois do 12, do 13 e do 18. O familiar é um NPC com vínculo, sem tipo novo. Só o mestre edita a ficha dele |
| 12 | Campo Raça (texto livre) | F17.4 | P a M | Sim | Liberado: a F12.7, que mexia na importação, entrou em `develop` em 23/12 |
| 13 | Apagar itens e equipamentos | F17.5 | M | Sim | Cria o diálogo de confirmação |
| 14 | Notificações no celular: sessão marcada e lembrete | F18.1 e F18.2 | M + M | Sim | Novo (22/12). Separadas do chat |
| 15 | Chat com o nome do personagem, aviso na tela e histórico de 2 dias | F18.3 | P a M | Não | Novo (22/12) |
| 16 | Jogador não vê o próprio PC na aba Personagens | F17.6 | P | Não | Novo (22/12). Mesma lista do item 2 |
| 17 | Botão "Cálculos": a cola das contas da ficha | F17.7 | M | Não | Proposta aprovada em 22/12. Traz de volta a Cola de mesa, que sumiu da tela. **Espera o documento de correções das regras** |
| 18 | Busca e paginação em todas as listas e seletores de personagens | F17.8 | P a M | Não | Novo (22/12). Revisão pedida pelo dono |
| 19 | Corrigir duas regras: custo de Estamina das ações e PM da classe Mágica | F17.9 | P | Não | **Em espera (23/12):** o mestre está revisando as regras, e vem um documento com as correções. O item vale como mapa de onde cada regra mora |

## O que o dono decidiu

| # | Decisão |
|---|---|
| 1 | O ícone junta o Sol e a Lua do app: "aqui é UniPolaris". O caminho dos 3 rascunhos está aprovado. Em 23/12/2026 o dono escolheu o **Abraço**, com o Sol maior. |
| 2 | Arquivado e morto são a mesma coisa. O morto ainda aparece como vivo e confunde os jogadores: quer uma aba só de arquivados. O botão continua "Marcar como morto". A ficha de um morto ganha uma marca visual, como uma caveira. Ao arquivar, o mestre responde na hora se tira os itens. **Precisa existir a opção de desarquivar.** Ao apagar um arquivado, os itens voltam ao armazém. |
| 3 | Direção visual aprovada, em pixel art, viva e com artes, como o exemplo enviado. |
| 4 | Os planetas podem girar. A galáxia é o núcleo de energia do personagem. As cores são livres, até 3, podendo repetir; o sistema guarda o código de cada cor e a tela monta o desenho. A forma é a padrão. A polaridade diferente inverte o giro. Por enquanto a cor de energia fica no próprio PC; NPC e familiar ficam com as cores padrão. |
| 5 | Quer o líquido. Fica no anel por enquanto. |
| 6 | Fundos em pixel art, como o exemplo, que foi feito numa IA gratuita (Claude ou GPT). As cenas podem mudar com a era. |
| 8 | Padrão do Obsidian: um botão para editar e outro para visualizar. |
| 9 | A "lua" é o desenho que aparece ao lado dos anéis de Vida, Estamina e PM. |
| 11 | **A aba se chama "Familiares", não "Pets":** a palavra diz mais sobre a relação do PC com quem está ligado a ele. O dono gostou da leitura do familiar na temática do jogo. O familiar é outro ser, como outro NPC: tem vida, objetivos e atributos próprios. **Há um medidor de afinidade entre o personagem e o familiar,** porque nem sempre os dois se dão bem; o dono aprovou o medidor como proposto. **Um NPC pode ser ligado a outro personagem da mesma forma,** por exemplo por um pacto. **O familiar aparece nos links,** porque pode ser alguém que participa da Lore, como um dragão famoso. Só o mestre tem a lista de todos os familiares, e é ele quem liga. PC e NPC podem ter familiar, e mais de um. **Só o mestre altera a ficha do familiar** (revisto em 22/12/2026, por segurança): o jogador do PC ligado **lê a ficha** e usa **o atalho de Vida, Estamina e PM**, por causa da dinâmica da mesa, e só isso. **Os outros jogadores veem um familiar como veem qualquer NPC.** **Quem já é familiar não tem familiares.** O jogador continua ajustando a afinidade, que fica nas Relações do PC. O jogador vê os itens do familiar, mas só o mestre mexe neles. As Versões do familiar ficam só com o mestre. O familiar tem todos os atributos, energia, habilidades, nível, raça, retrato e ícone, e também itens, anotações e versões. O jogador vê os familiares numa aba "Familiares" no menu da ficha, com o atalho para descontar Vida, Estamina e PM. |
| 12 | Raça é texto livre. |
| 13 | O jogador pode ativar, inativar ou apagar o próprio item. Quando ele apaga, o item vai para o armazém, e ele pode pegar de volta. O mestre não precisa de aviso. |
| 14 | Notificações de popup no celular, **separadas do chat** (são coisas diferentes). O guia de aventura é só do mestre. O mestre **escolhe** se avisa ou não os jogadores de uma sessão; quem é avisado recebe o título da sessão (o título do guia), a data e a hora, e nada do conteúdo. **A data do guia passa a ser opcional.** Lembrete automático antes da hora marcada, **no tempo que o mestre escolher para cada sessão**, em número de horas (6, se ele não mexer; decisão de 25/12/2026, antes era fixo em 6 horas). Cartão "Próxima sessão" no app: pode ser. Em Sistema, cada usuário configura quais notificações quer receber. |
| 15 | O chat mostra o **nome do personagem** de cada jogador, no lugar do e-mail, e o mestre aparece como "Mestre". As mensagens guardadas no aparelho são apagadas depois de **2 dias**, para não ocupar a memória do celular. O dono perguntou se o chat também pode ter notificação de popup, e se dá para resolver pela CLI do Supabase. |
| 16 | O jogador não deve ver o próprio personagem na aba Personagens. |
| 17 | Um botão na ficha que explica todos os cálculos automáticos, para o mestre ter uma cola e uma noção ao criar um personagem ou NPC. **Proposta aprovada em 22/12/2026.** Das três regras em dúvida, o dono respondeu duas (linha 19); na terceira, a dos níveis depois de um reset, falta confirmar o número. |
| 18 | Revisar as listas de NPCs e os lugares onde se liga um personagem a outro, e ver se todos têm barra de busca e paginação. **A aba Contas ganha a lista das contas cadastradas.** |
| 19 | **Custo de Estamina das ações: vale a ficha V2, 100, 140 e 90.** **PM da classe Mágica: 4 por nível, contando o primeiro.** Sobre os níveis depois de um reset, o dono indicou que a Estamina e o PM deveriam contar os de todos os ciclos, como a Vida. **Em 23/12/2026 o dono avisou que o mestre está revisando as regras dos cálculos automáticos e que vai acrescentar um documento com as correções;** as regras deste plano esperam esse documento. |

## Suposições adotadas (corrija se alguma estiver errada)

Pontos que o dono não respondeu; o plano segue com a opção mais simples.

- **2:** a aba se chama "Arquivados". Ao desarquivar, os itens que voltaram ao armazém não retornam sozinhos; o mestre entrega de novo.
- **5:** as cores continuam (Vida vermelha, Estamina dourada, PM azul).
- **6:** a lista de cenas por aba do item 6 vale como ponto de partida. A era medieval vem primeiro; enquanto a cósmica não tiver a sua cena, usa a da medieval.
- **7:** o retrato é centralizado no rosto automaticamente, sem tela de recorte.
- **8:** o campo abre em Visualizar quando já tem texto e em Editar quando está vazio.
- **9:** o desenho sai nas duas eras (o castelo da medieval e o planeta com anel da cósmica).
- **10:** some só o nível e a cor de ameaça do próprio PC; o número "Poder total" continua.
- **11:** o familiar é um NPC com vínculo, e não um tipo novo de personagem (o motivo está no item). Só o mestre cria, liga, desfaz e apaga. Só NPC pode ser ligado, a um PC ou a outro NPC, a um só por vez. O medidor é um só, de 1 a 10, e o mestre é avisado quando o jogador muda. O jogador do PC ligado lê tudo da ficha do familiar, menos as Notas do mestre. O atalho só funciona com o PC vivo. Se o PC morre, o familiar continua ligado a ele, só para leitura; se o PC é apagado, o familiar volta a ser um NPC comum. O familiar não fala no chat. A aba "Familiares" da ficha só aparece quando o personagem tem familiar.
- **12:** Raça vale para PC, NPC e familiar, aparece como pílula ao lado da Classe e não dá bônus.
- **13:** o mestre apaga de vez no armazém; um equipamento ativo pode ser apagado direto, com aviso de que os efeitos deixam de valer.
- **14:** o guia ganha um campo de hora, também opcional. O lembrete só sai para a sessão que o mestre escolheu avisar. As preferências valem por usuário; ligar o recebimento é por aparelho, e começa desligado, porque depende da permissão do celular. As chaves de cada assunto começam ligadas, e cada um desliga o que não quer. O mestre não recebe os avisos de sessão.
- **15:** a notificação do chat diz quem enviou, sem o texto da mensagem. Quem não tem personagem vivo aparece com o nome do último personagem. Os 2 dias contam da hora em que a mensagem foi enviada. Na atualização, as mensagens antigas, que só têm o e-mail, são apagadas de uma vez.
- **16:** vale só para a lista de Personagens. O PC morto do próprio jogador continua na aba Arquivados, que é onde ele revê a ficha antiga.
- **17:** só o mestre vê o botão, em toda ficha (PC, NPC e, depois, familiar). A cola mostra a regra como está no código hoje.
- **18:** a busca continua por nome, com 20 por página. Na lista de relações da ficha, o campo de busca só aparece com mais de 8 relações. A lista da aba Contas mostra o e-mail de cada conta e busca por ele.
- **19:** o PM atual de quem tem valor gravado não muda sozinho. A ação puramente mágica continua custando 0. Se os níveis de todos os ciclos passarem a contar, o primeiro nível do PM da classe Mágica conta uma vez só, e não uma vez por ciclo.

## Ordem sugerida

1. **Rápidos:** 7 (dado e retrato), 10 (ameaça), 16 (próprio PC fora da lista), 9 (tirar castelo e planeta), 1 (ícone).
2. **Dados:** 13 (cria o diálogo de confirmação, que o 2 e o 11 também usam), 2 (arquivados), 12 (raça; a F12.7 já entrou em `develop`).
3. **Notificações e chat:** 15 (nome do personagem no chat; é pequeno e independente) e 14, depois do ícone (o ícone aparece na notificação, e no iPhone a notificação só funciona com o app instalado).
4. **Visual:** 8 (markdown), 5 (líquido), 4a (energia em movimento), 3 e 6 (rascunho da Ficha, céu, cenas).
5. **Grandes:** 4b (cores de energia) e 11 (familiares, depois do 12, do 13 e do 18).
6. **Independente:** 18 (busca e paginação), a qualquer momento antes do 11, que usa o seletor com busca.
7. **Em espera:** 19 (regras de cálculo) e 17 (cola de cálculos), até chegar o documento de correções do mestre. O 19 vem antes do 17, para a cola já nascer com os números certos.

---

## 1. Ícone do app no celular (PWA)

**Decidido:** o ícone junta o Sol e a Lua que o app já tem.

**Onde está hoje:**
- `vite.config.ts:7-31`: o manifesto declara `icon-192.png`, `icon-512.png` (usado duas vezes, como `any` e como `maskable`) e `icon.svg`. `theme_color #1f2937` e `background_color #111827` são cinzas antigos.
- `index.html:6-10`: `theme-color` cinza, `link rel=icon` para `/icon.svg`, `apple-touch-icon` para `/icon-192.png`.
- `public/icon-192.png`, `icon-512.png`, `icon.svg`: placeholders (quadrado cinza).
- `public/push-sw.js:14-15`: as notificações usam `icon-192.png`.
- **O Sol e a Lua já existem em pixel art:** `sol` e `lua` em `src/ui/pixelArte.ts` (grade de 48), gerados por `design/pixel/gera_icones_v2.py`, e aparecem como "Lunares" e "Solares" na navegação (`src/ui/Shell.tsx:142-155`; print em `design/referencias/2026-12-21-sol-e-lua-na-navegacao.png`).

**Como fazer:** a arte sai por script, sem depender de gerador de imagem.
- Novo `design/pixel/gera_icone_app.py`, com as mesmas primitivas e famílias de cor do `gera_icones_v2.py`. Ele gera uma página de rascunho com 3 composições para o dono escolher:
  - **Abraço:** a Lua crescente violeta abraçando o Sol dourado, com a estrela polar (4 pontas) no alto.
  - **Eclipse:** o disco do Sol com a Lua passando na frente, coroa de raios em volta.
  - **Metades:** um disco só, metade Sol com raios, metade Lua, dividido na diagonal.
- Depois da escolha, o mesmo script exporta: PNG 192 e 512 (`any`), PNG 512 **maskable separado** (desenho dentro do círculo central de 80%, fundo cheio), `apple-touch-icon` 180 opaco, favicon SVG e 32 px, e um badge de 96 px de uma cor só para o push.
- `theme_color` e `background_color` passam para o fundo do app (`--noite-950`, `#0C0A1D`).

**Pronto quando:** o app instalado no Android e no iPhone mostra o ícone novo, sem corte; a aba do navegador e a notificação também. É preciso reinstalar o app: os dois sistemas guardam o ícone antigo.

**Esforço:** P a M.

**Falta decidir:** nada. Em 23/12/2026 o dono escolheu o **Abraço**, com o Sol maior, e a F16.3 foi feita. Falta só conferir no aparelho.

---

## 2. Aba de arquivados, marca de morto, desarquivar e apagar PC

**Decidido:** arquivado e morto são o mesmo estado. Os arquivados ficam numa aba só deles. O botão continua "Marcar como morto". A ficha de um morto ganha uma marca visual, como uma caveira. Ao marcar a morte, o mestre responde na hora se tira os itens. O mestre pode desarquivar. Ao apagar um arquivado, os itens voltam ao armazém.

**Onde está hoje:**
- **Por que o morto parece vivo (lado do jogador):** `listarPcsJogador` (`src/features/fichas/npcsJogador.ts:83-92`) busca todos os PCs e nem lê o campo `ativo`. `AbaPersonagensJogador.tsx:84-94` mostra todos na mesma lista "Jogadores", sem marca. Ao abrir, `FichaPcLiberada.tsx:87-96` também não diz que a ficha é de um morto.
- **Lado do mestre:** `AbaFichasMestre.tsx:198-211` mostra "Fichas ativas" e "Fichas arquivadas" na mesma página, uma embaixo da outra. A única ação é "Marcar como morto" (`:76-87`), com a caixa cinza do sistema.
- **A pergunta dos itens já existe, mas não na hora:** `marcar_morte_pc` (`supabase/migrations/20261212100500_funcoes_operacao.sql:54-76`) arquiva e abre uma pendência em `pendencias_mestre`. `decidir_pendencia_itens` (`:80-100`) aceita `retirar` (voltam ao armazém) ou `deixar`. Só que a tela ignora o retorno (`AbaFichasMestre.tsx:81`), e a pergunta aparece depois, numa lista na tela inicial do mestre (`auth/TelaCadastroJogadores.tsx:165-195`).
- **Desarquivar não existe na interface.** No banco, só o mestre muda o campo `ativo` (gatilho `proteger_campos_pc`, `20261212100200_triggers.sql:99-110`), e cada jogador só pode ter um PC ativo (`pc_ativo_unico`, `20261212100000_tipos_tabelas.sql:89`).
- **Apagar PC não existe na interface.** O banco deixa o mestre apagar (`personagens_apagar`, `20261212100300_rls.sql:83-84`), mas falha se o PC tiver itens: `itens.personagem_id` é `on delete restrict` (`tipos_tabelas.sql:158`). As outras 19 tabelas ligadas ao personagem apagam junto (`on delete cascade`).
- A ficha arquivada é legível por todos os jogadores, inteira (`20261217091000_ficha_arquivada.sql`). Isso continua.

**Como fazer:**
- **Marca de morto:** ícone novo `caveira` em pixel art (`src/ui/pixelArte.ts`, gerado por `design/pixel/gera_icones_v2.py`; nada de emoji). Ele aparece, sempre com a palavra "Morto" ao lado:
  - no cabeçalho da ficha, como selo, com o retrato esmaecido e sem cor;
  - em cada linha da aba Arquivados, do jogador e do mestre;
  - nas Relações, que já sabem se o alvo está ativo (`relacoes.ts:44-59`).
- **Jogador:** terceira pílula **"Arquivados"** em `AbaPersonagensJogador`; "Jogadores" passa a mostrar só os vivos.
- **Mestre:** pílulas **"Ativas | Arquivadas"** em `AbaFichasMestre`, no lugar das duas listas empilhadas.
- **"Marcar como morto" com a pergunta na hora:** o diálogo de confirmação (item 13) mostra quantos itens o PC tem e três saídas: "Marcar como morto e devolver os itens ao armazém", "Marcar como morto e deixar os itens na ficha", "Cancelar". Uma RPC nova faz as duas coisas de uma vez (se o app fechar no meio, não sobra pendência). A lista de pendências da tela inicial continua para os casos antigos.
- **Desarquivar (só na aba Arquivadas):** RPC `desarquivar_pc(personagem)`, só para o mestre. A ficha volta para as ativas, a caveira some e o jogador volta a editar. Se o jogador já tiver outro PC ativo, a ação é recusada com a explicação ("Fulano já tem um PC ativo; marque-o como morto antes"). A confirmação avisa que os itens devolvidos ao armazém não voltam sozinhos.
- **Apagar (só na aba Arquivadas):** RPC `apagar_pc(personagem)`: só o mestre, só PC arquivado; devolve os itens ao armazém (`personagem_id = null`) e apaga o personagem. Os familiares dele ficam sem vínculo e voltam a ser NPCs comuns (item 11). Confirmação forte: digitar o nome do PC, com o aviso de que não tem volta.
- A decisão 86 da spec ("o certo é arquivar") ganha o complemento: apagar só a partir dos arquivados.
- Testes SQL (`supabase/tests`): jogador não marca morte, não desarquiva nem apaga; desarquivar com outro PC ativo falha; apagar PC ativo falha; apagar devolve os itens. E2E: marcar morte com cada resposta dos itens; o jogador vê o PC só em "Arquivados", com a caveira; desarquivar devolve o PC às ativas; apagar some das duas listas.

**Pronto quando:** um PC morto não aparece mais junto dos vivos para ninguém e é reconhecido de relance pela caveira; o mestre responde sobre os itens no próprio ato; desarquivar devolve a ficha ao jogador; apagar um arquivado devolve os itens ao armazém.

**Esforço:** M (uma migração com 3 RPCs, um ícone, 3 telas, testes).

**Modelo (24/12/2026):** `design/modelos/arquivados.html` mostra Personagens como o jogador vê (as três pílulas, a lista dos arquivados com a marca de morto, a ficha de um morto e a marca nas Relações), e `design/modelos/arquivados-mestre.html`, as fichas de PC do mestre ("Ativas | Arquivadas" e os diálogos de marcar como morto, desarquivar e apagar). Aprovados pelo dono em 24/12/2026.

**Escolhas do modelo, aprovadas com ele:**
- **A linha de um morto não leva o brasão de ameaça,** nem nas listas nem nas Relações: as caveiras do brasão se confundiriam com a caveira de morto.
- **"Desarquivar" e "Apagar" ficam na linha das Arquivadas** e também dentro da ficha do morto. "Marcar como morto" continua só dentro da ficha aberta, onde já está hoje.
- **A recusa de desarquivar aparece antes da confirmação:** se o jogador já tem um PC ativo, o app abre "Não dá para desarquivar Fulano", diz qual é o PC ativo e não oferece o botão de confirmar.
- **Uma busca só para as duas abas do mestre:** o que foi digitado continua ao trocar de aba, e quando não acha nada de um lado a lista diz quantos há do outro.
- **Apagar digitando o nome:** maiúsculas e espaços a mais não atrapalham. O botão "Apagar de vez" fica apagado até o nome conferir, e tocar nele antes explica o que falta.
- **Sem itens, "Marcar como morto" não pergunta nada:** o diálogo tem só "Marcar como morto" e "Cancelar".
- **Segundo nível de abas** em trilho lilás, para não disputar com as pílulas douradas de PCs, NPCs, Familiares e Contas.

---

## 3. Direção visual em pixel art

**Decidido:** a direção "observatório estelar" da pesquisa está aprovada, em pixel art, viva e com artes, como o exemplo (`design/referencias/2026-12-21-exemplo-pixel-art.jpg`).

**O que o exemplo tem que o app não tem** (análise completa na pesquisa, seção 7):
- Arte de verdade nas bordas da tela: faixa de céu no alto com a Lua crescente e o Sol nascendo atrás de um castelo, nuvens violeta nos cantos, um baú brilhando ao lado do formulário de itens. O centro fica calmo, para o texto.
- Moldura dourada fina com filigrana nos cantos, em todo painel.
- A estrela dourada de 4 pontas como marca de título de seção e de botão principal.
- Botões em pílula violeta com borda dourada; campos com borda dourada fina.
- Estandarte com o emblema da facção no cabeçalho da ficha.

**Onde está hoje:**
- Tokens: `src/ui/tokens.css` (paleta Sol e Lua `:3-16`, ornamentos por era `:100-113`, moldura, céu e nebulosa `:115-134`, modo sóbrio `:143-155`).
- Molduras e filetes por era: `src/ui/eras.css`, gerado por `design/pixel/gera_eras.py` (não se edita à mão).
- Componentes de `src/ui`: Abas, Secao (joias nos cantos em `Secao.css:36-70`), Gaveta, MenuAcoes, Estado/Toast, Shell, IconePixel.
- O céu (`src/ui/Shell.css:4-12`) são 5 pontinhos repetidos a cada 300 × 220 px: é o que mais dá o ar "artificial".
- Cerca de 190 cores fixas fora dos tokens (`Estado.css` 61, `Abas.css` 30, `CabecalhoFicha.css` 27, `Secao.css` 26, `Gaveta.css` 23, `GradePainel.css` 20).
- `src/app.css` (2044 linhas) é legado e não recebe estilo novo (regra da F13).

**Como fazer, em passos pequenos:**
1. **Rascunho da Ficha a 390 px e no desktop** (`design/`, em HTML, como os outros rascunhos), com a moldura nova, a estrela nos títulos, os botões e uma cena de fundo. O dono aprova antes de espalhar. **Aprovado em 23/12/2026:** `design/modelos/ficha.html`, sem cena no alto (só o céu), com as peças de `design/modelos/pecas.html`.
2. Cores fixas viram tokens, um componente de `src/ui` por vez.
3. Moldura com filigrana: evolui o pacote de era no `gera_eras.py`.
4. Ícone novo `estrela-polar` em `pixelArte.ts` (via `gera_icones_v2.py`) nos títulos de `Secao` e nos botões principais.
5. Céu e cenas: item 6.

O modo sóbrio continua desligando ornamentos e movimento.

**Pronto quando:** a Ficha aprovada no rascunho está igual no app a 390 px, com contraste de 4,5:1 no texto e sem rolagem lateral; depois, tela por tela.

**Esforço:** M (rascunho e Ficha) a G (todas as telas).

**Falta decidir:** nada para começar; o rascunho é o ponto de aprovação.

---

## 4a. Aba Energia em movimento

**Decidido:** os planetas podem girar; o desenho deve ficar mais vivo. (Isso muda a decisão da F16.1, que deixava órbitas e planetas parados.)

**Onde está hoje:**
- `src/features/fichas/OrbitasEnergia.tsx`: SVG (viewBox 170), 5 órbitas (`RAIOS` em `:14-17`); o nível acende órbitas e põe planetas em ângulos fixos.
- A galáxia por trás cresce com a categoria (`galaxia.ts`, formas em `galaxiaArte.ts`).
- Animação (`Energia.css:136-153`): só a galáxia gira, uma volta a cada 240 s, quase imperceptível; as faíscas do estágio S piscam. Para com "reduzir movimento"; some no modo sóbrio.

**Como fazer:** só CSS, sem lib.
- Cada planeta num grupo que gira em volta do centro, com período próprio: os de dentro mais rápidos (ex.: 20, 32, 48, 70 e 100 s). O ponto de partida é o ângulo de hoje, então o desenho parado continua igual.
- Galáxia mais rápida (60 a 90 s por volta) e núcleo "respirando" (brilho que sobe e desce devagar).
- Órbita acesa com um traço de luz correndo, bem discreto.
- Ao subir o nível, o planeta novo entra com um brilho curto.
- Parado com "reduzir movimento" e no modo sóbrio; o navegador já pausa animação CSS fora da tela.

**Pronto quando:** os planetas e a galáxia se movem na ficha; com "reduzir movimento" o desenho é idêntico ao de hoje; o texto acessível não muda; 390 px sem rolagem; o E2E `energiaGalaxia.spec.ts` continua passando.

**Esforço:** P a M.

**Falta decidir:** nada. A velocidade fica "visível mas calma" e se ajusta com o dono vendo.

**Modelo, aprovado pelo dono em 26/12/2026:** `design/modelos/energia.html`, com os tempos do exemplo acima (20, 32, 48, 70 e 100 s por volta), a galáxia em 75 s por volta e o núcleo respirando a cada 5 s. Com a aprovação, esses tempos são a referência da implementação.

---

## 4b. Cores de energia: a galáxia como núcleo do personagem

**Decidido:** a galáxia é o núcleo de energia do personagem. As cores são livres, até 3, e podem se repetir. O sistema guarda o código de cada cor e a tela monta o desenho. A forma é a padrão. A polaridade diferente inverte o giro. Por enquanto a cor de energia fica no próprio PC.

**Onde está hoje:**
- Não existe cor de energia nos dados. `ficha_sistema` tem `nivel_energetico`, `categoria_energia` e `polaridade` (`supabase/migrations/20261216091000_ficha_sistema_bonus.sql:16-21`).
- As cores da galáxia já são 7 variáveis CSS (`src/features/fichas/Energia.css:17-23`: centro, meio, borda, ponta, halo e duas de estrelas), trocadas hoje pela polaridade (`:27-45`). Pôr a cor do personagem é preencher essas variáveis.
- As formas (braços, estrelas) são fixas, em `galaxiaArte.ts`. Elas não mudam.

**Como fazer:**
- **Banco:** três campos de cor em `ficha_sistema`, cada um com o código da cor (hexadecimal, como `#8B6CFF`), conferido pelo banco. Vazios = galáxia de hoje.
- **O que cada cor pinta:** a 1ª é o **núcleo** (centro e meio), a 2ª são os **braços** (borda e pontas), a 3ª é o **brilho** (halo e estrelas). Repetir a mesma cor nas três dá uma galáxia de um tom só. Os tons intermediários a tela calcula.
- **Tela:** no painel de Energia da ficha de PC, três seletores de cor, com o desenho mudando ao vivo, atalhos com as cores do app e um botão "Voltar ao padrão".
- **Para a galáxia nunca sumir:** o código escolhido é guardado como está. Se a cor for escura demais para o fundo, a tela clareia **só no desenho**, e a prévia já mostra assim.
- **Polaridade:** com cores próprias, ela muda só o sentido do giro (positiva no horário, negativa no anti-horário, como hoje). Sem cores próprias, continua pintando como hoje.
- **Regra do jogo igual:** a categoria continua dizendo o quanto a galáxia está completa (D a S), e o nível continua acendendo órbitas.
- **Quem edita e quem vê:** quem pode editar a ficha (`pode_editar_ficha`); quem pode ler a ficha vê as cores (mesma regra de `sistema_ler`). Só a ficha de PC mostra os seletores.
- **Versões e backup:** entram sozinhos (`salvar_versao` grava a linha inteira); `restaurar_versao` só aplica as cores se a versão tiver os campos, como foi feito com a facção (`20261224000000_faccao_ficha.sql`). A importação não muda.
- Testes: as 3 cores viram as 7 variáveis; cor escura é clareada no desenho; campos vazios dão o desenho de hoje; a polaridade inverte o giro e não a cor; some no modo sóbrio; o texto acessível não muda.

**Pronto quando:** o dono de um PC escolhe até 3 cores e a galáxia muda na hora; a escolha fica guardada e volta ao reabrir; dois PCs com cores diferentes têm galáxias diferentes; nenhuma escolha deixa a galáxia invisível.

**Esforço:** M (uma migração, seletores, testes).

**Modelo, aprovado pelo dono em 26/12/2026:** os seletores, os atalhos (Sol, Lua, Vida e Mar) e o "Voltar ao padrão" estão em `design/modelos/energia.html`, no mesmo painel da energia em movimento. No modelo, a conta que clareia a cor escura é só um exemplo: a definitiva é da implementação.

---

## 5. Vida, Estamina e PM como líquido, no anel

**Decidido:** líquido, mantendo os anéis.

**Onde está hoje:**
- `src/features/fichas/AnelRecurso.tsx`: círculo SVG com `stroke-dasharray` (raio 36), `role="progressbar"`, a porcentagem escrita no meio. Usado em `CabecalhoFicha.tsx:163-175`.
- CSS em `CabecalhoFicha.css:164-240`: Vida `--vida`, Estamina `--sol-500`, **PM com azul fixo** (`#74A8FF`/`#9EC3FF`, fora dos tokens), trilho `#2A2552`. Celular `:368-385`, compacto `:411-450`, reduzir movimento `:537-543`.
- A Estamina pode ficar negativa (regra do banco).

**Como fazer:** cada anel vira um frasco redondo.
- O interior do círculo enche de líquido até a porcentagem, recortado por `clipPath`. A borda fina continua, como o vidro.
- Duas ondas SVG no topo do líquido, em velocidades diferentes, andando só com `transform` (barato no celular). A onda pode ter degraus de 2 px, para combinar com o pixel art.
- Quando o valor muda, o nível sobe ou desce com uma transição suave, e uma **marca mais clara do nível anterior** desce atrasada, mostrando quanto se perdeu.
- A porcentagem continua no meio, com contorno escuro para ler sobre o líquido.
- Estamina negativa: frasco vazio com a borda em alerta.
- Token novo `--pm`, para tirar o azul fixo.
- Com "reduzir movimento" e no modo sóbrio: sem onda, o nível muda sem transição.
- `role="progressbar"` e os `aria-*` ficam iguais (os testes E2E usam o nome acessível).

**Pronto quando:** os três anéis mostram o líquido no nível certo (0%, 50%, 100% e acima do máximo conferidos), a onda se move, parada com "reduzir movimento"; cabe a 390 px e no modo compacto; leitor de tela lê o mesmo de hoje.

**Esforço:** M.

**Falta decidir:** nada. A marca do nível anterior entra por padrão; se incomodar, sai.

---

## 6. Cenas de fundo por aba e por era, e céu estrelado

**Decidido:** fundos em pixel art, vivos e com artes, como o exemplo. O exemplo foi feito numa IA gratuita (Claude ou GPT). As cenas podem mudar com a era.

**Onde está hoje:**
- Um fundo só para tudo: o céu do `.shell` (`src/ui/Shell.css:4-12`) e o brilho do `body` (`src/app.css:13-20`). `FichaCompleta` é transparente (`FichaCompleta.css:7`).
- Destinos em `src/ui/destinos.ts` (rótulos em `Shell.tsx:19-32`). Jogador: ficha, itens, conhecimentos, chat, relações, anotações, personagens, sistema. Mestre: fichas, lore, chat, guia, armazém, sistema.
- O `Shell` já recebe `destinoAtual` (`Shell.tsx:137,166,211,221`), e a era já está em `data-era` na página (`src/features/aparencia/aparencia.ts`).

**Como fazer:** três camadas, da mais funda para a mais próxima.
1. **Céu (global, gerado por script, animado):** degradê violeta, 3 camadas de estrelas (muitas pequenas e frias ao fundo, poucas grandes e quentes na frente) que não repetem em grade, algumas cintilando, e uma nebulosa difusa. Substitui os 5 pontinhos.
2. **Cena da aba (arte em pixel):** como no exemplo, a arte fica **nas bordas**. Uma faixa no alto, atrás do título da aba, e uma peça de canto. No celular a 390 px quase não sobra margem, então a cena aparece na faixa do alto (uns 100 a 130 px) e, bem fraca, no fim da página. No tablet e no desktop a peça de canto aparece inteira.
3. **Nuvens** violeta nos cantos, passando devagar (opcional).

Os painéis ficam por cima, quase opacos, para o texto manter 4,5:1.

**Cena por aba e por era:** cada cena é escolhida pelo par aba + era. Enquanto uma era não tiver a sua cena, usa a da outra.

**De onde vem a arte:** o dono gera as cenas na mesma IA gratuita do exemplo, seguindo um playbook, e um script deixa cada uma pronta para o app.
- **Playbook de fundos** (`design/fundos/playbook-fundos.md`, no molde do `public/playbook-imagens.md`): estilo, paleta do app, tamanho, onde a arte pode ficar (bordas) e onde não pode (centro), e um pedido pronto por aba e por era. Uma cena por pedido, para caber no limite diário das IAs gratuitas.
- **Sem transparência:** essas IAs costumam entregar a imagem com fundo cheio. O playbook pede a arte sobre a cor exata do fundo do app (`#0C0A1D`), e o script esfuma as bordas para a cena se misturar ao céu.
- **Script de ajuste:** reduz para a grade de pixel, limita às cores da paleta do app e exporta em WebP leve. Resolve o caso de a IA não fazer pixel art de verdade (o exemplo, visto de perto, tem pixels irregulares e letras borradas).
- Pelo aspecto, o exemplo veio de um gerador de imagem. Para peças simples (estandartes, constelações, silhuetas), desenho por código também serve, como os ícones do app.
- Os pacotes CC0 da pesquisa (seção 5) são alternativa para objetos soltos.

**Peso e desempenho:** cada cena com até 60 KB, carregada só quando a aba abre, fora do carregamento inicial (o LCP da ficha já está perto do limite de 2,5 s), e guardada no cache do service worker. Troca de aba com um fade curto. Modo sóbrio: fundo liso.

**Cenas sugeridas** (ponto de partida; ajusta-se ao escrever o playbook):

| Aba | Era medieval | Era cósmica |
|---|---|---|
| Ficha | Só o céu. Decisão do dono em 23/12/2026: ele não gostou do castelo com o Sol e a Lua, visto no modelo | Só o céu |
| Itens e Armazém | Baú aberto brilhando, cristais e velas; no Armazém, sala com armaduras e baús | Compartimento de carga com caixas luminosas e trajes |
| Conhecimentos | Estante e luneta | Observatório com telescópio |
| Chat | Fogueira sob as estrelas | Mesa de comunicação com hologramas |
| Relações | Constelação ligando estrelas | A mesma |
| Anotações | Escrivaninha com pena, mapa e vela | Diário de bordo iluminado |
| Personagens | Estandartes do Sol e da Lua | Os mesmos |
| Lore e Guia (mestre) | Mapa antigo e globo | Mapa estelar |
| Sistema | Só o céu | Só o céu |

**Ordem da arte:** primeiro Itens na era medieval (a do exemplo), para validar o caminho inteiro; a Ficha não tem cena, fica só com o céu (decisão do dono); depois as outras abas; por fim o conjunto da era cósmica.

**Pronto quando:** o céu novo não mostra padrão repetido; as abas com cena pronta mostram a cena certa para a era escolhida, a 390 px e no desktop; o texto passa no contraste sobre o pior trecho; o E2E de desempenho continua passando.

**Esforço:** M no código (céu, estrutura por aba e por era, playbook, script de ajuste). A arte entra aos poucos, conforme o dono gera.

**Céu escolhido (23/12/2026):** entre as opções de `design/modelos/ceu.html`, o dono escolheu a mais viva: nuvens de luz em pixel (a nebulosa), três camadas de estrelas, duas delas piscando, e uma estrela cadente de vez em quando. É a referência do céu da F16.7, e os modelos já usam esse céu.

**Modelo da cena (23/12/2026):** `design/modelos/itens.html` mostra a faixa do alto (124 px no celular, 196 px no computador) e a peça de canto, com um desenho de marcação no lugar da arte. **Aprovado pelo dono em 23/12/2026;** a arte de verdade ainda vem da IA.

---

## 7. Enquadramento: dado "D4" cortado e retrato torto

Sem decisão pendente. São dois defeitos de CSS.

**Dado cortado:**
- É um `<select>` em `src/features/fichas/EditorAtributos.tsx:139-153`.
- O card tem duas colunas e o Dado divide a linha com Sacrifício (`Atributos.css:51-56`, `:73-80`); a grade usa `minmax(132px, …)` (`:46-50`), então cada coluna fica com uns 50 px.
- O select herda `padding: 8px 12px` de `src/ui/base.css:4-10`, mais a seta nativa. Sobram poucos pixels para o texto.
- **Correção:** espaçamento lateral menor só nesse select e seta própria pequena (`appearance: none`), ou o Dado numa linha inteira. Conferir "D100" também.

**Retrato torto:**
- `ImagemFichaOuPadrao.tsx:35-37` põe a classe `imagem-ficha imagem-ficha--retrato` no próprio `<img>`.
- A regra `object-fit: cover` está em `.imagem-ficha img` (`src/app.css:989-993`), que só vale para um `img` **dentro** de `.imagem-ficha`. No retrato ela não se aplica e a foto **estica**.
- `CabecalhoFicha.css:41-45` força `aspect-ratio: 1` e `width: 100%`, o que deforma toda foto que não é quadrada.
- `.imagem-ficha` é `display: inline-grid` (`app.css:970`): sobra a folga da linha de texto e o retrato sai do centro do círculo.
- **Correção:** `object-fit: cover`, `object-position: center 25%` (o rosto fica no terço de cima) e `display: block` no seletor certo.

**Pronto quando:** "D4" a "D100" aparecem inteiros a 390 px; fotos em pé, deitadas e quadradas aparecem sem esticar e centradas no círculo.

**Esforço:** P.

---

## 8. Markdown num campo só, com Editar / Visualizar

**Decidido:** padrão do Obsidian: um campo só, com um botão para editar e outro para visualizar.

**Onde está hoje:** Lore e Guia **já fazem exatamente isso**, com o mesmo código repetido nas duas telas. Os outros campos usam padrões diferentes.

| Padrão | Onde | O que muda |
|---|---|---|
| Editar / Visualizar (o padrão escolhido) | Lore (`lore/AbaLoreMestre.tsx:1047-1075`), Guia (`guia/AbaGuiaMestre.tsx:488-515`) | Só passam a usar o componente único |
| Caixa de texto com "Prévia" sempre embaixo | `texto/EditorTextoImagem.tsx:329` e `:413-419` (Anotações em `EditorTextos.tsx:96`, entradas das seções em `EditorSecoes.tsx:454`, Conhecimentos em `AbaConhecimentosFicha.tsx:379`); textos antigos (`EditorTextos.tsx:109-121`); efeito de maestria (`EditorMaestrias.tsx:192-202`); efeito de perícia (`EditorPericias.tsx:136-146`); notas do mestre (`EditorNotasMestre.tsx:56-71`) | A prévia fixa sai; entram os dois botões |
| Leitura numa tela e edição em outra | Conhecimentos (`AbaConhecimentosFicha.tsx:248`, `:283`) | Fica no mesmo lugar |
| Markdown sem visualização | Descrição de item (`itens/FormularioItem.tsx:112`) | Ganha o Visualizar |

**Como fazer:**
- Um componente `CampoMarkdown` com a barra "Editar | Visualizar" (a `editor-md__barra` que já existe), aplicado nos 9 pontos. Os extras de cada lugar continuam: "/" para linkar (`ComandoLink`) e "Inserir imagem".
- Abre em Visualizar quando já tem texto e em Editar quando está vazio.
- Testes unitários do componente e ajuste dos E2E que procuram a "Prévia".

**Pronto quando:** todo campo de markdown do app tem os mesmos dois botões e nenhum mostra escrita e prévia ao mesmo tempo.

**Modelo (23/12/2026):** a barra "Editar | Visualizar" aparece na descrição do item, em `design/modelos/itens.html`. Aprovado pelo dono no mesmo dia, com o modelo de Itens.

**Esforço:** M.

**Falta decidir:** nada.

---

## 9. Tirar o castelo e o planeta do cabeçalho da ficha

**Esclarecido:** a "lua" é o desenho ao lado dos anéis (print em `design/referencias/2026-12-21-ilustracao-da-era-no-cabecalho.png`). No código ele é o **planeta com anel** da era cósmica; o castelo é o da era medieval. Os dois ocupam o mesmo lugar.

**Onde está hoje:**
- `design/pixel/gera_eras.py:189-207` (`forma_castelo`), `:210-240` (`forma_planeta`) e `:248-265` (pacotes das eras) escrevem `--ilustracao-era` em `src/ui/eras.css`.
- O único uso é o fundo do cabeçalho: `src/features/fichas/CabecalhoFicha.css:15-18` (120 px no canto de baixo à direita), `:347-348` (celular, 72 px) e `:459` (desktop).
- A era vem de `data-era` (`index.html:2`, `src/features/aparencia/aparencia.ts`).

**Como fazer:** o gerador deixa de emitir a ilustração e o cabeçalho perde essa camada de fundo (as listas de posição e tamanho perdem o primeiro valor nos 3 pontos). O rascunho `design/pixel/eras-rascunho.html` é gerado de novo. As formas ficam guardadas no script, caso sirvam para as cenas do item 6.

**Pronto quando:** o cabeçalho não mostra castelo nem planeta em nenhuma das duas eras, a 390 px e no desktop.

**Esforço:** P.

**Falta decidir:** nada (ver a suposição sobre as duas eras, no começo).

---

## 10. O PC não vê o próprio nível de ameaça

**Onde está hoje:**
- `ResumoAmeaca.tsx` aparece em `FichaCompleta.tsx:247-251` sem olhar o papel (brasão e "Poder total").
- `CorAmeacaChip` (`CorAmeaca.tsx:66-90`) aparece em toda lista, inclusive no próprio PC em `AbaPersonagensJogador.tsx:92`.
- A RPC `cor_ameaca` (`20261212100500_funcoes_operacao.sql:217`) usa o PC ativo do jogador como referência: o próprio PC é comparado com ele mesmo e sempre dá "Equilibrado".

**Como fazer:** em `FichaCompleta`, o brasão e o nível só aparecem para o mestre ou quando a ficha não é o PC de quem está vendo; em `AbaPersonagensJogador`, o chip some no PC do próprio jogador. O "Poder total" continua (suposição). Teste E2E com o jogador.

**Reforçado em 23/12/2026:** o dono viu "Equilibrado" no modelo da Ficha e pediu para tirar; o PC não precisa ver isso. O modelo (`design/modelos/ficha.html`) mostra só o "Poder total".

**Pronto quando:** o jogador não vê cor nem nível de ameaça no próprio PC, em nenhuma tela; continua vendo nos outros; o mestre vê tudo.

**Esforço:** P.

---

## 11. Familiares: quem está ligado ao personagem

Antes chamado de "Pets". O dono trocou o nome em 22/12/2026 e aprovou o conceito abaixo.

**Decidido:**
- **A aba se chama "Familiares".** A palavra diz mais sobre a relação do PC com quem está ligado a ele.
- O familiar é outro ser, como outro NPC: tem vida, objetivos e atributos próprios.
- **Há um medidor de afinidade entre o personagem e o familiar.** Nem sempre os dois se dão bem. O dono aprovou o medidor como proposto.
- **Um NPC pode ser ligado a outro personagem da mesma forma,** por exemplo por um pacto.
- **O familiar aparece nos links.** Ele pode ser alguém que participa da Lore, como um dragão famoso.
- Só o mestre tem a lista de todos os familiares. É ele quem liga o familiar a um personagem.
- PC e NPC podem ter familiar, e mais de um.
- **Só o mestre altera a ficha do familiar** (revisto em 22/12/2026, por segurança). Antes o dono do PC também alterava.
- O jogador do PC ligado **lê a ficha** do familiar e usa **o atalho de Vida, Estamina e PM**, por causa da dinâmica da mesa. Só isso.
- Os outros jogadores veem um familiar como veem qualquer NPC: pelo que o mestre liberar.
- **Quem já é familiar não tem familiares** (confirmado em 22/12/2026).
- Confirmado em 22/12/2026: o jogador continua ajustando a afinidade; ele vê os itens do familiar, mas só o mestre mexe neles; as Versões do familiar ficam só com o mestre.
- O familiar tem todos os atributos, energia, habilidades, nível, raça, retrato e ícone, e também itens, anotações e versões.
- O jogador vê os familiares numa aba "Familiares" no menu da ficha, ao lado de Resumo, Habilidades, Itens e as outras, **com o atalho para descontar Vida, Estamina e PM do familiar**.

**O que a palavra traz** (fontes na pesquisa, seção 11):
- **No dicionário:** pessoa da família; pessoa íntima; quem serve na casa. Vem do latim *familiaris*.
- **No folclore:** o espírito familiar, que ajuda e protege quem pratica magia. Costuma ter forma de animal, às vezes humana. Liga-se à pessoa por um pacto, por herança ou aparece sozinho. Serve, mas pode ter vida própria.
- **Nos jogos:** em D&D, um espírito em forma de animal que age por conta própria, mas obedece. Em Ni no Kuni, criaturas que dividem Vida e PM com quem as comanda. Em Castlevania, companheiros que sobem de nível. Em Pathfinder, o vínculo dá habilidades aos dois lados.

**O conceito da aba** (aprovado pelo dono):
1. **Familiar é quem está ligado ao personagem e anda com ele.** Não é só bicho: pode ser um animal, um espírito, uma criatura invocada, uma criação, um aprendiz, um parente, uma arma com vontade, um NPC que fez um pacto.
2. **O centro é o vínculo, não a posse.** O app diz "ligado a Fulano" e "vínculo"; não diz "dono" nem "dar". O mestre **liga**, **passa o vínculo** para outro personagem e **desfaz o vínculo**.
3. **O vínculo tem natureza e força.** A natureza é uma nota curta ("Pacto de sangue", "Irmão de criação"). A força é o medidor de afinidade, de 1 a 10, em corações.
4. **O familiar tem vontade própria.** Tem a ficha dele e objetivos dele, e pode não se dar bem com o personagem. O que o jogador não deve saber, o mestre guarda nas Notas do mestre, que só ele lê.
5. **Cada um tem os seus números.** Vida, Estamina e PM do familiar são dele, e não divididos com o personagem. O atalho no cartão resolve o uso em combate.
6. **Familiares não são Relações.** Relações são quem o personagem conhece. Familiares são quem anda com ele: o jogador lê a ficha deles e acompanha a Vida, a Estamina e o PM na mesa.
7. **A palavra pede uma explicação curta.** No dia a dia, "familiares" quer dizer parentes. O "?" da aba define em uma linha: "Quem está ligado ao seu personagem e anda com ele. Cada um tem a própria ficha."

**Mudança de desenho: o familiar é um NPC com vínculo, e não um tipo novo de personagem.**
- Antes o plano criava um tipo só para o familiar, para as listas e as regras não se misturarem com as de NPC.
- As respostas do dono mudam isso: um NPC que já existe pode ser ligado a alguém, e o familiar aparece nos links e na Lore como qualquer personagem. O que separa um familiar de um NPC é só o vínculo.
- Então **familiar = NPC ligado a um personagem.** Ligar e desfazer é marcar e desmarcar o vínculo; nada é convertido.
- **Já funciona sem mexer, porque o familiar é um NPC:** links por "/" e Lore, alvos de Relações, entrega de item pelo mestre e a liberação de partes da ficha aos jogadores. O backup e a importação já levam NPCs; falta só levarem o vínculo.
- **O que muda de verdade:** o que o jogador do PC ligado pode fazer (ler a ficha inteira e usar o atalho) e onde o familiar aparece (aba do mestre e aba da ficha).

**Onde está hoje:**
- Não existe vínculo entre personagens no banco. `tipo_personagem` é `('PC','NPC')` (`supabase/migrations/20261212100000_tipos_tabelas.sql:32`).
- Tudo o que o familiar precisa já existe **por personagem**, em tabelas ligadas por `personagem_id`: atributos, `ficha_sistema` (nível, classe, Vida, Estamina, PM, energia), maestrias, perícias, caminhos, textos (anotações), versões, itens e imagens (papéis `icone` e `retrato`, `tipos_tabelas.sql:118`).
- **Relações** já guardam afinidade (1 a 10) e nota curta entre dois personagens (`relacoes`, `tipos_tabelas.sql:216-224`). A tela mostra a afinidade em corações (`src/features/fichas/AbaRelacoesFicha.tsx:30-36`). Quando o jogador muda a afinidade, o mestre recebe um aviso (`AbaRelacoesFicha.tsx:93-101`).
- **Notas do mestre** existem por personagem, e só o mestre lê e escreve (`notas_mestre`, `tipos_tabelas.sql:226-228`).
- **Liberação de NPC:** o mestre escolhe o que os jogadores veem de cada NPC: o nome, a ameaça, os atributos e cada parte da ficha (`src/features/fichas/liberacaoNpc.ts:4-30`).
- **NPC não tem dono:** `eh_dono` só vale para PC, e `pode_editar_ficha` é o mestre ou o dono de um PC vivo (`20261212100100_funcoes_auxiliares.sql:23-44`).
- Só o mestre muda tipo, dono e situação de uma ficha (`proteger_campos_pc`, `20261212100200_triggers.sql:97-114`).
- Os alvos de Relações e os links por "/" leem todos os personagens que a pessoa pode ver, sem filtrar por tipo (`src/features/fichas/relacoes.ts:21-29`, `src/features/links/links.ts:98`).
- O mestre já entrega item a PC ativo ou NPC (`entregar_item`, `20261217093000_entregar_item_npc.sql:8-18`).
- As abas de Fichas do mestre são "PCs | NPCs | Contas" (`src/features/auth/TelaCadastroJogadores.tsx:212`).
- **Menu da ficha:** Resumo, Habilidades, Itens, Anotações e Versões (`SUB_ABAS` em `src/features/fichas/widgets/registro.ts:191-197`). O banco limita os nomes das abas (`preferencias_layout.aba`, `20261223000000_preferencias_layout.sql:12`).
- **O atalho de Vida, Estamina e PM** ("ajuste rápido") fica dentro do cabeçalho da ficha: os três anéis em `src/features/fichas/CabecalhoFicha.tsx:163-173` e o atalho em `:175-227` (escolher o recurso, digitar o valor, apertar − ou +). A conta está em `ajusteRapido.ts`. Só o mestre e o dono de um PC editam (`CabecalhoFicha.tsx:80`).
- **O atalho grava direto na ficha:** `salvarFichaSistema` altera a linha de `ficha_sistema` (`CabecalhoFicha.tsx:100`), e o banco só aceita essa escrita de quem pode editar a ficha inteira (`sistema_editar`, `20261216091000_ficha_sistema_bonus.sql:67-69`). Hoje não existe permissão só para os valores atuais.
- **O jogador já tem uma ficha de NPC só de leitura** (`src/features/fichas/FichaNpcLeitura.tsx`), que mostra o que o mestre liberou. Cada tabela da ficha tem a sua regra de leitura (por exemplo `atributos_ler` e `textos_ler`, `20261212100300_rls.sql:88-101`).
- **O medidor já é do PC:** a relação fica na ficha do personagem, e quem pode editar a ficha dele pode mudar a afinidade (`relacoes_escrever`, `20261212100300_rls.sql:195-198`).

**Como fazer:**
- **Banco:** uma coluna nova em `personagens`, `vinculado_a_id`, que aponta para o PC ou NPC a quem o NPC está ligado. Vazia = NPC comum. Sem tipo novo.
- **Regras do vínculo:** só NPC pode ser ligado; a um PC ou a outro NPC; a um só por vez; nunca a si mesmo; quem já é familiar não tem familiares, e quem tem familiares não vira familiar. Só o mestre liga e desfaz: `proteger_campos_pc` passa a proteger o vínculo também.
- **Aba do mestre:** uma quarta pílula em Fichas: **"PCs | NPCs | Familiares | Contas"**. "NPCs" mostra os que não têm vínculo; "Familiares", os ligados, com "ligado a Fulano". Ações: criar familiar (cria o NPC já ligado), **ligar** um NPC que já existe, **passar o vínculo** para outro, **desfazer o vínculo** (ele volta para a lista de NPCs) e apagar. A lista tem a busca e a paginação das outras, e a busca também acha pelo nome de quem o familiar está ligado. Para ligar um NPC que já existe e para passar o vínculo, o mestre escolhe o personagem num seletor com busca, e não numa lista suspensa (item 18).
- **Medidor de afinidade:**
  - Ao ligar, o mestre informa a nota do vínculo e a afinidade inicial, de 1 a 10. Isso cria a Relação entre o personagem e o familiar, na tabela que já existe.
  - O cartão do familiar e o cabeçalho da ficha dele mostram os corações e a nota.
  - O jogador e o mestre ajustam depois. Quando o jogador muda, o mestre recebe o aviso que as Relações já mandam.
  - O medidor é uma linha das Relações do PC, que o jogador já edita hoje. Ajustá-lo não dá acesso à ficha do familiar.
  - Um coração só quer dizer que os dois se dão mal. O medidor não muda nenhuma conta; é informação para a mesa.
  - Na aba Relações, a linha aparece com a marca "familiar". Ao desfazer o vínculo, ela continua como uma relação comum.
- **Aba "Familiares" no menu da ficha:** entra depois de Versões. O jogador não tem lista geral: vê só os familiares do próprio PC.
  - Cada familiar é um cartão: ícone, nome, o vínculo (corações e nota), nível, raça e os três anéis de Vida, Estamina e PM.
  - **Atalho no cartão:** o mesmo ajuste rápido do cabeçalho (escolher Vida, Estamina ou PM, digitar o valor, apertar − ou +). Desconta do familiar sem abrir a ficha dele.
  - "Abrir ficha" leva à ficha completa do familiar. Para o jogador ela é **só de leitura**, com o atalho no cabeçalho; para o mestre, editável.
  - O mestre vê a mesma aba ao abrir a ficha de um PC ou NPC que tem familiar.
  - É uma lista de cartões, sem painéis para reorganizar.
- **Ficha do familiar:** para o mestre, a ficha completa que já existe (`FichaCompleta`), com cabeçalho (retrato, nome, nível, raça, anéis e atalho), Resumo, Habilidades, Itens, Anotações e Versões. Para o jogador do PC ligado, a ficha de leitura que já existe para NPC (`FichaNpcLeitura`), mostrando tudo e com o atalho no cabeçalho. O cabeçalho mostra "Ligado a Fulano", com a afinidade e o caminho de volta. A ficha do familiar não tem a aba Familiares.
- **Atalho reaproveitado:** os anéis e o ajuste rápido saem do cabeçalho e viram uma peça própria, usada no cabeçalho de toda ficha e em cada cartão de familiar. A conta não muda: Vida e PM param em zero, a Estamina pode ficar negativa.
- **Quem edita: só o mestre.** `eh_dono` e `pode_editar_ficha` **não mudam**: o familiar é um NPC, e NPC só o mestre edita. O jogador não altera atributos, nível, habilidades, energia, itens, anotações nem versões do familiar.
- **O atalho é a única porta de escrita do jogador:**
  - Uma função nova no banco, `ajustar_recurso_familiar`, recebe o familiar, o recurso (Vida, Estamina ou PM) e o valor novo.
  - Ela confere quem chama: o mestre, ou o dono de um PC vivo ao qual o familiar está ligado. Fora isso, recusa.
  - Ela grava só `hp_atual`, `estamina_atual` ou `pm_atual`. Nenhum outro campo passa por ela.
  - A regra de escrita da tabela (`sistema_editar`) continua só com o mestre: o jogador não escreve na tabela direto.
  - Limites: Vida e PM não ficam abaixo de zero; a Estamina pode ficar negativa. **O teto é conferido na tela,** como já é no PC, porque o máximo é calculado no app e o banco não o conhece.
  - Familiar de NPC: só o mestre usa o atalho.
- **Quem lê:**
  - O mestre, tudo.
  - O jogador do PC ligado, a ficha inteira do familiar: atributos, recursos, energia, habilidades, itens e anotações, mesmo que o mestre não tenha liberado o NPC aos jogadores. Uma função nova, `eh_familiar_meu`, entra em `personagens_ler` e nas regras de leitura dessas tabelas.
  - Os outros jogadores veem o familiar como veem qualquer NPC: pelo que o mestre liberar (**decidido** em 22/12/2026).
  - As Notas do mestre continuam só do mestre. É onde ele guarda o que o jogador não deve saber.
  - As Versões da ficha do familiar ficam só com o mestre: restaurar uma versão é alterar a ficha.
- **Links e Lore:** nada a fazer. O familiar aparece nos links por "/" como qualquer NPC, para quem pode vê-lo.
- **Ameaça:** segue a regra de NPC (o mestre libera o nível de ameaça, se quiser).
- **Itens do familiar:** quem mexe é o mestre. A entrega pelo mestre já funciona para NPC, e "Apagar" devolve ao armazém (item 13). O jogador vê os itens do familiar, mas não transfere, não reivindica, não ativa e não apaga. Saiu do plano a transferência entre o PC e os próprios familiares.
- **Quando o PC morre:** o familiar continua ligado a ele; o jogador segue lendo, mas o atalho para de funcionar. O mestre pode passar o vínculo para outro ou desfazer. **Quando o PC é apagado:** o vínculo some e o familiar volta a ser um NPC comum.
- **Ícone:** não é uma pata, porque familiar não é só bicho (o dono reforçou em 23/12/2026: nada de patinha de pet). Sugestão: duas estrelas ligadas por uma órbita, uma maior e uma companheira, em pixel art. Combina com o céu do app. Desenho em `design/modelos/arte/icone-familiares-lua.png` e `-sol.png`, mostrado em `design/modelos/pecas.html`.
- `preferencias_layout.aba` só precisa aceitar o nome da aba nova se o app gravar layout para ela. A spec ganha uma seção de familiares (precisa da aprovação do dono, pela regra do projeto).
- Testes SQL: jogador não liga nem desfaz vínculo; o jogador do PC ligado lê a ficha inteira do familiar e **não consegue alterar nada nela** (atributos, nível, habilidades, itens, anotações, nem os valores atuais direto na tabela); pela função do atalho ele muda só Vida, Estamina e PM; outro jogador não lê além do liberado e não usa o atalho; com o PC morto, o atalho recusa; familiar de NPC, só o mestre ajusta; NPC não pode ser ligado a si mesmo nem a quem já é familiar, e NPC que tem familiares não pode ser ligado a ninguém; ao apagar o PC, o familiar volta a ser NPC. E2E: o mestre liga um NPC ao PC com nota e afinidade; o jogador abre a aba Familiares, vê os corações, desconta Vida pelo atalho, muda a afinidade, abre a ficha do familiar e não encontra nenhum campo editável; o mestre desfaz o vínculo e a aba some.

**Ideias dos jogos que ficam para depois:** dividir Vida ou PM com o personagem (Ni no Kuni); habilidades que só valem com o familiar por perto (Pathfinder); a afinidade mudar alguma conta.

**Depende de:** item 12 (o familiar usa o campo Raça), item 13 (diálogo de confirmação e devolução de item) e item 18 (lista com busca e seletor de personagem).

**Pronto quando:** o mestre liga um NPC a um PC ou a outro NPC, com a nota e a afinidade do vínculo; o jogador vê os familiares do seu PC na aba Familiares da ficha, com os corações, e desconta Vida, Estamina e PM por ali; só o mestre edita a ficha do familiar; o jogador do PC ligado lê a ficha inteira e não altera mais nada; o familiar aparece nos links e na Lore; desfazer o vínculo devolve o familiar à lista de NPCs.

**Esforço:** M a G. Ficou menor: sem tipo novo, o que já vale para NPC vale para o familiar. A permissão ficou mais simples e mais segura: leitura, e uma função só para o atalho.

**Modelo (23/12/2026):** `design/modelos/familiares.html` mostra a aba da ficha como o jogador vê (os cartões, o atalho, "Mudar afinidade" e a ficha do familiar em leitura), e `design/modelos/familiares-mestre.html`, a pílula do mestre (a lista e os diálogos de criar, ligar, passar e desfazer o vínculo). **Aprovados pelo dono em 24/12/2026.**

**Regra que veio do modelo, aceita com a aprovação (24/12/2026):** um NPC que já tem familiares não pode virar familiar de alguém, senão um familiar teria familiares. "Ligar NPC" não oferece esse NPC. A regra está nas regras do vínculo e nos testes SQL, acima.

---

## 12. Campo Raça

**Decidido:** texto livre.

**Onde está hoje:**
- Só existe como chave e valor solto em `campos_cabecalho` (`tipos_tabelas.sql:125-132`), usado em testes e na importação (`importacaoFicha.test.ts:39`).
- `EditorCabecalho.tsx` existe mas não é usado em tela nenhuma.
- A Classe e a Facção ficam em `ficha_sistema` (`classe_tipo`, `faccao`) e aparecem em `CabecalhoFicha.tsx:150-156`.

**Como fazer:** no molde da facção (`20261224000000_faccao_ficha.sql`).
- Coluna `raca text` em `ficha_sistema` (vazia por padrão, limite de 40 letras). Herda permissões e versões; `restaurar_versao` só aplica se a versão tiver o campo.
- Edição ao lado da facção (`BlocoRecursos.tsx:149`); pílula ao lado da Classe no cabeçalho, escondida quando vazia; aparece também nas leituras de NPC e de PC liberado.
- Importação: campo `raca` no playbook (`public/playbook-importacao-ficha.md`), em `importacaoFicha.ts:306-312` e na RPC de importar.
- Quem já tem "Raça" em `campos_cabecalho` tem o valor copiado para a coluna nova.
- O familiar (item 11) usa o mesmo campo; por isso a Raça vem antes dos Familiares.

**Atenção:** a F12.7 mexeu no playbook e nos testes de importação, e entrou em `develop` em 23/12/2026 (PR #160). A Raça parte do `develop` atualizado.

**Pronto quando:** dá para escrever a raça na ficha, ela aparece no cabeçalho, entra nas versões, no backup e na importação.

**Esforço:** P a M.

---

## 13. Apagar itens e equipamentos, com confirmação

**Decidido:** o jogador pode ativar, inativar ou apagar o próprio item. Quando o jogador apaga, o item **vai para o armazém**, e ele pode pegar de volta.

**Onde está hoje:**
- Na ficha (`src/features/fichas/AbaItensFicha.tsx:156-180`) o jogador só tem Desativar/Ativar. Transferir, Retirar e Entregar ficam em `itens/AcoesItemFicha.tsx`.
- "Devolver ao armazém" já existe, mas **só para o mestre**: `retirar_item` (`supabase/migrations/20261212100500_funcoes_operacao.sql:39-49`) põe `personagem_id = null`. Armazém é isso: item sem personagem.
- Pegar de volta também já existe: `reivindicar_item` (`:10-21`) deixa quem pode editar a ficha pegar um item do armazém pelo ID.
- **Não existe apagar de vez** na interface (`itens/itens.ts` não tem exclusão). Só se apaga *efeito* de equipamento (`EfeitosEquipamento.tsx:101-104`), sem confirmação.
- **O banco hoje deixa o jogador apagar de vez** pela API: `itens_apagar` vale para o mestre ou quem `pode_editar_ficha` (`20261212100300_rls.sql:151-152`). Isso contraria a decisão e precisa fechar.
- Não existe diálogo de confirmação em `src/ui`. O app usa a caixa do sistema (`window.confirm`) em 14 lugares.

**Como fazer:**
- **`DialogoConfirmacao` em `src/ui`**, com `<dialog>` nativo (foco preso, Esc fecha, botão perigoso em vermelho), no visual do app. É a base deste item, do item 2 e do item 11.
- **Jogador:** botão "Apagar" nas ações do item. Texto da confirmação: "Apagar *nome*? O item sai da sua ficha e volta para o armazém do mestre. Para pegar de volta, use o ID *XXXXXXXXXX*." Por baixo, uma RPC nova `devolver_item` (o dono com ficha ativa devolve o próprio item). Se o equipamento estiver ativo, o aviso diz que os efeitos deixam de valer.
- **Pegar de volta:** pelo campo "ID do item para reivindicar", que já existe. Vale enquanto o item estiver no armazém (se o mestre apagar de vez ou entregar a outro, não dá mais).
- **Mestre:** na ficha, o "Retirar" continua. No Armazém (`itens/AbaArmazemMestre.tsx`, `GradeItens.tsx`), "Apagar de vez", com confirmação e o aviso de que não tem volta. Os efeitos somem junto (`20261227000000_efeitos_equipamento.sql:23`) e a imagem é liberada pelo gatilho que já existe (`20261217095000_item_imagem.sql:31`).
- **Banco:** `itens_apagar` passa a ser só do mestre.
- Confirmação também ao apagar efeito de equipamento.
- Testes SQL (jogador não apaga de vez; devolver só o próprio item) e E2E (cancelar não muda nada; confirmar manda ao armazém; reivindicar pelo ID traz de volta; mestre apaga de vez).
- Trocar os outros `window.confirm` pelo diálogo novo fica para uma tarefa pequena à parte.

**Pronto quando:** o jogador apaga um item, ele aparece no armazém do mestre e pode ser pego de volta pelo ID; o mestre apaga de vez no armazém; toda exclusão pede confirmação no visual do app.

**Esforço:** M.

**Modelo (23/12/2026):** o botão "Apagar" e o diálogo de confirmação, com o texto acima, estão em `design/modelos/itens.html`; o diálogo também está na folha de peças. **Aprovado pelo dono em 23/12/2026.**

---

## 14. Notificações no celular: sessão marcada e lembrete

**Decidido:**
- Notificação de popup no celular, **separada do chat**: são coisas diferentes.
- O guia de aventura é só do mestre. Os jogadores não têm acesso; recebem só a notificação, com o **título da sessão, que é o título do guia**.
- **O mestre escolhe** se avisa ou não os jogadores de cada sessão.
- **A data do guia passa a ser opcional.**
- Entrega 1 (aviso de sessão marcada): aprovada.
- Entrega 2: lembrete automático antes da hora marcada. **O tempo é editável (decisão de 25/12/2026):** o mestre escolhe, em cada sessão, quantas horas antes o lembrete sai, digitando o número de horas. Nasce em 6, que era o tempo fixo de antes.
- Cartão "Próxima sessão" no app: pode ser.
- Em **Sistema**, cada usuário configura quais notificações quer receber.

**Onde está hoje:**
- **O único push que existe é o do chat** (F9.4 a F9.6):
  - Cada aparelho se inscreve em `src/features/chat/push.ts`; a inscrição fica em `inscricoes_push` (`supabase/migrations/20261212100000_tipos_tabelas.sql:296-303`).
  - Um service worker só de push (`public/push-sw.js`) mostra a notificação.
  - A função `supabase/functions/notify-chat/index.ts` manda "Nova mensagem no chat" a todos, menos a quem enviou (`:62`).
- **O envio de verdade depende de três passos manuais.** A F9.4 segue marcada como parcial em `plano/tarefas.md:414-416` ("sem isso o push não é enviado"). Não deu para conferir daqui se já foram feitos; enquanto faltar algum, nenhuma notificação chega, nem a do chat.
  1. **Vercel:** a variável `VITE_VAPID_PUBLICA` (a chave pública) no projeto, e um deploy novo. Sem ela o app nem mostra o interruptor de notificações (`chat/push.ts:17-24`, `chat/AbaChat.tsx:195`).
  2. **Supabase, segredos da função:** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` (`supabase/functions/notify-chat/index.ts:20-22`).
  3. **Supabase, publicar a função** `notify-chat`.
- **Os passos 2 e 3 não precisam do painel:** dá para fazer pela CLI do Supabase, com `supabase secrets set` e `supabase functions deploy notify-chat`. Cuidado: não passar o `.env.local` inteiro em `--env-file`, porque ele tem outros segredos, que subiriam junto; separar só as três linhas `VAPID_`. É mudança em produção, feita pelo dono ou com o aval dele.
- **Tudo está preso ao chat:** o código de push mora na pasta do chat, e o interruptor "Receber notificações neste aparelho" fica no pé da aba Chat (`chat/AbaChat.tsx:196-204`). É um só para tudo.
- **Já existe uma preferência por usuário no banco, sem uso:** `preferencias_usuario.notificacoes_chat` (`tipos_tabelas.sql:44-47`). Nem o app nem a função olham para ela. A mesma tabela já guarda a era e o modo sóbrio de cada um.
- **Provável defeito, a confirmar no aparelho:** a função manda o texto em JSON, com título e corpo (`notify-chat/index.ts:69-72`), mas o service worker usa o texto cru como corpo (`push-sw.js:7-13`). Pelo código, a notificação do chat aparece com chaves e aspas em vez da frase limpa.
- **Tocar na notificação sempre abre a tela inicial** (`push-sw.js:28`), não a aba do assunto.
- **O guia tem título e data obrigatória, sem hora:** `guias_sessao` com `data date not null` (`tipos_tabelas.sql:232-238`); os campos de data são obrigatórios na tela (`guia/AbaGuiaMestre.tsx:161` e `:376`); a lista ordena pela data (`guia/guias.ts:56-57`).
- **O guia é só do mestre:** a regra do banco bloqueia a leitura para jogadores (`20261212100300_rls.sql:205-206`). Isso continua.
- **No iPhone**, notificação de site só funciona com o app instalado na Tela de Início (iOS 16.4 ou mais novo). No Android funciona pelo Chrome, instalado ou não. Detalhes e links na pesquisa, seção 10.

**Como fazer, em duas entregas:**

*Entrega 1: notificações como coisa própria, e aviso de sessão marcada (M)*
- **Notificações saem do chat:** o código de inscrição e o service worker passam a ser de "notificações" (pasta própria), e cada assunto tem a sua função de envio. A do chat continua existindo, como um assunto entre outros; a da sessão é nova e não depende dela.
- **Data e hora opcionais no guia:** a data deixa de ser obrigatória e entra um campo de hora. Guia sem data é só anotação do mestre; na lista, os sem data ficam num grupo "Sem data".
- **O mestre escolhe:** no guia, com data e hora preenchidas, uma chave **"Avisar os jogadores desta sessão"**, desligada por padrão. Ao ligar, a confirmação mostra o texto exato que vai sair. Sem data e hora, a chave fica desabilitada, com a explicação. Ao lado do título, o lembrete "os jogadores veem este título no aviso".
- **Texto da notificação:** título = o título do guia; corpo = data e hora ("Sábado, 27/12, às 20h"). O conteúdo do guia nunca sai do servidor.
- **Envio:** a função da sessão confere que quem pediu é o mestre e manda só para os jogadores que querem esse aviso. O guia guarda quando avisou, para mostrar "Jogadores avisados em …" e não mandar duas vezes sem querer. Se a data ou a hora mudar depois, aparece o botão "Avisar a mudança". Desligar a chave tira a sessão do cartão dos jogadores e cancela o lembrete.
- **Service worker:** passa a ler título, corpo, assunto e destino. Com isso o texto aparece limpo, avisos repetidos do mesmo assunto se juntam em vez de empilhar, e tocar abre a aba certa.
- **Cartão "Próxima sessão"** para o jogador, com o título, a data e a hora da próxima sessão avisada. Como o jogador não lê a tabela do guia, uma função do banco devolve só esses três dados, e só das sessões que o mestre escolheu avisar.
- **Sistema > Notificações** (cada usuário configura):
  - "Receber notificações neste aparelho": liga o recebimento no aparelho e pede a permissão do sistema nessa hora. Sai do pé do Chat e vem para cá.
  - Uma chave por assunto: **Sessão marcada**, **Lembrete da sessão**, **Chat**. Ficam em `preferencias_usuario`, que já tem a do chat pronta, e as funções de envio passam a respeitar.
  - No iPhone sem o app instalado, a seção explica como adicionar à Tela de Início.
  - Assunto novo no futuro é uma chave nova nesta mesma tela.

*Entrega 2: lembrete antes da sessão, no tempo que o mestre escolher (M)*
- **O mestre escolhe o tempo:** no guia, junto da chave de avisar, o campo "Lembrete (horas antes da sessão)". Vale para aquela sessão e para todos os jogadores, e fica guardado com o guia. Nasce em 6 horas.
- Um agendador no servidor roda a cada 15 minutos, procura as sessões avisadas cuja hora do lembrete já chegou e que ainda não foram lembradas, e manda "Hoje às 20h: *título*". O lembrete sai com no máximo 15 minutos de atraso.
- A sessão é guardada com data, hora e fuso (horário de Brasília), para a conta dar certo.
- Se a sessão começar em menos horas do que o mestre escolheu, não há lembrete, e a tela diz isso. Se a data ou a hora mudar, o lembrete é refeito. Mudar só o tempo do lembrete não manda nada aos jogadores.

**Outros avisos que cabem depois,** cada um com a sua chave em Sistema: item recebido, ficha ou lore liberada, familiar ligado ao personagem.

**Testes:** montagem do texto (título, data e hora, sem conteúdo); só o mestre dispara o aviso; quem desligou a chave não recebe; o jogador não lê o guia pela função da "Próxima sessão"; guia sem data salva e não oferece o aviso; o lembrete sai uma vez só, na hora que o mestre escolheu; número de horas fora do limite não é aceito. O envio de verdade só dá para validar no aparelho: Android e iPhone, com o app fechado.

**Pronto quando:** o mestre cria guia com ou sem data; com data e hora, ele escolhe avisar e cada jogador com a chave ligada recebe o popup, com o título e o horário, mesmo com o app fechado; o lembrete chega no tempo que o mestre escolheu para a sessão (6 horas antes, se ele não mexer); tocar abre o app na "Próxima sessão"; em Sistema cada um liga e desliga cada assunto; nada do conteúdo do guia aparece.

**Esforço:** M (entrega 1) + M (entrega 2).

**Modelo, aprovado pelo dono em 25/12/2026:** `design/modelos/notificacoes.html` mostra o que cada um recebe e configura (a seção Notificações em Mais > Sistema, o cartão "Próxima sessão" no alto da Ficha do jogador e o texto dos popups), e `design/modelos/notificacoes-mestre.html`, o Guia do mestre (data e hora opcionais, o grupo "Sem data", a chave "Avisar os jogadores desta sessão" com a confirmação do texto exato, "Jogadores avisados em …", "Avisar a mudança" e o campo com o tempo do lembrete). Junto com a aprovação, o dono pediu que o tempo do lembrete fosse editável; o campo já está no modelo do Guia. O modelo usa o calendário de 2026: a sessão de exemplo cai no sábado, 26/12.

**Escolhas do modelo, aprovadas com ele (fazem parte do escopo):**
- **Notificações é uma seção de Sistema, antes de Aparência.** A chave do aparelho fica em cima; embaixo, "O que avisar", com as chaves por assunto, que valem para todos os aparelhos da pessoa e são guardadas na hora, sem botão de salvar.
- **As três chaves por assunto nascem ligadas.** A de "Lembrete da sessão" só aparece quando a entrega 2 chegar.
- **O mestre não recebe aviso de sessão:** em Sistema ele vê a chave do aparelho e só a chave do Chat.
- **O cartão "Próxima sessão" fica no alto da Ficha,** acima do cabeçalho. No dia da sessão diz "Hoje, às 20h" e acende; sem sessão avisada não aparece; some no fim do dia da sessão.
- **Aviso de mudança:** o título do guia e, embaixo, "Nova data: domingo, 27/12, às 19h". Usa a chave "Sessão marcada" e toma o lugar do aviso anterior no celular.
- **Lembrete:** "Hoje às 20h" em cima e o título do guia embaixo.
- **A chave do guia fica parada** sem data ou sem hora, com mudança por salvar e em sessão que já passou, sempre com a explicação ao lado.
- **Desligar a chave pede confirmação.** Tirar a data ou a hora de uma sessão avisada pede a mesma confirmação, e apagar um guia avisado diz o que acontece.
- **A hora só vale com a data:** guia com hora e sem data não salva.
- **Duplicar:** a cópia leva a data e a hora, mas nasce com o aviso desligado.

**Sem aviso de cancelamento:** quando o mestre desliga a chave ou apaga o guia, os jogadores não recebem aviso de que a sessão saiu, e o diálogo diz isso. O modelo foi aprovado assim. Um aviso de "sessão cancelada" fica como ideia para depois, se o dono quiser.

**Lembrete editável (pedido do dono em 25/12/2026):** quem escolhe é o mestre, em cada sessão, e a escolha é um número de horas. No modelo do Guia, o campo "Lembrete (horas antes da sessão)" fica no cartão do aviso, abaixo da chave, e a frase embaixo diz o dia e a hora em que o lembrete sai. O jogador não escolhe o tempo: em Sistema, a chave "Lembrete da sessão" só liga e desliga. Os detalhes abaixo são do modelo e foram confirmados pelo dono em 26/12/2026; fazem parte do escopo:
- **Horas inteiras, de 1 a 72** (três dias). Nasce em 6. Não há a opção "sem lembrete".
- **O campo só aparece** quando o guia tem data e hora e a sessão ainda não passou.
- **Vale ao sair do campo,** sem o botão Salvar, como a chave. Com a sessão já avisada, mudar o tempo só refaz o lembrete: não pede confirmação e não manda nada aos jogadores.
- **Sem tempo para o lembrete:** a tela diz "Sem lembrete: a sessão começa em menos de 6 horas", com o número escolhido.
- **Depois que o lembrete sai,** o campo dá lugar à frase "O lembrete saiu …". Se a data ou a hora mudar, ou se o aviso for desligado e ligado de novo, o lembrete é refeito e o campo volta.
- **Duplicar** leva também o tempo do lembrete.
- **Texto do lembrete conforme a distância:** no mesmo dia, "Hoje às 20h"; na véspera, "Amanhã às 20h"; antes disso, o dia ("Sábado, 26/12, às 20h"). O título do guia vai embaixo.

---

## 15. Chat com o nome do personagem, aviso na tela e histórico de 2 dias

**Decidido:**
- O chat mostra o **nome do personagem** de cada jogador, no lugar do e-mail, e o mestre aparece como **"Mestre"**.
- As mensagens guardadas no aparelho são **apagadas depois de 2 dias**, para não ocupar a memória do celular.

**Pergunta do dono:** dá para ter notificação de popup no chat também? **Sim, e o código já existe** desde a F9: o interruptor "Receber notificações neste aparelho" fica no pé da aba Chat. O que falta são os três passos manuais do item 14 (a chave pública na Vercel, os segredos e a publicação da função no Supabase); os dois do Supabase dá para fazer pela CLI. Depois disso, falta o popup dizer quem enviou, e o aviso na tela quando o app está aberto em outra aba.

**Onde está hoje:**
- A mensagem carrega só o e-mail de quem enviou: `MensagemChat { id, de, texto, em }` (`src/features/chat/chat.ts:17-22`); a tela passa o e-mail (`chat/AbaChat.tsx:127`) e mostra o e-mail (`:156`).
- Efeito colateral: o e-mail de cada pessoa aparece para a mesa inteira.
- O chat é ao vivo e não grava nada no servidor. O histórico fica no aparelho (`chat/historico.ts`).
- **Nada é apagado, nunca:** o histórico só cresce (`historico.ts:70-80`). A tela mostra as últimas 200 mensagens, mas lê todas para isso (`:82-85`); contar as não lidas e marcar tudo como lido também relê a tabela inteira (`:89-100`).
- Com o app aberto em outra aba, a mensagem nova toca um bipe e soma no contador de não lidas (`chat/OuvinteChat.tsx:47-48`). Não aparece aviso na tela.
- Com o app fechado, o push diz só "Nova mensagem no chat", sem dizer de quem (item 14, "Onde está hoje").

**Como fazer:**
- **Nome na mensagem:** quem envia passa a mandar o nome de exibição: o nome do PC vivo do jogador, ou "Mestre". A tela mostra o nome; o e-mail deixa de aparecer **e deixa de ser enviado** para os outros.
- **Quem é quem sem o e-mail:** a mensagem leva o identificador do personagem (ou a marca "mestre"). É por ele que o app sabe qual mensagem é a própria, o que hoje é feito comparando e-mails (`AbaChat.tsx:153`, `OuvinteChat.tsx:47`).
- **"Mestre" em destaque:** em dourado, para diferenciar de relance. Ao lado do nome do jogador, o ícone do personagem; o jogador já vê o ícone dos PCs dos outros na aba Personagens (`src/features/fichas/AbaPersonagensJogador.tsx:90`).
- **Histórico de 2 dias:**
  - Cada mensagem é apagada do aparelho 2 dias depois de enviada.
  - A limpeza roda ao abrir o app, a cada mensagem que chega e de hora em hora com o app aberto. Usa o índice por data que o histórico já tem.
  - Mensagem não lida que venceu sai do contador junto.
  - A frase do topo do Chat passa a avisar: "O histórico fica só neste aparelho e some depois de 2 dias."
  - Mensagem de texto é leve (até 500 caracteres cada), então o espaço ganho é pequeno. O ganho maior é o histórico parar de crescer e as contagens deixarem de reler tudo.
- **Mensagens antigas, só com e-mail:** são apagadas de uma vez na atualização. Venceriam em 2 dias de qualquer jeito, e assim nenhum e-mail fica na tela.
- **Jogador sem personagem vivo:** aparece com o nome do último personagem.
- **Aviso na tela com o app aberto:** quando chega mensagem e a pessoa está em outra aba, um aviso curto no canto ("*Nome*: começo da mensagem"), além do bipe e do contador. Tocar leva ao Chat.
- **Popup com o app fechado:** o texto passa a ser "Nova mensagem de *Nome*". O nome é descoberto no servidor, pela conta de quem enviou. O texto da mensagem continua fora da notificação, porque o chat não passa pelo servidor.
- A chave do chat em Sistema > Notificações é a do item 14.
- Testes: mensagem do mestre aparece como "Mestre"; a do jogador, com o nome do PC; o e-mail não aparece na tela nem vai na mensagem nova; mensagem com mais de 2 dias some da lista e do contador, e a de ontem continua.

**Pronto quando:** no chat ninguém vê e-mail, só nomes de personagem e "Mestre"; mensagem com mais de 2 dias não está mais no aparelho; com o app aberto em outra aba aparece o aviso na tela; com o app fechado o popup diz quem enviou.

**Esforço:** P a M. O nome e o histórico de 2 dias são pequenos e não dependem do item 14; o texto do popup depende.

**Modelo (24/12/2026):** `design/modelos/chat.html` mostra a conversa com o ícone e o nome de cada personagem, o mestre como "Mestre" em dourado, a frase dos 2 dias e, fora do Chat, o aviso na tela, o contador do menu e o texto do popup. Aprovado pelo dono em 24/12/2026. Para a implementação: o aviso parte do `Toast` que o app já tem (`src/ui/Estado.tsx`), com o corpo inteiro como botão, e o contador é o `shell__badge` de hoje.

**Escolhas do modelo, aprovadas com ele:**
- **A conversa ocupa a tela inteira,** com o campo de escrever sempre embaixo, acima do menu. Hoje a lista é uma caixa de meia tela.
- **As mensagens de quem olha ficam à direita,** em lilás, sem nome e sem ícone.
- **Mensagens seguidas da mesma pessoa,** com até 5 minutos entre elas, dividem o nome e o ícone.
- **Um fio separa os dias** ("Hoje", "Ontem" e a data): com 2 dias de histórico, a hora sozinha não diz de quando é a mensagem.
- **O ícone do mestre é a estrela polar,** e o balão dele tem o fio dourado.
- **Jogador sem personagem vivo:** além do nome do último personagem, a mensagem leva o selo de morto e o ícone sem cor.
- **Aviso na tela:** fica acima do menu no celular e no canto de baixo, à direita, no computador. Mostra um por vez (o mais novo troca o anterior), some sozinho em 6 segundos, e o corpo inteiro leva ao Chat.
- **Popup do celular:** o título passa a ser "Chat da mesa" (hoje é "UniPolaris", que o celular já mostra em cima), e a mensagem do mestre sai como "Nova mensagem do Mestre".
- **Textos pequenos:** a conversa vazia diz "Nenhuma mensagem nos últimos 2 dias.", e o texto de dentro do campo encurta para "Escreva para a mesa", que cabe no celular.

---

## 16. Jogador não vê o próprio PC na aba Personagens

**Decidido:** o jogador não deve ver o próprio personagem na lista de Personagens. Hoje ele se vê na lista, junto com os outros.

**Onde está hoje:**
- `listarPcsJogador` traz todos os PCs, sem tirar o de quem está olhando (`src/features/fichas/npcsJogador.ts:83-92`). A consulta pede só `id` e `nome`.
- A aba chama essa lista direto (`src/features/fichas/AbaPersonagensJogador.tsx:35-41`) e já recebe o e-mail do jogador (`:52`).
- Cada linha mostra o ícone, o nome e a cor de ameaça (`:84-94`). É um dos lugares em que o jogador vê a própria ameaça (item 10).
- Abrir o próprio PC por essa lista leva à visão de visitante (`FichaPcLiberada`, `:52`), e não à aba Ficha, que ele já tem.

**Como fazer:**
- A lista de jogadores deixa de trazer o PC de quem está olhando: a consulta passa a filtrar pelo dono.
- Vai junto com o item 2, que mexe na mesma consulta: a lista passa a mostrar só PCs vivos, e os mortos vão para "Arquivados".
- Se não sobrar ninguém, a lista diz "Nenhum outro personagem ainda".
- Teste: o jogador não encontra o próprio PC na lista; os PCs dos outros e os NPCs liberados continuam.

**Pronto quando:** o jogador abre Personagens e vê só os PCs dos outros jogadores e os NPCs liberados.

**Esforço:** P. Pode ir na mesma tarefa do item 2.

**Modelo (24/12/2026):** em `design/modelos/arquivados.html`, a lista "Jogadores" já aparece sem o PC de quem olha, e o PC morto dele aparece em "Arquivados", com "Seu personagem" ao lado. Aprovado pelo dono em 24/12/2026, com o modelo dos Arquivados.

---

## 17. Botão "Cálculos": a cola das contas da ficha

**Decidido:** um botão na ficha que explica todos os cálculos automáticos, para o mestre ter uma cola e uma noção ao criar um personagem ou NPC. **A proposta abaixo foi aprovada pelo dono em 22/12/2026.** Das três regras em dúvida, ele respondeu duas no mesmo dia (item 19); na terceira, a dos níveis depois de um reset, falta confirmar o número.

**Em espera (23/12/2026):** o mestre está revisando as regras dos cálculos automáticos, e o dono vai acrescentar um documento com as correções. A cola descreve cada regra em uma frase; se a regra muda, a frase muda. Convém fazer este item depois que as correções entrarem (item 19).

**Onde está hoje:**
- **A conta toda mora num lugar só:** `src/features/fichas/regras/`. Os números ficam em `tabelas.ts`; as regras, em `recursos.ts`, `passivos.ts`, `efeitos.ts`, `bonus.ts`, `maestrias.ts` e `aritmetica.ts`. `montarVisaoCalculo` junta tudo (`src/features/fichas/calculo.ts:215-287`).
- **A ficha mostra o resultado em parcelas, não a regra.** Exemplo: "base 1.480 + nível … + CON … + reset …" (`BlocoRecursos.tsx:193-222`). Não diz quanto vale cada nível nem a cada quantos pontos de CON a Vida sobe.
- **Já existiu uma "Cola de mesa"** (spec 5.13): `src/features/fichas/ColaDeMesa.tsx`, com a tabela dos dados (multiplicador, bônus efetivo, ações por turno), o custo de Estamina por tipo de ação e a fórmula de dano. Entrou na F2R.11 e **sumiu da tela na F13.4**, quando a ficha virou grade de painéis. O componente e o CSS continuam no código (`src/app.css:1553`), mas nenhuma tela o mostra.
- O botão "?" da ficha explica como usar a aba, não as contas (`AbasFicha.tsx:33-38`, `src/features/ajuda/guias.ts`).
- Já existe uma gaveta pronta em `src/ui/Gaveta.tsx`: abre de lado ou de baixo e pode ficar aberta sem travar o resto da tela.

**Os cálculos que a cola precisa cobrir** (como estão no código hoje):

| O que | Regra | Onde |
|---|---|---|
| Multiplicador e bônus efetivo | Pelo dado do atributo: D4 ×1,30 e +1; D6 ×2,00 e +2; D8 ×2,60 e +2; D10 ×3,30 e +2; D12 ×3,90 e +3; D20 ×6,50 e +4; D100 ×13,00 e +20. O bônus efetivo só vale com maestria no atributo. | `regras/tabelas.ts:15-33`, `regras/passivos.ts:66-74` |
| Vida máxima | Vida base + 200 (Físico) ou 75 (Mágico) por nível ganho + 500 a cada 100 de CON + 1.000 por reset. Os níveis dos ciclos anteriores contam. | `regras/recursos.ts:44-59` |
| Estamina máxima | Estamina base + 50 (Físico) ou 40 (Mágico) por nível acima do 1º, **só do ciclo atual**, + 500 por reset. **O dono indicou que deveria contar todos os ciclos; ver o item 19.** | `regras/recursos.ts:61-64` |
| PM máximo | INT + VON. A classe Mágica soma 4 por nível, contando o primeiro. **Hoje o código soma só acima do 1º; o item 19 corrige.** | `regras/recursos.ts:66-68` |
| Carga | 75 kg a cada 100 de FOR. | `regras/passivos.ts:83` |
| Velocidade | 4 m/s a cada 100 de AGI. | `regras/passivos.ts:84` |
| Redução física | 3% a cada 100 de CON, com teto de 80%. | `regras/passivos.ts:85`, `calculo.ts:266-273` |
| Redução mágica | 4% a cada 100 da média de INT e VON, com teto de 80%. | `regras/passivos.ts:86-91` |
| Ações rápidas | 1 a cada 200 de DES, no máximo 5. | `regras/passivos.ts:92-95` |
| Ações por turno | Pelo dado de AGI (D4: 1; D6 e D8: 2; D10 e D12: 3; D20: 4; D100: 5), mais as ações extras das maestrias de AGI. | `regras/passivos.ts:97-101` |
| Equipamento ativo | Efeito fixo soma o valor; efeito percentual é uma porcentagem da base sem equipamento. Efeito de dano não entra na ficha. | `regras/efeitos.ts:6-11` e `:55-63` |
| Bônus manual | Soma por cima do calculado, com a nota de onde veio. | `regras/bonus.ts:42-61` |
| Ordem da conta | Atributo base + efeitos de atributo; depois recursos e passivos; depois efeitos de passivo; depois bônus manuais; por último os tetos. | `calculo.ts:227-228` |
| Arredondamento | Meio para cima. | `regras/aritmetica.ts:1-10` |
| Poder total | Soma dos valores de todos os atributos, sem equipamento. | `regras/passivos.ts:103`, `calculo.ts:257-260` |
| Ameaça | Compara o Poder total do alvo com o do PC de referência, em escala logarítmica. O "fator extremo" da mesa (padrão 3) diz quantas vezes mais forte já é o extremo. | `supabase/migrations/20261212100500_funcoes_operacao.sql:211-266` |
| Maestria | Subir de nível custa 100, 200, 400 e 800 pontos. Nível máximo 5; até 5 maestrias por atributo; maestria de reset não sobe. | `regras/maestrias.ts:27-51`, `regras/tabelas.ts:46-53` |
| Resets | Nos níveis 150, 300, 450, 600, 750, 900 e 999; de 0 a 7. | `regras/tabelas.ts:56` |
| Consulta de mesa | Fórmula de dano e custo de Estamina por tipo de ação: 100, 140, 90 e 0. **Hoje o código tem 50, 70, 45 e 0; o item 19 corrige.** | `ColaDeMesa.tsx:35-38`, `regras/tabelas.ts:50` |

**Digitado à mão, sem conta:** Vida base, Estamina base, os valores atuais, Bônus de Sorte (0 a 6), pontos físicos reservados e os campos de energia (nível energético, categoria, teto e excedente de PM, refinamento). A cola diz isso também, para o mestre saber o que precisa preencher.

**Como fazer:**
- **Botão "Cálculos"** no cabeçalho da ficha, ao lado do "?", com ícone em pixel art. Abre a gaveta que já existe: de lado no computador, de baixo no celular.
- **A gaveta pode ficar aberta enquanto o mestre preenche a ficha.** É o uso pedido: uma cola ao lado.
- **Cada regra em uma frase,** em seções curtas: Atributos, Vida, Estamina, PM, Passivos, Equipamentos e bônus, Poder e ameaça, Maestrias e resets, O que é digitado à mão.
- **"Nesta ficha":** abaixo de cada regra, a conta com os números do personagem aberto. Exemplo: "Vida: 1.480 de base + 200 × 37 níveis + 500 × 3 (CON 350) + 1.000 × 1 reset". Os números já saem de `montarVisaoCalculo`. Numa ficha nova, ainda zerada, aparece só a regra.
- **Os números da cola vêm das mesmas tabelas da conta** (`regras/tabelas.ts`), e não de texto digitado. Se uma regra mudar, a cola muda junto. Um teste garante que cada número das tabelas aparece na cola.
- **A Cola de mesa antiga volta** como uma seção dessa gaveta (dados, custo de Estamina, fórmula de dano), em vez de ficar sem uso.
- O guia "?" e o manual do app ganham uma linha apontando para o botão.
- Testes: o texto montado bate com as tabelas e com uma ficha de exemplo; no E2E, o mestre abre uma ficha, aperta "Cálculos", vê a regra da Vida e a conta daquela ficha.

**As três regras que estavam em dúvida** (marcadas como "a confirmar com o dono" em `plano/plano-reforma-ficha.md:221-227`):
1. **Níveis depois de um reset: o dono indicou todos os ciclos.** Hoje a Estamina e o PM da classe Mágica usam só os níveis do ciclo atual; a Vida usa os de todos. Em 22/12/2026 o dono disse que deveria ser de todos os ciclos. Falta ele confirmar o número, que muda bastante (item 19). Até lá, a cola mostra a regra como está no código.
2. **Custo de Estamina das ações: respondido.** Vale a ficha V2: 100, 140 e 90. O código tem a metade; a correção é o item 19.
3. **PM da classe Mágica: respondido.** 4 por nível, contando o primeiro. O código conta só acima do 1º; a correção é o item 19.

Os números da cola vêm das tabelas da conta. Então corrigir a conta (item 19) já corrige a cola, em qualquer ordem. O melhor é o item 19 entrar antes.

**Pronto quando:** o mestre abre qualquer ficha, aperta "Cálculos" e lê cada regra com o número certo e com a conta daquela ficha; a gaveta fica aberta enquanto ele edita; mudar um número nas tabelas muda o texto da cola.

**Esforço:** M. Não mexe no banco.

---

## 18. Busca e paginação em todas as listas e seletores de personagens

**Pedido (22/12/2026):** revisar as listas de NPCs e os lugares onde se liga um personagem a outro, e ver se todos têm barra de busca e paginação.

**O que a revisão encontrou:**

| Onde | Busca | Paginação | Arquivo |
|---|---|---|---|
| Fichas > PCs, fichas ativas | Sim, por nome | Sim, 20 por página | `src/features/fichas/AbaFichasMestre.tsx:199` |
| Fichas > PCs, fichas arquivadas | Sim | Sim | `AbaFichasMestre.tsx:206` |
| Fichas > NPCs | Sim | Sim | `src/features/fichas/AbaNpcsMestre.tsx:161` |
| Fichas > Contas | **Não há lista** | **Não há lista** | `src/features/auth/TelaCadastroJogadores.tsx:231-252` |
| Personagens, do jogador (Jogadores e NPCs) | Sim | Sim | `src/features/fichas/AbaPersonagensJogador.tsx:81` |
| Relações: a lista de relações da ficha | **Não** | **Não** | `src/features/fichas/AbaRelacoesFicha.tsx:319-340` |
| Relações: "Relacionar com" | **Não** (lista suspensa) | **Não** | `AbaRelacoesFicha.tsx:345-352` |
| Itens: destino ao entregar ou transferir | **Não** (lista suspensa) | **Não** | `src/features/itens/AcoesItemFicha.tsx:136-148` |
| Links por "/" | Sim, ao digitar | Não precisa: mostra os 12 primeiros | `src/features/links/links.ts:82-91` |
| Armazém, Lore, Guia e biblioteca de imagens | Têm campo de busca | Têm paginação | `GradeItens.tsx`, `AbaLoreMestre.tsx`, `AbaGuiaMestre.tsx`, `SeletorImagens.tsx`. Vi que os dois existem; não revisei lista por lista |

**Como a busca e a paginação funcionam hoje** (`src/shared/ListaPaginada.tsx` e `src/shared/paginacaoLista.ts`):
- Uma peça só, usada nas listas de personagens. Busca **só pelo nome**, sem diferenciar acento nem maiúscula. Mostra 20 por página, com "Anterior" e "Próxima", e os botões só aparecem quando há mais de uma página.
- A lista inteira vem do banco de uma vez (por exemplo `src/features/fichas/npcsMestre.ts:14`), e a busca e as páginas são feitas na tela. Para algumas centenas de fichas isso serve bem.
- **A regra já existe no projeto:** "Toda lista (NPCs, fichas, itens, lore, guias e biblioteca) tem barra de pesquisa e paginação de 20 itens" (`plano/tarefas.md:10`). Os seletores e a aba Contas ficaram de fora dela.

**Problemas encontrados:**
1. **A busca e a página se perdem ao abrir uma ficha.** O mestre busca "drag", abre o NPC, aperta "Voltar para a lista", e a busca voltou a ficar vazia, na página 1. A lista sai da tela enquanto a ficha está aberta (`AbaNpcsMestre.tsx:78-104`). O mesmo vale para PCs (`AbaFichasMestre.tsx:89`) e para a aba Personagens do jogador (`AbaPersonagensJogador.tsx:47-54`).
2. **A aba PCs tem dois campos "Buscar por nome"** na mesma tela, um para as ativas e outro para as arquivadas. O item 2 resolve, ao levar as arquivadas para uma aba própria.
3. **A aba Contas não lista as contas.** Só tem o campo para cadastrar um e-mail. O mestre não vê ali quem já está cadastrado; os e-mails só aparecem na lista "Jogador dono da ficha", ao criar um PC (`AbaFichasMestre.tsx:169-178`).
4. **Os lugares de ligar um personagem a outro são listas suspensas sem busca.** "Relacionar com" e o destino de um item mostram todos os PCs e NPCs numa lista só. Com muitos NPCs, fica difícil achar um. O item 11 traz mais dois lugares assim: ligar um NPC e passar o vínculo.
5. **A busca não diz quantos achou** e só procura no nome. Não dá para ver só os NPCs liberados ou só os não liberados.
6. **Os botões de página existem em dois lugares:** em `src/shared/Paginacao.tsx` e, repetidos, dentro de `ListaPaginada.tsx:47-62`.

**Como fazer:**
- **Guardar a busca e a página** enquanto a ficha está aberta: o texto e a página passam a ficar na aba, e não dentro da lista. Ao voltar, o mestre cai onde estava.
- **A `ListaPaginada` ganha:**
  - a contagem ("12 de 87");
  - um texto extra para a busca, além do nome (a aba Familiares acha pelo nome de quem o familiar está ligado; a aba Contas, pelo e-mail);
  - um lugar para filtros em pílulas;
  - os botões da peça `Paginacao`, em vez de repetidos.
- **Filtro na aba NPCs:** "Todos | Liberados | Não liberados".
- **Seletor de personagem com busca,** uma peça nova em `src/ui`: o mestre digita e escolhe. Cada linha mostra o nome, se é PC ou NPC e, depois do item 11, "ligado a Fulano". Mostra os primeiros resultados e pede para continuar digitando quando há mais. Funciona pelo teclado e segue o padrão de acessibilidade para esse tipo de campo (pesquisa, seção 12). Entra em "Relacionar com", no destino de item e, no item 11, em "ligar" e "passar o vínculo".
- **Aba Contas:** a lista das contas cadastradas, com a mesma busca e paginação, abaixo do campo de cadastro. **Aprovado pelo dono em 22/12/2026.** Cada linha mostra o e-mail, que é o que a consulta já devolve (`listarJogadores`, `src/features/fichas/fichasMestre.ts:37-46`).
- **Lista de relações da ficha:** passa a usar a mesma peça. Nela o campo de busca só aparece com mais de 8 relações, para não pesar numa ficha que tem 3.
- **Aba Familiares do mestre (item 11):** já nasce com a peça: busca, paginação, contagem e busca por "ligado a".
- Testes: unitários para a contagem, o texto extra e o seletor; E2E em que o mestre busca um NPC, abre a ficha, volta e encontra a busca como deixou, e em que ele acha um personagem digitando em "Relacionar com".

**Pronto quando:** toda lista de personagens tem busca e paginação; voltar de uma ficha mantém a busca e a página; todo lugar em que se escolhe um personagem tem busca; a aba Contas mostra as contas cadastradas.

**Esforço:** P a M. Não mexe no banco.

**Modelo (23/12/2026):** o seletor de personagem e a lista com busca, contagem e paginação estão em `design/modelos/familiares-mestre.html` e na folha de peças. **Aprovados pelo dono em 24/12/2026,** com o modelo dos Familiares.
- **A lista do seletor abre por cima do que vem depois,** ao tocar no campo ou digitar, e não empurra o resto. No teste do modelo, uma lista que empurrava o conteúdo fazia o toque no botão de baixo se perder: a lista fechava, o botão saía do lugar e o toque caía fora.
- **A contagem** diz "12 familiares" sem busca e "2 de 12" com busca.

**Depende de:** nada. Convém entrar antes do item 11, que usa a lista e o seletor.

---

## 19. Corrigir duas regras de cálculo: custo de Estamina e PM da classe Mágica

**Em espera (23/12/2026):** o dono avisou que as regras dos cálculos automáticos estão sendo revisadas pelo mestre e que vai acrescentar um documento com as correções. Este item fica parado até lá, e é refeito a partir do documento. O que está abaixo continua valendo como mapa: onde cada regra mora no código, na spec, no playbook e nos testes.

**Respondido em 22/12/2026** (a conferir com o documento):
- **Custo de Estamina das ações:** vale a ficha V2: **100, 140 e 90**.
- **PM da classe Mágica:** **4 por nível, contando o primeiro.**

**Onde está hoje:**
- `CUSTOS_ESTAMINA = [50, 70, 45, 0]` (`src/features/fichas/regras/tabelas.ts:48-50`). A ordem é: ação física, ação mágica de origem física, ação mágica de origem externa que envolve o corpo, ação puramente mágica.
- O único uso desses custos é a Cola de mesa (`src/features/fichas/ColaDeMesa.tsx:71`), que hoje não aparece em nenhuma tela (item 17). **Nenhuma conta da ficha usa esses custos:** eles são só consulta.
- PM: `PM_POR_NIVEL_MAGICO * Math.max(0, nivel - 1)` (`src/features/fichas/regras/recursos.ts:67`), com a constante 4 em `tabelas.ts:62`. Um Mágico de nível 1 ganha 0; de nível 10, 36.
- **A spec diz o contrário das duas respostas:**
  - a decisão 107 manda seguir o Códice (50, 70, 45 e 0) e diz que a cola da ficha antiga, com o dobro, não vale (`spec/spec-rpg-mvp-v1.39.md:1058`);
  - a seção 5.13 repete esses custos (`:342`);
  - a tabela de recursos diz "+4 por nível acima do 1º" (`:321`).
- O playbook de importação repete a regra antiga do PM (`public/playbook-importacao-ficha.md:116`).
- O teste da regra espera a conta antiga (`src/features/fichas/regras/regras.test.ts:156-162`: nível 10, 305 + 36).
- `plano/plano-reforma-ficha.md:142`, `:224` e `:227` guardam as duas dúvidas como abertas.
- O banco não repete essas contas: o PM máximo é calculado no app. O banco guarda só o PM atual, e vazio quer dizer "no máximo" (`supabase/migrations/20261216091000_ficha_sistema_bonus.sql:11-13`).

**Como fazer:**
- `CUSTOS_ESTAMINA` passa a `[100, 140, 90, 0]`. A ação puramente mágica continua 0.
- PM: `PM_POR_NIVEL_MAGICO * nivel`. Um Mágico de nível 1 passa a ganhar 4; de nível 10, 40.
- **Spec:** versão nova, revendo a decisão 107, a seção 5.13 e a tabela de recursos. A regra do projeto pede a aprovação do dono para mudar a spec: as duas respostas de 22/12 são a decisão, e a tarefa mostra o texto novo a ele antes de fechar.
- Playbook de importação e `plano-reforma-ficha.md`: trocar o texto e marcar as duas dúvidas como respondidas.
- Testes: ajustar o caso da classe Mágica (nível 10: 305 + 40) e acrescentar o do nível 1 (305 + 4).

**Terceira regra: quais níveis contam depois de um reset.** Em 22/12/2026 o dono indicou que a Estamina e o PM deveriam contar os níveis de todos os ciclos, como a Vida. **Falta ele confirmar o número,** porque a mudança é grande. Ela só entra na tarefa depois disso.
- **Por que hoje é só o ciclo atual:** a ficha da Trafal marca 8.280 de Estamina (base 1.480, nível 127, 1 reset). Esse número só fecha contando os 126 níveis do ciclo atual: 1.480 + 50 × 126 + 500. A spec guarda isso como ponto a confirmar (decisão 108 e seção 16.2, `spec/spec-rpg-mvp-v1.39.md:1059` e `:1079`).
- **A Vida já passou por isso:** a ficha marcava 30.900 e passou a 60.700 quando os 149 níveis do ciclo anterior entraram na conta (decisão 117, `:1060`).
- **Contando todos os ciclos:** Estamina = base + 50 (Físico) ou 40 (Mágico) por nível ganho + 500 por reset, com os mesmos "níveis ganhos" da Vida (`niveisGanhos`, `recursos.ts:44-49`). Na Trafal: 1.480 + 50 × 275 + 500 = **15.730**, ou 7.450 a mais.
- **Se o total de 8.280 é que está certo,** a saída é outra: a regra passa a contar todos os ciclos e o mestre baixa a Estamina base da ficha, que é digitada à mão.
- **PM da classe Mágica:** 4 × (níveis ganhos + 1). Um Mágico de nível 10 com 1 reset teria 4 × 159 = 636 de PM por nível, em vez de 40.
- Fichas sem reset não mudam.
- A conta de níveis ganhos supõe que cada ciclo vai do nível 1 até o nível de reset. Só o primeiro reset foi conferido com uma ficha real (`spec/spec-rpg-mvp-v1.39.md:1080`).
- **Onde mexer:** `recursos.ts:61-62` e `:67`; o teste da Trafal (`regras.test.ts:127-137`, 8.280 e a parcela de 6.300); na spec, a linha da Estamina na tabela de recursos (`:320`), a decisão 108 e o ponto da seção 16.2. As tarefas antigas de `plano/tarefas.md` que citam 8.280 ficam como histórico.

**O que muda para quem já joga:**
- **Toda ficha de classe Mágica ganha 4 de PM máximo.** Quem está com o PM "no máximo" acompanha. Quem tem um valor atual gravado fica como está, 4 abaixo do máximo novo.
- Fichas de classe Física não mudam.
- O custo de Estamina não muda nenhum número de ficha. Ele volta a aparecer quando a Cola de mesa voltar (item 17).
- Se a terceira regra entrar: toda ficha com reset ganha Estamina máxima (50 ou 40 por nível dos ciclos anteriores), e as de classe Mágica ganham PM.

**Pronto quando:** um Mágico de nível 1 tem INT + VON + 4 de PM máximo; a tabela de custos mostra 100, 140, 90 e 0; a spec, o playbook e os testes dizem o mesmo que o código.

**Esforço:** P. Não mexe no banco.

**Falta:** o documento de correções do mestre. A pergunta do número da terceira regra (a Estamina da Trafal em 8.280 ou em 15.730) fica para ele responder.

---

## Achados no caminho (fora destes pedidos)

- **Ícones repetidos na navegação:** Relações e Anotações usam o ícone de Conhecimentos, e Personagens usa o de Ficha (`src/ui/Shell.tsx:42-55`; dá para ver no print da navegação). Já existe um desenho `anotacoes` em `pixelArte.ts` que a navegação não usa. Vale uma tarefa pequena de ícones próprios.
- `EditorCabecalho.tsx` está sem uso (item 12).
- `ColaDeMesa.tsx` também está sem uso desde a F13.4: a Cola de mesa da spec 5.13 sumiu da tela (item 17).
- A aba Contas não lista as contas cadastradas, e a busca das listas de personagens se perde ao abrir uma ficha (item 18).
- A spec contradiz duas respostas do dono sobre regras de cálculo: a decisão 107 e a tabela de recursos (item 19).
- A notificação do chat provavelmente aparece com o texto cru, em JSON (item 14). Vale conferir num aparelho antes mesmo da tarefa, depois de cadastrar as chaves de push (F9.4).
- No print do chat enviado pelo dono, o chat estava desconectado ("Tentando reconectar..."). Se isso acontece com frequência, vale investigar à parte.
- O E2E `desempenho.spec` (LCP da ficha) já falha na rodada completa e passa sozinho (2,1 s, limite 2,5 s). Fundos e animações não podem entrar no carregamento inicial.
- Cerca de 190 cores fixas fora dos tokens nos CSS de `src/ui` e da ficha (item 3).
- O plano antigo da galáxia (`design/energia/galaxia-plano.md`) e o rascunho dela só existem na pasta principal, sem commit.

## O que ainda depende do dono

Ficou uma pendência: o documento com as correções das regras de cálculo (número 6 abaixo). O resto fica com o dono dentro das próprias tarefas:

1. **Ícone (1):** escolhido o Abraço em 23/12/2026, e a F16.3 foi feita. Falta conferir no celular: reinstalar o app e ver o ícone na tela inicial, na aba do navegador e numa notificação.
2. **Direção visual (3):** o rascunho da Ficha foi aprovado em 23/12/2026 (`design/modelos/ficha.html`). O céu mais vivo foi escolhido em 23/12/2026 (`design/modelos/ceu.html`). O modelo de Itens foi aprovado em 23/12/2026 (`design/modelos/itens.html`). O da Energia em movimento com as cores do núcleo (`design/modelos/energia.html`) foi aprovado em 26/12/2026. Os dos Familiares (`design/modelos/familiares.html` e `familiares-mestre.html`) foram aprovados em 24/12/2026. Os dos Arquivados (`design/modelos/arquivados.html` e `arquivados-mestre.html`) foram aprovados em 24/12/2026, com as escolhas listadas no item 2. O do Chat (`design/modelos/chat.html`) foi aprovado em 24/12/2026, com as escolhas listadas no item 15. Os de Notificações (`design/modelos/notificacoes.html` e `design/modelos/notificacoes-mestre.html`) foram aprovados em 25/12/2026, com as escolhas listadas no item 14; o campo do lembrete editável foi confirmado em 26/12/2026. Com isso, todos os modelos combinados estão aprovados.
3. **Fundos (6):** gerar as cenas na IA, seguindo o playbook, e aprovar cada uma.
4. **Familiares (11):** aprovar a seção de familiares na spec. Quem vê e quem edita já estão decididos.
5. **Notificações (14):** fazer os três passos do push, se ainda não fez (chave pública na Vercel; segredos e publicação da função no Supabase, pelo painel ou pela CLI); testar no Android e no iPhone; conferir no celular se a notificação do chat de hoje aparece com o texto cru.
6. **Regras de cálculo (17 e 19):** acrescentar o documento com as correções que o mestre está preparando. Com ele, o item 19 é refeito, a spec ganha o texto novo e a cola de cálculos pode entrar.
7. Conferir as suposições do começo deste documento.
