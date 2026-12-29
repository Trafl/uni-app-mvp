// Guias curtos de "como usar esta aba" (backlog F11.3). Cada chave
// corresponde a uma aba do app; o conteúdo é markdown renderizado
// pelo MarkdownTexto dentro do painel do botão "?".

export const GUIA_ABAS = {
  // ---- mestre ----
  jogadores:
    'Cadastre aqui o e-mail Google de cada jogador. Quem não estiver ' +
    'cadastrado não entra no app. Embaixo ficam as contas já cadastradas, ' +
    'com busca pelo e-mail.',
  fichas:
    'Gerencie as fichas de PC e NPC: crie, arquive e abra cada ficha. ' +
    'Dentro da ficha você edita atributos, passivos, itens, relações, ' +
    'anotações e libera partes dela para os jogadores. As pílulas dizem de ' +
    'onde veio cada valor a mais ou a menos. O botão "Cálculos", ' +
    'no cabeçalho, abre as regras e a conta daquela ficha.',
  npcs:
    'Cadastre e edite os NPCs da mesa. Use o painel de liberação para ' +
    'mostrar um NPC (ou partes dele) para um jogador específico. ' +
    'Os filtros separam os liberados dos não liberados. Quem está ligado a ' +
    'um personagem fica na aba Familiares. Dentro da ficha, "Cálculos" abre ' +
    'as regras e a conta daquele NPC.',
  familiares:
    'Familiar é quem está ligado a um personagem e anda com ele: um NPC ou ' +
    'outro PC. "Novo familiar" cria um NPC já ligado, e "Ligar personagem" ' +
    'liga quem já existe. Em cada linha, passe o vínculo para outro ou ' +
    'desfaça. A busca acha pelo nome e por quem está ligado. Na ficha do ' +
    'familiar, "Divisão de status" faz um receber parte dos atributos do outro.',
  armazem:
    'O armazém guarda os itens da campanha. Cadastre itens aqui e use ' +
    '"Entregar" para mandar cada um à ficha de um PC ou NPC. ' +
    'Em cada equipamento, "Editar efeitos" cadastra os bônus que a ficha ' +
    'calcula; o editor sugere efeitos lidos do texto do bônus. ' +
    'No menu "⋯", "Apagar de vez" remove o item para sempre.',
  faccoes:
    'As facções da campanha, com os documentos da lore e os personagens de ' +
    'cada uma. Crie a facção, abra e use "Adicionar documento ou personagem". ' +
    'O jogador só vê a facção quando algo dela já está liberado para ele. ' +
    'Com "Ligação secreta", ninguém além de você vê aquela ligação.',
  biblioteca:
    'Aqui você vê quanto espaço ainda resta no banco de imagens e no banco ' +
    'de dados, e todas as imagens da campanha. Toque numa imagem para ver o ' +
    'tamanho, quem enviou e onde ela é usada, ou para apagar. Para abrir ' +
    'espaço, ordene por "Maiores" ou escolha "Sem uso".',
  lore:
    'A lore é a enciclopedia do mundo: monte a árvore de pastas e ' +
    'documentos, use a linha do tempo para ordenar por ano, busque ' +
    'por título e libere documentos para cada ficha de PC. Digite / ' +
    'no texto para linkar outros documentos, personagens e itens. Um ' +
    'documento com texto abre em "Visualizar"; para mudar, toque em "Editar".',
  guia:
    'O guia da aventura organiza a próxima sessão: sinopse, objetivos, ' +
    'cenas, NPCs, lore, itens e checklist. Um guia por sessão; use ' +
    '"Duplicar" para reaproveitar um modelo. A data é opcional. Com data e ' +
    'hora salvas, "Avisar os jogadores desta sessão" manda só o título, a ' +
    'data e a hora, e um lembrete sai antes da sessão, no tempo que você escolher.',
  sistema:
    'PDFs do sistema de jogo e links de atalhos ficam aqui — o jogador ' +
    'só lê, quem envia e organiza é o mestre. Em Notificações, ligue os ' +
    'avisos neste aparelho. No fim da página está o ' +
    'manual completo de uso do app.',
  chat: 'Conversa em tempo real com os jogadores. Cada um aparece com o nome ' +
    'do personagem, e você, como "Mestre". As mensagens ficam só no seu ' +
    'aparelho, somem depois de 2 dias e não são entregues a quem estava ' +
    'offline. Em outra aba, um aviso mostra a mensagem nova; toque nele para ' +
    'abrir o Chat. Com o app fechado, só avisa quem ligou as ' +
    'notificações em Sistema.',
  // ---- jogador ----
  'ficha-jogador':
    'Sua ficha de personagem: atributos, passivos, recursos, itens, ' +
    'relações e anotações. Use as sub-abas para navegar entre os blocos. ' +
    'Ao rolar, o nome e os frascos ficam numa faixa no alto. ' +
    'As pílulas dizem de onde veio cada valor a mais ou a menos. ' +
    'Se alguém estiver ligado ao seu personagem, aparece também a sub-aba ' +
    'Familiares, com o que cada vínculo dá. Quando o mestre avisa uma ' +
    'sessão, o cartão "Próxima sessão" aparece no alto.',
  'itens-jogador':
    'Itens que o personagem carrega. Crie um item ou pegue um pelo ID; em cada um, ' +
    'ative, desative ou transfira para o personagem de outro jogador. ' +
    'A CON de um equipamento só aumenta Vida e Estamina com a marca ligada no efeito. ' +
    'Os efeitos de um equipamento ativo (pílulas no item) entram sozinhos na ficha; ' +
    'use "Editar efeitos" no equipamento para cadastrá-los. ' +
    '"Apagar" devolve o item ao armazém do mestre; pelo ID você pega de volta.',
  'conhecimentos-jogador':
    'Sua aba Lore: conhecimentos que você anotou e os documentos da lore que o mestre liberou para a sua ficha.',
  'relacoes-jogador':
    'Relações do personagem com NPCs e outros PCs liberados. Para criar ' +
    'uma, digite parte do nome em "Relacionar com" e escolha na lista. ' +
    'A afinidade com um familiar só o mestre muda.',
  'anotacoes-jogador':
    'Esta tela ainda está em construção. Suas anotações ficam na aba Ficha, ' +
    'na sub-aba Anotações: com texto, elas abrem em "Visualizar"; para mudar, ' +
    'toque em "Editar".',
  'npcs-jogador':
    'PCs dos outros jogadores e NPCs que o mestre liberou. O seu PC fica ' +
    'na aba Ficha. Em "Arquivados" ficam os mortos, com a caveira, e entre ' +
    'eles os seus personagens antigos. Abra cada um para ver a ficha.',
  'faccoes-jogador':
    'As facções que você já descobriu. Abra uma para ver juntos os assuntos da ' +
    'lore e os personagens dela que você conhece. A lista cresce conforme o ' +
    'mestre libera documentos e NPCs.',
  'biblioteca-jogador':
    'As imagens que você pode ver: a pixel art compartilhada, as que você enviou ' +
    'e as de conteúdo liberado para você. "Enviar imagem" guarda uma nova; a pixel ' +
    'art enviada fica disponível a todos. Só o mestre apaga. No alto, quanto espaço ' +
    'ainda resta no banco de imagens e no banco de dados.',
  'sistema-jogador':
    'PDFs do sistema de jogo e atalhos da campanha. Você só visualiza ' +
    'e abre — quem organiza é o mestre. Em Notificações, ligue os avisos ' +
    'neste aparelho e escolha os assuntos. No fim da página está o manual ' +
    'de uso do app.',
  'chat-jogador':
    'Conversa em tempo real com o mestre e os outros jogadores. Você aparece ' +
    'com o nome do seu personagem. O histórico fica neste aparelho e some ' +
    'depois de 2 dias. O que chegar com o app fechado aparece ao abrir, se for ' +
    'das últimas 12 horas. Em outra aba, um aviso mostra a mensagem nova; toque ' +
    'nele para abrir o Chat. Com o app fechado, só avisa quem ligou as ' +
    'notificações em Sistema.',
} as const;

export type ChaveGuiaAba = keyof typeof GUIA_ABAS;

// Sub-abas da ficha (AbasFicha): guias curtos por seção.
export const GUIA_SUBABAS_FICHA = {
  ficha: 'Dados principais do personagem: atributos, passivos, recursos e maestrias.',
  itens: 'Itens que o personagem carrega, com os equipamentos ativos em cima.',
  conhecimentos:
    'Sua aba Lore: conhecimentos que você anotou e os documentos da lore que o mestre liberou para a sua ficha.',
  relacoes: 'Relações do personagem com NPCs e outros PCs liberados.',
  anotacoes: 'Anotações livres do jogador sobre o personagem e a aventura.',
  'notas-mestre': 'Anotações do mestre sobre este personagem. Só leitura para você.',
} as const;
