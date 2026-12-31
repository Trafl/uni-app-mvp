# Modelos de tela

Modelos das telas novas, para o dono aprovar antes da implementação (direção visual em `plano/proximas-atualizacoes.md`, item 3, e `design/pesquisa-ui-ux.md`, seção 8). Cada modelo aprovado vira a referência da tarefa correspondente em `plano/tarefas.md`.

## Como ver

Abra `index.html` no navegador: mostra a Ficha no celular (390 px) e no computador, lado a lado, e traz os atalhos para os outros modelos. Cada página também abre sozinha. Para ver o modo sóbrio, ponha `#sobrio` no fim do endereço (por exemplo `ficha.html#sobrio`).

As páginas usam as cores de `src/ui/tokens.css` e as fontes do app (Cinzel e Inter, carregadas da internet; sem rede, caem na fonte do sistema).

## O que há aqui

| Arquivo | O que é | Tarefa | Situação |
|---|---|---|---|
| `pecas.html` | Folha de peças: cores, estrela polar, moldura, botões, campos, abas, estandarte, frascos, corações, marca de morto, diálogo de confirmação, cena da aba, seletor de personagem, lista com busca, mensagem do chat, aviso de mensagem nova, chave de liga e desliga, cartão "Próxima sessão" com o popup do celular e céu | F16.4, F16.6, F16.7, F17.1, F17.3, F17.5, F17.8, F18.1, F18.3 | as peças foram aprovadas com os modelos da Ficha, de Itens, dos Familiares, dos Arquivados, do Chat e das Notificações |
| `ficha.html` | Ficha do personagem (aba Resumo), no celular e no computador | F16.4 | **aprovado em 23/12/2026** |
| `ficha-radar.html` | A mesma Ficha com o gráfico radar e os Passivos em cartões com ícone, que o dono quis manter em 28/12/2026 | F16.4 | na validação da F16.4 |
| `ceu.html` | Céu, primeira rodada: o de hoje, a primeira versão (aprovada com a Ficha) e o mais vivo, lado a lado | F16.7 | o dono escolheu o mais vivo em 23/12/2026; em 26/12/2026 o céu profundo entrou no lugar dele |
| `ceu-referencias.html` | Céu, segunda rodada, com a direção das seis referências do dono: o céu escolhido em 23/12, o céu profundo (nebulosa em blocos e estrelas em cruz), o céu profundo com planetas na borda e o céu profundo com a espiral, em janelas de celular; e o céu com planetas numa janela de computador | F16.7 | **aprovado em 26/12/2026**; no app desde a F16.7, com `gera_ceu.py --app` |
| `energia.html` | Painel de Energia em movimento, com as três cores do personagem. Responde aos campos | F16.5, F16.11 | **aprovado em 26/12/2026** |
| `itens.html` | Aba Itens do jogador: cena no alto e peça de canto (desenho de marcação), lista com o botão Apagar e a confirmação, descrição com Editar e Visualizar | F16.7, F17.5, F16.9 | **aprovado em 23/12/2026** |
| `familiares.html` | Aba Familiares da ficha, como o jogador vê: um cartão por familiar, com o vínculo, a Vida, a Estamina e o PM, e o atalho; e a ficha do familiar, só de leitura. Responde ao toque | F17.3 | **aprovado em 24/12/2026**; ajustado em 26/12/2026 (só o mestre muda a afinidade) |
| `familiares-mestre.html` | Pílula Familiares nas Fichas do mestre: lista com busca, contagem e paginação, e os diálogos de criar, ligar, passar e desfazer o vínculo, com o seletor de personagem. Responde ao toque | F17.3, F17.8 | **aprovado em 24/12/2026**; ajustado em 26/12/2026 (um familiar pode ter familiares; um PC também pode ser ligado) |
| `familiares-divisao.html` | Segunda entrega dos Familiares: na ficha do familiar, o bloco "Divisão de status", que só o mestre vê (a chave, a porcentagem, o sentido e "O que divide", com um botão por atributo e por status); na ficha de quem recebe, a parcela com a origem em cada atributo e na conta de Vida, Estamina e PM; e, no cartão da aba Familiares, "O que este vínculo dá", com o bônus de afinidade. Responde ao toque | F17.10 | **aprovado em 26/12/2026**, com a divisão refeita no mesmo dia, a pedido do dono |
| `ficha-origens.html` | Origem de cada modificador: a aba Resumo da Ficha com uma pílula por origem (equipamento, familiar, maestria e bônus manual) em cada atributo e em cada linha da tabela de Passivos, com porcentagem, valor negativo, o que vem pelo atributo e a visão de quem não vê os itens. Responde ao toque | F17.11 | **aprovado em 26/12/2026** |
| `arquivados.html` | Personagens como o jogador vê: a pílula "Arquivados", a lista dos mortos com a marca, "Jogadores" só com os vivos e sem o PC de quem olha, a ficha de um morto em leitura e a marca nas Relações. Responde ao toque | F17.1, F17.6 | **aprovado em 24/12/2026** |
| `arquivados-mestre.html` | Fichas de PC do mestre: "Ativas | Arquivadas" e os diálogos de marcar como morto, desarquivar e apagar. Responde ao toque | F17.1 | **aprovado em 24/12/2026** |
| `chat.html` | Chat da mesa: a conversa com o ícone e o nome de cada personagem, o mestre como "Mestre", o fio dos dias e a frase dos 2 dias; e, fora do Chat, o aviso na tela, o contador do menu e o texto do popup. Responde ao toque | F18.3 | **aprovado em 24/12/2026** |
| `notificacoes.html` | Notificações, o que cada um recebe e configura: a seção em Mais > Sistema (a chave do aparelho e uma chave por assunto), o cartão "Próxima sessão" no alto da Ficha do jogador e o texto dos popups. Responde ao toque | F18.1, F18.2 | **aprovado em 25/12/2026** |
| `notificacoes-mestre.html` | Notificações no Guia do mestre: data e hora opcionais, o grupo "Sem data", a chave "Avisar os jogadores desta sessão" com a confirmação do texto exato, "Jogadores avisados em …", "Avisar a mudança" e o campo com o tempo do lembrete. Responde ao toque | F18.1, F18.2 | **aprovado em 25/12/2026**; o campo do lembrete, pedido pelo dono, foi confirmado em 26/12/2026 |
| `modelos.css` | Estilo compartilhado dos modelos | | |
| `gera_arte.py` | Script que desenha a arte em pixel de `arte/` | | |
| `gera_ceu.py` | Script que desenha a arte do céu da segunda rodada (`arte/ceu-*.png`) | | |
| `icones-menu.html` | Ícones novos do menu do jogador e das abas da ficha, em 24, 48 e 96 px, com os de antes, as opções não escolhidas, os dois baús lado a lado e o de Personagens | F16.12 | **aprovado em 29/12/2026** |
| `ameaca.html` | Sete níveis de ameaça (Inofensivo, Fraco, Equilibrado, Desafio, Perigoso, Letal e Deus), cada um com a própria insígnia, na lista em tamanho real e na legenda que explica ao jogador quanto poder cada uma significa | a abrir | aprovado pelo dono em 29/12/2026 |
| `faccoes.html` | Aba Facções, como o jogador e como o mestre veem: a lista, a facção aberta com os assuntos e os personagens, a ligação secreta, criar e editar, onde o mestre marca na Lore e na ficha, e o campo Solar ou Lunar com o nome Ascensão. Responde ao toque | F20.1 | aprovado em 29/12/2026 |
| `maestrias.html` | Maestrias e perícias da ficha: o card só de leitura, o botão Editar e o formulário de hoje aberto no lugar do card. Os controles do fim trocam o botão (um em cada card ou um só), quem vê e o tamanho da lista. Responde ao toque | F21.1 | **aprovado em 29/12/2026**, com um Editar em cada card; no mesmo dia o dono pediu os cards também no computador |
| `equipamentos-ficha.html` | Equipamentos ativos em Ficha > Itens: o ícone grande à esquerda do nome, a armadura apagada no item sem imagem e a comparação com o card anterior | F21.4 | **aprovado em 30/12/2026** |
| `atualizacao.html` | Atualização do app: o aviso "Versão nova disponível" e a seção "Sobre o app" da aba Sistema, em dia e com versão esperando. No app, na aba Chat, o aviso sobe para não cobrir o campo de mensagem | F21.5 | **aprovado em 30/12/2026** |
| `gera_ameaca.py` | Script que desenha as insígnias, monta `ameaca.html` e, com `--app`, gera `insigniasAmeaca.ts` | | |
| `gera_energia.py` | Script que monta `energia.html` em cima do desenho real da galáxia (`design/energia/gera_galaxia.py`) | | |
| `gera_icones_menu.py` | Script que monta `icones-menu.html`. Os desenhos escolhidos estão em `design/pixel/gera_icones_v2.py` | | |

Todos os modelos combinados estão desenhados e aprovados, incluindo o da origem dos modificadores (F17.11), pedido e aprovado em 26/12/2026. A segunda rodada do céu (`ceu-referencias.html`), feita em 26/12/2026 com as referências do dono, foi aprovada no mesmo dia.

## O que é proposta nova

- **Token de cor `--pm`** (#74A8FF): o azul que o PM já usa hoje, fixo no CSS do cabeçalho, vira token.
- **Frasco com líquido** no lugar do anel de Vida, Estamina e PM, com a marca do nível anterior.
- **Estandarte da facção** pendurado no cabeçalho da ficha, no lugar do selo ao lado do nome.
- **Estrela polar** de quatro pontas nos títulos e no botão principal; a estrela de reset fica com cinco pontas.
- **Abas em pílula** e o **ícone da aba Familiares**: duas estrelas ligadas por uma órbita, uma maior e a companheira dela.
- **Moldura** em 9 fatias com filigrana e joia nos cantos, igual em todas as eras por enquanto.
- **Céu mais vivo** (`ceu.html`, opção 3; escolhido pelo dono em 23/12/2026): nuvens de luz em pixel, mais estrelas ao fundo, duas camadas piscando e uma estrela cadente de vez em quando. Valeu até 26/12/2026. A opção 2 é o que a Ficha tinha quando foi aprovada. Os dois ficam em `modelos.css` (`.ceu--vivo` e `.ceu--simples`) só para a comparação.
- **Céu profundo, planetas e espiral** (`ceu-referencias.html`; aprovado pelo dono em 26/12/2026): a base escura com nebulosa em blocos de pixel, violeta e azul, estrelas miúdas em várias cores e poucas estrelas em cruz, com raios, do formato da estrela polar. Por cima, na era cósmica, planetas na borda (na faixa do alto e no fim da página no celular, nas margens no computador); e, nas telas com espaço livre, a espiral e o clarão. Só as estrelas piscam. O céu profundo é o `.ceu` de `modelos.css`, e todos os modelos usam esse céu; o lugar de cada planeta fica na página do modelo.
- **Ciano na arte do céu** (#3CC6C9 e os tons vizinhos): cor nova, que aparece só nas estrelas, no planeta com anel e na espiral. Não é token: fica dentro das imagens.
- **Energia em movimento** (`energia.html`): planetas girando em 20, 32, 48, 70 e 100 s por volta, galáxia em 75 s, núcleo respirando a cada 5 s e um traço de luz nas órbitas acesas. Tudo em CSS; parado com "reduzir movimento" e no modo sóbrio.
- **Cena da aba** (`.cena` e `.cena-canto`, em `itens.html`): faixa de 124 px no alto no celular (196 px no computador), atrás do título, com a arte encostada à direita e esfumada à esquerda e embaixo; e peça de canto, inteira no computador e bem fraca no fim da página no celular.
- **Diálogo de confirmação** (`.dialogo`): `<dialog>` nativo com a moldura; o foco começa no botão seguro e o perigoso fica em vermelho.
- **Itens no computador em duas colunas:** o formulário à esquerda e a lista à direita (hoje é uma coluna só).
- **Ações do item:** o menu "⋯" fica na linha do nome; Desativar, Transferir e Apagar ficam embaixo, numa linha (hoje ficam todos ao lado do nome).
- **Cabeçalho da ficha e ajuste rápido como peças comuns** (`.cabecalho` e `.ajuste`, em `modelos.css`): o mesmo atalho de Vida, Estamina e PM vai no cabeçalho de toda ficha e em cada cartão de familiar.
- **Cartão de familiar** (`familiares.html`): ícone, nome, nível, raça, o vínculo (corações e nota), os frascos, o atalho e "Abrir ficha". No computador, dois cartões por linha.
- **"Mudar afinidade" no cartão:** abre ali mesmo um campo de 1 a 10. Desde 26/12/2026 só o mestre vê o botão: o jogador vê os corações e não muda a afinidade. A nota do vínculo continua sendo mudada na aba Relações.
- **Ficha do familiar em leitura:** o cabeçalho diz "Ligado a Fulano", com a nota e os corações, e tem o atalho; embaixo, só texto, sem nenhum campo.
- **Familiares do mestre** (`familiares-mestre.html`): cada linha tem o ícone, o nome, a quem está ligado, os corações, a nota e duas ações, "Passar vínculo" e "Desfazer vínculo". "Apagar" fica dentro da ficha, como nos NPCs de hoje.
- **Seletor de personagem** (`.seletor`): a lista abre por cima do que vem depois, ao tocar no campo ou digitar, e não empurra o resto. Mostra 5 resultados e pede para continuar digitando.
- **Contagem da lista** (`.lista-contagem`): "12 familiares" sem busca e "2 de 12" com busca.
- **Selo de morto** (`.pilula--morto`): a caveira com a palavra "Morto". Na linha de lista, o ícone perde a cor (`.linha__icone--morto`). O retrato sem cor ficou um pouco mais claro do que na primeira folha de peças, para ainda dar para ver quem é.
- **Segundo nível de abas** (`.segmento`): um trilho lilás, para não disputar com as pílulas douradas. "Ativas | Arquivadas" nas fichas de PC do mestre, com uma busca só para as duas.
- **Diálogo com saídas empilhadas** (`.dialogo__botoes--pilha`): para "Marcar como morto", que tem duas saídas de texto longo e o "Cancelar".
- **Confirmação forte:** para apagar um PC é preciso digitar o nome dele. O botão "Apagar de vez" fica apagado até o nome conferir, e tocar nele antes explica o que falta.
- **Linha de lista e ficha de leitura como peças comuns** (`.linha`, `.lista-linhas` e `.leitura`, em `modelos.css`): são as mesmas dos Familiares aprovados, que não mudaram.
- **Mensagem do chat** (`.msg`): o ícone e o nome do personagem em cima, o balão com o texto e a hora. As de quem olha ficam à direita, em lilás, sem nome. O mestre aparece em dourado, com a estrela polar no lugar do ícone.
- **Mensagens seguidas e fio do dia** (`.msg--segue` e `.chat__dia`): as da mesma pessoa, com até 5 minutos entre elas, dividem o nome e o ícone; um fio separa "Hoje", "Ontem" e o dia anterior.
- **Conversa ocupando a tela:** a lista rola por dentro e o campo de escrever fica sempre embaixo, acima do menu. No computador, uma coluna de até 880 px.
- **Aviso de mensagem nova** (`.aviso-chat`): o nome e o começo da mensagem, acima do menu no celular e no canto de baixo no computador. O corpo inteiro leva ao Chat. Parte do `Toast` que o app já tem.
- **Contador no menu lateral** (`.nav-selo`): no computador vai para o fim da linha do Chat; no celular continua em cima do ícone.
- **Chave de liga e desliga** (`.chave`): para o que vale na hora, sem botão de salvar. A linha inteira é o alvo do toque e o estado aparece na posição da bolinha. A chave que não pode ser usada fica apagada, com a explicação ao lado (`.chave--parada`).
- **Notificações em Sistema** (`notificacoes.html`): uma seção antes de Aparência, com a chave do aparelho em cima e, embaixo, "O que avisar", com uma chave por assunto. A permissão do celular só é pedida ao ligar a chave do aparelho.
- **Cartão "Próxima sessão"** (`.proxima`): uma faixa no alto da Ficha do jogador, acima do cabeçalho, com o título, a data e a hora. No dia da sessão diz "Hoje" e acende.
- **Data e hora no guia** (`notificacoes-mestre.html`): os dois campos são opcionais e dividem a linha no celular; a lista ganha o grupo "Sem data" e a marca "Jogadores avisados".
- **Aviso da sessão no guia aberto:** a chave "Avisar os jogadores desta sessão" fica num cartão próprio, logo abaixo do Salvar, e não depende dele. Ligar, avisar a mudança e desligar têm confirmação; a de ligar mostra o popup como ele vai sair.
- **Tempo do lembrete no guia:** no mesmo cartão, abaixo da chave, o campo "Lembrete (horas antes da sessão)", curto, com a frase embaixo dizendo o dia e a hora em que o lembrete sai. Vale ao sair do campo, sem o botão Salvar.
- **Cores do núcleo:** três seletores (núcleo, braços e brilho), os atalhos Sol, Lua, Vida e Mar, e "Voltar ao padrão".
- **Divisão de status na ficha do familiar** (`familiares-divisao.html`): uma moldura que só o mestre vê, com a chave "Divide status com quem acompanha", a porcentagem, o sentido num trilho ("Recebe", "Dá" e "Os dois") e "O que divide". Uma frase embaixo diz a regra como ficou; o jogador vê só essa frase.
- **"O que divide"** (`.alvo`, no próprio modelo): um botão de apertar para cada atributo e para Vida, Estamina e PM, feito com a pílula `.aba` e `aria-pressed`. O marcado fica dourado e ganha o sinal de conferido, desenhado em CSS. "Marcar tudo" e "Limpar" são atalhos. São quatro por linha no celular e oito no computador.
- **Parcela com a origem** (`.parcela`): uma pílula dourada com o ícone de Familiares, o valor e o nome de quem veio ("+4 de Brasa"). Fica embaixo do total do atributo, junto do valor base, e na conta de cada máximo, junto do valor próprio. Ninguém edita. A peça está em `modelos.css` e na folha de peças.
- **"O que este vínculo dá"** no cartão de familiar: o bônus de afinidade em duas linhas e o que a divisão dá ao personagem, atributo por atributo.
- **Origem de cada modificador na Ficha** (`ficha-origens.html`): a mesma parcela, com o ícone do tipo de origem: equipamento, familiar, maestria e bônus manual. No cartão do atributo entra a linha "Total" com uma pílula por origem; sem nada a mais, o cartão fica como no modelo aprovado. Na tabela de Passivos, uma linha embaixo de cada valor diz de onde veio o bônus, e a tabela ganha Ações rápidas e Ações por turno.
- **"Calculado" e "Bônus"** nessa tabela: "Calculado" é o que a ficha dá sozinha, com os atributos base, e "Bônus" é tudo o que vem de fora. No app de hoje, o "Calculado" já conta o atributo com o equipamento. O que sobe porque um atributo subiu ganha pílula própria ("+640 pela CON de Anel do Vigor", "+75 kg pela FOR a mais").
- **Parcela que tira** (`.parcela--menos`): sem o ouro e com o sinal de menos.
- **"de equipamento"**: para quem não vê os itens, eles viram uma pílula só, sem nome.
- **Bônus de afinidade no cabeçalho da ficha do familiar,** abaixo dos corações, e a tabela das faixas na aba Familiares, recolhida.
- **Trilho como escolha única** (`.segmento` com `aria-checked`, em `modelos.css`): além de segundo nível de abas, o trilho serve para escolher uma entre poucas opções. As setas do teclado trocam a opção.

## Decisões do dono sobre os modelos (23 a 26/12/2026)

- **Sem o castelo com o Sol e a Lua** no alto da Ficha: o dono não gostou e escolheu só o céu.
- **O símbolo de Familiares não é uma patinha de pet.** Familiar não é só bicho.
- **A Ficha do PC não mostra "Equilibrado":** o jogador não precisa ver o próprio nível de ameaça (F17.2). O "Poder total" continua.
- **Céu mais vivo:** entre o céu de três camadas e a versão com nuvens de luz e estrela cadente, o dono escolheu a mais viva.
- **Referências para o fundo (26/12/2026):** o dono mandou seis imagens do espaço, em pixel art (`design/referencias/2026-12-26-fundo-*.jpg`), e pediu o modelo com essa direção. `ceu-referencias.html` foi feito no mesmo dia, e o dono aprovou: o céu profundo fica atrás de todas as telas, no lugar do mais vivo, com os planetas na borda na era cósmica e a espiral nas telas com espaço livre. Com a aprovação ficam valendo as escolhas do modelo (item 6 do plano). Os modelos já aprovados ganharam o céu novo sem nenhuma outra mudança: a caixa e o estilo de todos os elementos foram comparados antes e depois.
- **Itens aprovado:** com o computador em duas colunas e as ações do item numa linha, embaixo do nome. A cena continua sendo desenho de marcação até a arte vir da IA.
- **Familiares aprovado (24/12/2026):** a aba da ficha e a lista do mestre, com "Passar vínculo" e "Desfazer vínculo" na linha, "Apagar" dentro da ficha, a nota do vínculo mudada na aba Relações e o seletor abrindo por cima. Com a aprovação entrou a regra que o modelo seguia: um NPC que já tem familiares não virava familiar de alguém.
- **Um familiar pode ter familiares (26/12/2026):** a pedido do mestre, o dono tirou essa regra. No modelo do mestre, "Ligar NPC" oferece também o NPC que já tem familiares, e "Ligar a" oferece também quem já é familiar. Fica de fora só quem fecharia um círculo. Ao passar ou desfazer o vínculo de quem tem familiares, o diálogo avisa que eles continuam ligados. O exemplo é Fagulha, familiar de Brasa.
- **Um PC também pode ser ligado (26/12/2026):** o dono decidiu que o controle forçado é narrativa do jogo, e que no app é um vínculo normal. No modelo do mestre, "Ligar NPC" virou "Ligar personagem" e oferece NPCs e PCs sem vínculo. A linha do PC ligado diz "PC: a ficha continua com o jogador dele", e ao desfazer o vínculo ele continua na lista de PCs. O exemplo é Kael, ligado a Capitã Mirela. No modelo do jogador, o cartão de um PC ligado é igual ao dos outros familiares: o dono decidiu que o jogador lê a ficha e usa o atalho, como num pacto forçado.
- **Só o mestre muda a afinidade (26/12/2026):** "Mudar afinidade" saiu do cartão que o jogador vê em `familiares.html`. O mestre continua vendo o botão no mesmo cartão. O desenho do botão está agora em `familiares-divisao.html`, na visão do mestre.
- **Segunda entrega dos Familiares (26/12/2026):** o dono pediu o modelo depois de responder às leituras da divisão de status, e confirmou que Vida, Estamina e PM nascem fora da divisão. Depois de ver o modelo, pediu para escolher qualquer atributo e qualquer status a dividir, no lugar das duas opções fixas, e o bloco foi refeito no mesmo dia. Gostou da parcela com a origem e pediu que ela valha para tudo o que modifica atributos (F17.11). O mestre confirmou que os 2% dos multiplicadores crescem a cada dois níveis, como o 1,5%, e que os bônus de familiares diferentes não somam: vale o de um só. O dono aprovou o modelo em 26/12/2026, depois do bloco refeito.
- **Origem dos modificadores (26/12/2026):** o dono pediu o modelo logo depois de aprovar a segunda entrega dos Familiares. O dono aprovou `ficha-origens.html` no mesmo dia, com as escolhas do modelo (item 20 do plano). A parcela foi para `modelos.css`, para os dois modelos usarem a mesma, e passou a quebrar a linha quando o nome é comprido.
- **Arquivados aprovado (24/12/2026):** Personagens do jogador e as fichas de PC do mestre. Com a aprovação ficam valendo as escolhas do modelo: a linha de um morto não leva o brasão de ameaça, nem nas listas nem nas Relações; "Desarquivar" e "Apagar" ficam na linha das Arquivadas e dentro da ficha do morto, e "Marcar como morto" continua só dentro da ficha aberta; e a recusa de desarquivar aparece antes da confirmação, dizendo qual é o PC ativo do jogador.
- **Chat aprovado (24/12/2026):** a conversa com o ícone e o nome de cada personagem e o mestre como "Mestre". Com a aprovação ficam valendo as escolhas do modelo: a conversa ocupa a tela inteira, com o campo de escrever embaixo; mensagens seguidas da mesma pessoa dividem o nome e o ícone, e um fio separa os dias; o jogador sem personagem vivo fala com o selo de morto; o aviso na tela fica acima do menu no celular e no canto de baixo no computador, um por vez, por 6 segundos; e o popup do celular ganha o título "Chat da mesa", com "Nova mensagem do Mestre" para o mestre.

- **Notificações aprovado (25/12/2026):** a seção em Sistema, o cartão "Próxima sessão" e o aviso no Guia do mestre. Com a aprovação ficam valendo as escolhas do modelo: o cartão "Próxima sessão" fica no alto da Ficha, acima do cabeçalho, não aparece sem sessão avisada e some no fim do dia da sessão; o mestre não recebe aviso de sessão e vê em Sistema só a chave do aparelho e a do Chat; o aviso de mudança leva o título do guia e "Nova data: domingo, 27/12, às 19h", na mesma chave de "Sessão marcada"; desligar pede confirmação, e os jogadores não recebem aviso de que a sessão saiu; a chave do guia fica parada sem data ou sem hora, com mudança por salvar e em sessão que já passou; a hora só vale com a data; a cópia de "Duplicar" nasce com o aviso desligado; e a chave "Lembrete da sessão" só aparece em Sistema quando o lembrete (F18.2) chegar.
- **Lembrete com tempo editável (25/12/2026):** junto com a aprovação, o dono pediu que o lembrete deixasse de ser fixo em 6 horas. Quem escolhe é o mestre, em cada sessão, digitando o número de horas. O jogador continua só ligando e desligando o lembrete em Sistema. Em 26/12/2026 o dono confirmou o campo como está no modelo:
  - **Limites:** horas inteiras, de 1 a 72 (três dias). Nasce em 6. Não há a opção "sem lembrete".
  - **Onde fica:** no cartão do aviso, abaixo da chave. Só aparece quando o guia tem data e hora e a sessão ainda não passou.
  - **Vale ao sair do campo,** sem o botão Salvar. Mudar o tempo não manda nada aos jogadores, mesmo com a sessão já avisada.
  - **Sem tempo para o lembrete:** se a sessão começar em menos horas do que o escolhido, não há lembrete, e a tela diz isso.
  - **Depois que o lembrete sai,** o campo dá lugar à frase "O lembrete saiu …". Se a data ou a hora mudar, o lembrete é refeito e o campo volta.
  - **Duplicar** leva também o tempo do lembrete.
  - **Texto do lembrete conforme a distância:** no mesmo dia, "Hoje às 20h"; na véspera, "Amanhã às 20h"; antes disso, o dia ("Sábado, 26/12, às 20h"). O título do guia vai embaixo.
- **Aviso de "sessão cancelada":** o modelo foi aprovado sem ele. Fica como ideia para depois, se o dono quiser.
- **Energia aprovado (26/12/2026):** o painel em movimento e as três cores do núcleo. Com a aprovação ficam valendo os tempos do modelo (planetas em 20, 32, 48, 70 e 100 s por volta, galáxia em 75 s, núcleo respirando a cada 5 s), o traço de luz nas órbitas acesas, o brilho do planeta novo, os atalhos Sol, Lua, Vida e Mar e o "Voltar ao padrão". A conta que clareia a cor escura continua sendo um exemplo: a definitiva é da F16.11.
- **Biblioteca aprovado (28/12/2026):** os dois medidores de espaço (imagens e dados), as cores a partir de 80% e 95%, o filtro de uso, a ordem "Maiores" e o detalhe da imagem com onde ela é usada.
- **Ícones do menu e da ficha (29/12/2026):** o dono pediu um livro aberto em Conhecimentos, uma página com uma pena em Anotações, um aperto de mãos em Relações, um baú em Itens do menu e uma armadura com espada cruzada em Itens da ficha. Na primeira rodada, os dedos mal apareciam, e a armadura tinha ombreiras e saiote: ele pediu só o peito e a espada. Escolheu as mãos B (de frente, com os quatro dedos embaixo) e a armadura B (o peitoral inteiro, com a espada no canto). No mesmo dia, aceitou as duas pessoas em Personagens e o aperto de mãos também no título de Relações, no lugar do coração.

## O que é marcação

- O **retrato** é um boneco genérico.
- Os **números** da ficha são de exemplo.
- A **cena** e a **peça de canto** de Itens (baú, velas, cristais e poção) são desenhos de marcação feitos por script: mostram o lugar e o tamanho. A arte de verdade vem da IA, pelo roteiro de fundos (F16.7).
- Os **itens** da lista e as imagens deles (espadas cruzadas e poção) são de exemplo.
- Os **ícones dos familiares** (um espírito de chama e um espírito da noite) são desenhos de marcação, e os **nomes** das listas são de exemplo.
- Em `arquivados.html` e `arquivados-mestre.html`, os **nomes**, os **e-mails** e os **números** são de exemplo. O **brasão de ameaça** é o que o app já tem, redesenhado por cima só para mostrar onde ele fica. A **ficha aberta do mestre** aparece resumida: só o cabeçalho e as ações de arquivo.
- Em `chat.html`, os **nomes** e as **mensagens** são de exemplo, e os **ícones** são o mesmo boneco de marcação em cinco cores. O **popup do celular** é um desenho: quem desenha de verdade é o sistema do aparelho. Um script faz a conversa responder, e os **controles** no fim da página fazem chegar mensagens. O modelo não toca o bipe.
- Em `notificacoes.html` e `notificacoes-mestre.html`, os **títulos** dos guias são de exemplo e o **relógio** está parado em quinta, 24/12/2026, 18h30. A **pergunta de permissão** e os **popups** são desenhos: quem mostra de verdade é o sistema do aparelho. As outras seções de Sistema, o resto da Ficha e as seções do guia aparecem só como uma linha tracejada ("como hoje"). Um script faz as chaves e os diálogos responderem, e os **atalhos** no fim de cada página abrem os outros estados.
- Em `familiares.html`, `familiares-mestre.html`, `arquivados.html` e `arquivados-mestre.html`, um script liga os botões só para o modelo responder; no app isso é dos componentes. As listas são montadas por esse script, com 5 linhas por página para caber (no app são 20).
- Em `familiares-divisao.html`, os **nomes** e os **números** são de exemplo: os máximos próprios são os dos outros modelos, e as parcelas seguem as contas do Códice (item 19 do plano). A barra **"Ver como"**, no alto, é só do modelo: troca entre o que o mestre vê e o que o jogador vê. Um script faz as contas e liga os controles só para o modelo responder; no app isso é das contas da ficha e dos componentes. O ajuste rápido, os frascos do cartão e os campos de editar a ficha aparecem só como uma linha tracejada ("como no modelo aprovado").
- Em `ficha-origens.html`, os **itens**, a **maestria** e os **bônus** são inventados, e a ficha usa os números da tabela "Em números" do item 19 do plano (nível 127, um reset), diferentes dos de `ficha.html`. Os **ícones** de maestria (espadas) e de bônus manual (lápis) reaproveitam desenhos que já existem; o desenho próprio fica para a tarefa. A **barra tracejada** do alto é só do modelo: liga e desliga cada origem e troca para a visão de quem não vê os itens. Um script faz as contas só para o modelo responder; no app isso é das contas da ficha. Os campos da ficha estão parados, como em `ficha.html`.
- Em `maestrias.html`, os **nomes** e os **efeitos** são inventados, com o tamanho dos de uma ficha da mesa. Um script liga os botões só para o modelo responder: a alça de arrastar está parada, e o texto não salvo se perde ao recarregar a página ou trocar um controle.
- Em `ceu-referencias.html`, os **painéis** de cada janela servem só para mostrar o céu atrás de texto, e a **posição dos planetas** é um exemplo: no app ela depende do tamanho da tela. A arte é própria, desenhada por script; as seis imagens de referência não aparecem na página.
- Em `biblioteca.html`, os totais do estado "Hoje" são os lidos em 28/12/2026; as **imagens**, os **nomes** e os outros **números** são de exemplo. O **ícone** do menu (`arte/icone-biblioteca-*.svg`) é provisório. Os botões "Hoje", "Quase cheio" e "Sem leitura", nas notas, trocam o estado dos medidores.
- Em `energia.html`, um script pequeno liga os campos ao desenho só para o modelo responder; no app isso é do componente. A conta que clareia a cor escura é um exemplo: a definitiva é da F16.11.

## Refazer a arte

```
python design/modelos/gera_arte.py design/modelos/arte
python design/modelos/gera_ceu.py design/modelos/arte
python design/modelos/gera_energia.py design/modelos/energia.html
python design/modelos/gera_icones_menu.py design/modelos/icones-menu.html
```

O segundo comando desenha a arte do céu da segunda rodada. O terceiro monta a página da Energia de novo, e o quarto, a dos ícones; elas não são editadas à mão.

Os PNG saem no tamanho da arte (1 pixel do desenho = 1 pixel do arquivo). As páginas ampliam em múltiplos inteiros com `image-rendering: pixelated`: 2x no celular, 2x ou 3x no computador. No céu da segunda rodada, a nebulosa, a espiral e o clarão são ampliados 4x, para o bloco ficar grosso.
