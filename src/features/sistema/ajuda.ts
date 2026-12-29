import type { Papel } from '../auth/papel';

// F8.4 — manual do papel dentro da aba Sistema de jogo e ajuda.
// Os manuais completos ficam no README (F11.1); aqui vai a versão
// resumida de uso, por papel.

export const MANUAL_MESTRE = `## Manual do mestre

### Navegação
A barra tem **Fichas**, **Lore**, **Chat** e **Guia**. Em **Mais** ficam **Armazém**, **Facções**, **Biblioteca** e **Sistema**, com o botão **Sair** no fim de Sistema.

### Contas
Em **Fichas > Contas**, cadastre jogadores pelo e-mail da conta Google. Eles passam a poder criar a própria ficha de PC. Embaixo, **Contas cadastradas** mostra quem já pode entrar, com busca pelo e-mail.

### Fichas
Em **Fichas**, as abas **PCs** e **NPCs** listam as fichas. Em **PCs**, **Ativas** e **Arquivadas** separam os vivos dos mortos, com uma busca só para as duas. Em **NPCs**, **Todos**, **Liberados** e **Não liberados** filtram a lista. Ao abrir uma ficha e voltar, a busca e a página continuam como estavam. Crie e gerencie fichas de PC e NPC. O nível de ameaça é calculado contra a **Referência de ameaça**, um PC que você escolhe, e aparece como uma insígnia: Inofensivo, Fraco, Equilibrado, Desafio, Perigoso, Letal ou Deus. O cartão da ficha ganha a cor do nível. Toque na insígnia, ou em **Entenda os níveis**, para ver quanto poder cada uma significa. No painel **Recursos** da ficha, a **Raça** é um texto livre de até 40 letras, que aparece ao lado da classe; o jogador a vê quando os atributos estão liberados. O que soma ou tira de um valor aparece numa pílula com a origem (equipamento, maestria ou a nota do bônus manual): no atributo, embaixo do **Total**, e nos passivos, em que **Calculado** é o que a ficha dá sozinha e **Bônus**, tudo o que vem de fora. **Registrar reset**, no mesmo painel, guarda na base o que a ficha ganhou por nível, soma um reset e volta para o nível 1; os pontos de atributo e a maestria você põe à mão. O teto e o excedente de PM são calculados pelo nível energético e pela categoria.

**Cálculos**, no cabeçalho de qualquer ficha, abre a cola das contas: cada regra do Códice numa frase e, em **Nesta ficha**, a conta daquele personagem. Ela fica aberta enquanto você edita, e a conta muda quando você salva. No fim, a **Consulta de mesa** traz os dados, os custos de Estamina, o custo real de PM, o dano mágico com o Fator do Nível e a recuperação de PM. O jogador não vê o botão.

**Marcar como morto**, dentro da ficha do PC, leva a ficha para **Arquivadas**, com a caveira e a palavra **Morto**, e ela fica só para leitura do jogador. Se o PC tiver itens, o app pergunta na hora: devolver ao armazém ou deixar na ficha. Em **Arquivadas**, **Desarquivar** devolve a ficha ao jogador, se ele não tiver outro PC ativo, e **Apagar** some com ela para sempre: os itens voltam ao armazém, e você confirma digitando o nome do PC.

### Importar ficha
Em **Fichas > PCs** ou **NPCs**, **Importar JSON** cria uma ficha nova a partir do JSON que uma IA monta com o playbook (link na gaveta). PC sempre vai no e-mail de um jogador cadastrado e sem PC ativo; ao entrar, ele já cai nessa ficha. Toque em **Conferir** antes de importar; nada é substituído.

### NPCs
Fichas de NPC ficam ocultas até você liberar. Marque "visível ao jogador" nos textos e itens que o jogador pode ver. O nível de ameaça aparece para o jogador só se você liberar.

### Familiares
Familiar é quem está ligado a um personagem e anda com ele: um NPC ou outro PC. Em **Fichas > Familiares**, **Novo familiar** cria um NPC já ligado, e **Ligar personagem** liga quem já existe, com uma nota e a afinidade de 1 a 10. **Passar vínculo** liga a outro; **Desfazer vínculo** devolve o NPC à lista de **NPCs**. Um familiar pode ter os próprios familiares. O jogador lê a ficha inteira do familiar do PC dele, mesmo sem você liberar o NPC, e mexe só na Vida, na Estamina e no PM. Na ficha do personagem, a sub-aba **Familiares** mostra todos, e só você tem **Mudar afinidade**. Quando você liga um familiar a um PC, ou passa o vínculo para ele, o jogador desse PC recebe um aviso no celular, se tiver ligado.

Cada familiar tem as próprias **cores de energia**. Na ficha dele, no painel **Energia**, escolha o núcleo, os braços e o brilho e use **Salvar energia**; o jogador vê as cores na leitura da ficha. Se você desfizer o vínculo de um NPC, a galáxia dele volta ao padrão, e as cores ficam guardadas para quando ele for ligado de novo.

No alto da ficha do familiar, só você vê a **Divisão de status**. Ligue a chave, escolha a porcentagem de 1 a 100 (ela começa em 0, sem dividir nada) e se o familiar recebe, dá ou os dois. Em **O que divide**, marque os atributos e, se quiser, a Vida, a Estamina e o PM. Vale na hora, e quem cede não perde nada. Os atributos usam o valor base; a CON recebida não aumenta Vida nem Estamina. Cada valor recebido aparece na ficha com o nome de quem deu. Passar ou desfazer o vínculo desliga a divisão.

O **bônus de afinidade** aparece no cartão, na ficha do familiar e em **Cálculos**. O app mostra e não soma: aplique na mesa. Com vários familiares, vale o bônus de um só.

### Armazém
Guarda itens sem dono. Você pode enviar itens do armazém para uma ficha: toque em **Entregar** e digite o nome do PC ou NPC. O item que um jogador apaga volta para cá. No menu **⋯** do item, **Apagar de vez** remove para sempre, com confirmação.

### Biblioteca
Em **Mais > Biblioteca**, dois medidores mostram quanto resta no **banco de imagens** (imagens e PDFs, 1 GB) e no **banco de dados** (fichas, itens, lore, guias e versões, 500 MB). A barra fica dourada a partir de 80% e vermelha a partir de 95%, com um aviso. Embaixo ficam todas as imagens da campanha, com busca, tipo, uso e ordem. Toque numa imagem para ver o tamanho, quem enviou e onde ela é usada. **Apagar** pede confirmação e não tem volta: os lugares que usavam a imagem ficam sem ela. **Enviar imagem** guarda uma nova.

### Lore
A árvore de documentos do mundo. Crie pastas e documentos, use a linha do tempo, imagens de ícone/capa e o comando \`/\` para linkar nós, fichas e itens. **Liberar** uma pasta ou documento para uma ficha faz o conteúdo aparecer na aba Lore do jogador — revogar remove na hora. Use **Buscar na lore** para achar documentos pelo título.

### Facções
Em **Mais > Facções**, **Nova facção** cria uma com nome, cor e, se quiser, descrição e ícone. Abra a facção e ligue documentos da lore, NPCs e PCs em **Adicionar documento ou personagem**; dá para ligar também no documento, na Lore, e no **Resumo** da ficha. A facção aparece sozinha para o jogador quando algo dela já está liberado para ele. Ligar não libera nada, mas o nome dos PCs é visível a todos: um PC ligado sem segredo mostra a facção a todos. Com **Ligação secreta**, nenhum jogador vê aquela ligação, nem o dono do PC. **Apagar** remove só a facção e as ligações.

### Guia
Um guia por sessão, com data e hora opcionais e seções prontas: sinopse, objetivos, cenas, NPCs, lore, itens e checklist. **Só você vê os guias** — o jogador nunca tem acesso. Duplicar cria uma cópia editável.

Com a data e a hora salvas, **Avisar os jogadores desta sessão** manda uma notificação e mostra a sessão no cartão **Próxima sessão** da Ficha deles. Vão só o título, a data e a hora, e você confere o texto antes de enviar. Se a data mudar depois, o cartão muda sozinho; a notificação nova só sai em **Avisar a mudança**.

Em **Lembrete (horas antes da sessão)**, escolha de 1 a 72 horas; o campo começa em 6 e vale ao sair dele, sem o botão Salvar. A frase embaixo diz quando o lembrete sai. Ele vai uma vez só, com o aviso ligado, e é refeito se a data, a hora ou o tempo mudar. Se a sessão começar antes disso, não há lembrete.

### Sistema
Envie PDFs do sistema (até 15 MB) e cadastre atalhos de referência com link e ordem. Todo usuário autenticado abre os PDFs e vê os atalhos; só você envia e edita. Em **Notificações**, ligue o recebimento neste aparelho e escolha se quer os avisos do Chat.

### Escrever textos
Todo campo de texto com markdown tem **Editar** e **Visualizar**. Ele abre em **Visualizar** quando já tem texto e em **Editar** quando está vazio. Trocar de um para o outro não salva: use o botão de salvar da tela.

### Imagens
A biblioteca guarda pixel art e ilustrações. Envie ou escolha imagens ao editar fichas, itens, lore, guia e textos.`;

export const MANUAL_JOGADOR = `## Manual do jogador

### Navegação
A barra tem **Ficha**, **Itens**, **Conhecimentos** e **Chat**. Em **Mais** ficam **Relações**, **Anotações**, **Personagens**, **Facções**, **Biblioteca** e **Sistema**, com o botão **Sair** no fim de Sistema.

### Ficha
Sua ficha de PC, com Vida, Estamina e PM no topo, em frascos que enchem até a porcentagem, e as sub-abas **Resumo** (recursos, passivos calculados em cartões, bônus, atributos com o gráfico radar e energia, com um planeta girando em cada órbita acesa), **Habilidades** (maestrias, perícias e caminhos), **Itens**, **Anotações** e **Versões** (salvar e restaurar). O que soma ou tira de um valor aparece numa pílula com a origem (equipamento, maestria ou a nota do bônus manual): no atributo, embaixo do **Total**, e nos passivos, em que **Calculado** é o que a ficha dá sozinha e **Bônus**, tudo o que vem de fora. A **Raça** é um texto livre de até 40 letras, no painel **Recursos**, e aparece ao lado da classe. **Registrar reset**, no mesmo painel, guarda na base o que você ganhou por nível, soma um reset e volta para o nível 1. O teto e o excedente de PM são calculados pelo nível energético e pela categoria. Na sub-aba **Versões**, depois das versões, **Liberação da ficha** escolhe o que cada jogador vê. Quando o mestre marca o seu PC como morto, a ficha vai para **Personagens > Arquivados** e fica somente leitura.

Em **Habilidades**, cada maestria e cada perícia é um cartão só para ler. **Editar** abre os campos no lugar do cartão, e **Fechar** guarda o que você digitou: o cartão avisa **Mudança não salva** até você salvar ou descartar.

Quando o mestre avisa uma sessão, o cartão **Próxima sessão** aparece no alto, com o título, a data e a hora.

### Familiares
Se o mestre ligar alguém ao seu personagem, a ficha ganha a sub-aba **Familiares**, com um cartão para cada um: os corações da afinidade, a nota do vínculo e a Vida, a Estamina e o PM, que você ajusta ali mesmo. **Abrir ficha** mostra a ficha inteira dele, só para leitura. A afinidade é o mestre quem muda; a nota você muda em **Relações**. O cartão mostra também o bônus de afinidade, que vale em combate juntos e que o app não soma sozinho, e o que o seu personagem recebe dele, se o mestre ligou a divisão de status. Os bônus de familiares diferentes não somam.

### Importar sua ficha
Sem PC ativo, a aba Ficha oferece **Importar ficha pronta (JSON)**: baixe o playbook pelo link, mande para uma IA com sua ficha e cole o JSON que ela devolver. Você importa só o seu próprio PC, nunca NPC.

### Personagens
Veja as fichas dos outros jogadores e dos NPCs liberados pelo mestre. Em **Jogadores**, abra um PC vivo para ver só as partes liberadas. Em **NPCs**, veja os blocos marcados como visíveis. Em **Arquivados** ficam os personagens mortos, com a caveira e a palavra **Morto**; o que foi seu aparece com **Seu personagem** ao lado. A insígnia ao lado do nome é o **nível de ameaça**, comparado com o seu PC ativo: toque nela, ou em **Entenda os níveis**, para ver quanto poder cada uma significa.

### Facções
Em **Mais > Facções** ficam as facções que você já descobriu. Abra uma para ver juntos os assuntos da lore e os personagens dela que você conhece, com busca e filtro. A lista cresce conforme o mestre libera documentos e NPCs.

### Relações
As relações de afinidade que você cria aparecem para o mestre em tempo real. Em **Relacionar com**, digite parte do nome e escolha na lista. A linha com a marca **familiar** é de quem está ligado ao seu personagem: nela você muda só a nota.

### Conhecimentos
Documentos da lore que o mestre liberou para a sua ficha, sempre com o conteúdo atual, e os seus conhecimentos com imagens.

### Itens
Crie itens, reivindique um item pelo código e veja os ativos e inativos, com busca. Você pode transferir um item para o personagem ativo de outro jogador. **Apagar** devolve o item ao armazém do mestre; para pegar de volta, use o ID que aparece na confirmação.

### Sistema
PDFs do sistema de jogo e atalhos de referência cadastrados pelo mestre. Você abre os PDFs e segue os links, mas não edita nada. Em **Notificações**, ligue o recebimento neste aparelho e escolha os assuntos: **Sessão marcada**, **Lembrete da sessão** (chega antes da sessão, no tempo que o mestre escolher), **Novo familiar** (quando o mestre liga alguém ao seu personagem) e **Chat**. No iPhone, é preciso pôr o app na Tela de Início. Em **Aparência**, escolha a era Medieval (joias em losango nas molduras) ou Cósmica (joias em estrela) e o modo sóbrio, que tira o céu, as molduras trabalhadas, as ilustrações e os brilhos.

### Escrever textos
Todo campo de texto com markdown tem **Editar** e **Visualizar**. Ele abre em **Visualizar** quando já tem texto e em **Editar** quando está vazio. Trocar de um para o outro não salva: use o botão de salvar da tela.

### Biblioteca
Em **Mais > Biblioteca** ficam as imagens que você pode ver: a pixel art compartilhada, as que você enviou e as de conteúdo liberado para você. Há busca, tipo e ordem; toque numa imagem para ver o tamanho. **Enviar imagem** guarda uma nova, e a pixel art fica disponível a todos. Só o mestre apaga. No alto, dois medidores mostram quanto resta no **banco de imagens** e no **banco de dados**. Para usar uma imagem, escolha-a ao editar textos, itens, conhecimentos e anotações.

### Avisos
Transferências de itens e quedas de afinidade aparecem como avisos em tempo real.`;

export function manualDoPapel(papel: Papel): string {
  return papel === 'mestre' ? MANUAL_MESTRE : MANUAL_JOGADOR;
}
