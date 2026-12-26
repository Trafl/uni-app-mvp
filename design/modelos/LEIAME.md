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
| `ceu.html` | Céu: o de hoje, a primeira versão (aprovada com a Ficha) e o mais vivo, lado a lado | F16.7 | **o dono escolheu o mais vivo em 23/12/2026** |
| `energia.html` | Painel de Energia em movimento, com as três cores do personagem. Responde aos campos | F16.5, F16.11 | **aprovado em 26/12/2026** |
| `itens.html` | Aba Itens do jogador: cena no alto e peça de canto (desenho de marcação), lista com o botão Apagar e a confirmação, descrição com Editar e Visualizar | F16.7, F17.5, F16.9 | **aprovado em 23/12/2026** |
| `familiares.html` | Aba Familiares da ficha, como o jogador vê: um cartão por familiar, com o vínculo, a Vida, a Estamina e o PM, o atalho e "Mudar afinidade"; e a ficha do familiar, só de leitura. Responde ao toque | F17.3 | **aprovado em 24/12/2026** |
| `familiares-mestre.html` | Pílula Familiares nas Fichas do mestre: lista com busca, contagem e paginação, e os diálogos de criar, ligar, passar e desfazer o vínculo, com o seletor de personagem. Responde ao toque | F17.3, F17.8 | **aprovado em 24/12/2026** |
| `arquivados.html` | Personagens como o jogador vê: a pílula "Arquivados", a lista dos mortos com a marca, "Jogadores" só com os vivos e sem o PC de quem olha, a ficha de um morto em leitura e a marca nas Relações. Responde ao toque | F17.1, F17.6 | **aprovado em 24/12/2026** |
| `arquivados-mestre.html` | Fichas de PC do mestre: "Ativas | Arquivadas" e os diálogos de marcar como morto, desarquivar e apagar. Responde ao toque | F17.1 | **aprovado em 24/12/2026** |
| `chat.html` | Chat da mesa: a conversa com o ícone e o nome de cada personagem, o mestre como "Mestre", o fio dos dias e a frase dos 2 dias; e, fora do Chat, o aviso na tela, o contador do menu e o texto do popup. Responde ao toque | F18.3 | **aprovado em 24/12/2026** |
| `notificacoes.html` | Notificações, o que cada um recebe e configura: a seção em Mais > Sistema (a chave do aparelho e uma chave por assunto), o cartão "Próxima sessão" no alto da Ficha do jogador e o texto dos popups. Responde ao toque | F18.1, F18.2 | **aprovado em 25/12/2026** |
| `notificacoes-mestre.html` | Notificações no Guia do mestre: data e hora opcionais, o grupo "Sem data", a chave "Avisar os jogadores desta sessão" com a confirmação do texto exato, "Jogadores avisados em …", "Avisar a mudança" e o campo com o tempo do lembrete. Responde ao toque | F18.1, F18.2 | **aprovado em 25/12/2026**; o campo do lembrete, pedido pelo dono, foi confirmado em 26/12/2026 |
| `modelos.css` | Estilo compartilhado dos modelos | | |
| `gera_arte.py` | Script que desenha a arte em pixel de `arte/` | | |
| `gera_energia.py` | Script que monta `energia.html` em cima do desenho real da galáxia (`design/energia/gera_galaxia.py`) | | |

Todos os modelos combinados estão desenhados e aprovados pelo dono.

## O que é proposta nova

- **Token de cor `--pm`** (#74A8FF): o azul que o PM já usa hoje, fixo no CSS do cabeçalho, vira token.
- **Frasco com líquido** no lugar do anel de Vida, Estamina e PM, com a marca do nível anterior.
- **Estandarte da facção** pendurado no cabeçalho da ficha, no lugar do selo ao lado do nome.
- **Estrela polar** de quatro pontas nos títulos e no botão principal; a estrela de reset fica com cinco pontas.
- **Abas em pílula** e o **ícone da aba Familiares**: duas estrelas ligadas por uma órbita, uma maior e a companheira dela.
- **Moldura** em 9 fatias com filigrana e joia nos cantos, igual em todas as eras por enquanto.
- **Céu mais vivo** (`ceu.html`, opção 3; escolhido pelo dono): nuvens de luz em pixel, mais estrelas ao fundo, duas camadas piscando e uma estrela cadente de vez em quando. Todos os modelos usam esse céu; a opção 2 é o que a Ficha tinha quando foi aprovada.
- **Energia em movimento** (`energia.html`): planetas girando em 20, 32, 48, 70 e 100 s por volta, galáxia em 75 s, núcleo respirando a cada 5 s e um traço de luz nas órbitas acesas. Tudo em CSS; parado com "reduzir movimento" e no modo sóbrio.
- **Cena da aba** (`.cena` e `.cena-canto`, em `itens.html`): faixa de 124 px no alto no celular (196 px no computador), atrás do título, com a arte encostada à direita e esfumada à esquerda e embaixo; e peça de canto, inteira no computador e bem fraca no fim da página no celular.
- **Diálogo de confirmação** (`.dialogo`): `<dialog>` nativo com a moldura; o foco começa no botão seguro e o perigoso fica em vermelho.
- **Itens no computador em duas colunas:** o formulário à esquerda e a lista à direita (hoje é uma coluna só).
- **Ações do item:** o menu "⋯" fica na linha do nome; Desativar, Transferir e Apagar ficam embaixo, numa linha (hoje ficam todos ao lado do nome).
- **Cabeçalho da ficha e ajuste rápido como peças comuns** (`.cabecalho` e `.ajuste`, em `modelos.css`): o mesmo atalho de Vida, Estamina e PM vai no cabeçalho de toda ficha e em cada cartão de familiar.
- **Cartão de familiar** (`familiares.html`): ícone, nome, nível, raça, o vínculo (corações e nota), os frascos, o atalho e "Abrir ficha". No computador, dois cartões por linha.
- **"Mudar afinidade" no cartão:** abre ali mesmo um campo de 1 a 10. A nota do vínculo continua sendo mudada na aba Relações.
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

## Decisões do dono sobre os modelos (23 a 26/12/2026)

- **Sem o castelo com o Sol e a Lua** no alto da Ficha: o dono não gostou e escolheu só o céu.
- **O símbolo de Familiares não é uma patinha de pet.** Familiar não é só bicho.
- **A Ficha do PC não mostra "Equilibrado":** o jogador não precisa ver o próprio nível de ameaça (F17.2). O "Poder total" continua.
- **Céu mais vivo:** entre o céu de três camadas e a versão com nuvens de luz e estrela cadente, o dono escolheu a mais viva.
- **Itens aprovado:** com o computador em duas colunas e as ações do item numa linha, embaixo do nome. A cena continua sendo desenho de marcação até a arte vir da IA.
- **Familiares aprovado (24/12/2026):** a aba da ficha e a lista do mestre, com "Passar vínculo" e "Desfazer vínculo" na linha, "Apagar" dentro da ficha, a nota do vínculo mudada na aba Relações e o seletor abrindo por cima. Com a aprovação entra a regra que o modelo já seguia: um NPC que já tem familiares não vira familiar de alguém.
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
- Em `energia.html`, um script pequeno liga os campos ao desenho só para o modelo responder; no app isso é do componente. A conta que clareia a cor escura é um exemplo: a definitiva é da F16.11.

## Refazer a arte

```
python design/modelos/gera_arte.py design/modelos/arte
python design/modelos/gera_energia.py design/modelos/energia.html
```

O segundo comando monta a página da Energia de novo; ela não é editada à mão.

Os PNG saem no tamanho da arte (1 pixel do desenho = 1 pixel do arquivo). As páginas ampliam em múltiplos inteiros com `image-rendering: pixelated`: 2x no celular, 2x ou 3x no computador.
