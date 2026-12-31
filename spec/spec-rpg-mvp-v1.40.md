# Spec: App de Informações da Campanha de RPG

**Versão:** 1.40 (MVP)
**Status:** decisões confirmadas, falta revisão final

**Mudanças da v1.40 (contas pelo Códice, F17.9):** só as contas da ficha mudam. Acesso, visibilidade e abas continuam como na v1.39.

- Estamina, PM, carga, velocidade e reduções de dano seguem o Códice de 26/12/2026 (5.11). Os passivos, menos a carga, contam só centenas fechadas.
- Os níveis dos ciclos anteriores passam a ficar na HP base e na base de PM. Entra o botão "Registrar reset" (5.11).
- O teto e o excedente de PM são calculados (5.12). Custos de Estamina novos na cola de mesa (5.13).
- A CON de equipamento só conta para HP e Estamina se o efeito estiver marcado (6.10).
- Bases próprias para ficha nova e conversão única das fichas e versões que já existem (5.11 e 5.7).
- Decisões 105, 107, 108, 112 e 117 revistas, e decisões 119 a 125 novas (seção 16).

**Mudanças da v1.39 (ficha no novo modelo):** só a ficha muda. Acesso, imagens, abas e permissões de visibilidade continuam como na v1.38.

- Atributos: oito (ENE sai). O dado vira escolha entre D4 e D100 e alimenta o cálculo.
- Recursos, passivos, bônus efetivo e multiplicador passam a ser calculados pelo app (5.11), com bônus manuais por linha.
- Nível, resets e classe são campos próprios. Os resets aparecem como estrelas.
- Maestrias e perícias deixam de ser texto livre e viram listas estruturadas (5.9).
- Novos blocos: recursos atuais, energia e caminhos (5.12) e cola de mesa (5.13).
- Itens ganham categoria: item ou equipamento (6.10).
- Visibilidade: os blocos novos seguem partes que já existem (5.10 e seção 15). Nenhuma parte de liberação nova.
- Backlog atualizado (seção 14) e decisões 101 a 116 (seção 16).

---

## 1. Objetivo

Centralizar as informações da campanha (fichas, lore, itens, relações entre personagens, chat e planejamento das sessões) em um único aplicativo, acessível pelo celular e pelo computador, para que o mestre e os jogadores não dependam de memória, papel ou arquivos perdidos.

## 2. Escopo do MVP

- Uma campanha (uma mesa).
- Um mestre.
- Jogadores (personagens jogadores, os PCs).
- NPCs controlados pelo mestre, com nível de ameaça em relação aos PCs (seção 5.8).
- Imagens em fichas, itens, pastas e documentos da lore.
- Textos com imagens embutidas na lore, nos conhecimentos e na ficha, para dar imersão à leitura.
- Links entre nós da lore, mesmo em pastas diferentes.
- Linha do tempo da lore.
- Versões salvas das fichas (até 5 por ficha, somente texto).
- Biblioteca compartilhada de pixel art, no armazenamento do Supabase.

## 3. Atores e permissões

O mestre é também o administrador do sistema, com acesso total: pode fazer tudo o que esta tabela mostra, em qualquer ficha, item, nó da lore e imagem.

| Ação | Mestre | Jogador |
|---|---|---|
| Ver a própria ficha | Sim | Sim |
| Ver fichas de outros jogadores | Sim | Só as liberadas pelo dono (por parte, seção 5.10) ou arquivadas |
| Liberar partes da própria ficha a jogadores escolhidos (5.10) | Sim, em qualquer ficha | Sim, na própria ficha, enquanto ela estiver ativa |
| Ver NPCs | Sim | Só os liberados pelo mestre, e só o nome |
| Ver seções, campos do cabeçalho, anotações e itens de um NPC liberado | Sim | Só o que o mestre marcar como visível |
| Criar e editar fichas | Sim (todas) | Só a própria |
| Apagar fichas de NPC | Sim | Não |
| Criar familiar, ligar, passar e desfazer o vínculo (5.14) | Sim | Não |
| Editar a ficha de um familiar | Sim | Não; se o familiar for um PC, o dono dele continua editando |
| Ler a ficha inteira de quem está ligado ao próprio PC (5.14) | Sim | Sim, menos as Notas do mestre e as Versões |
| Ajustar Vida, Estamina e PM de quem está ligado ao próprio PC | Sim | Sim, com os dois vivos |
| Apagar fichas de PC | Sim, só as arquivadas (decisão 86) | Não |
| Marcar morte de PC (arquiva a ficha) e desarquivar | Sim | Não |
| Editar ficha arquivada (PC morto) | Sim | Não, só leitura |
| Decidir sobre itens de PC arquivado (6.9) | Sim | Não |
| Criar, renomear, reordenar e apagar seções e campos | Sim (em qualquer ficha) | Só na própria ficha |
| Marcar seção, campo do cabeçalho, anotação ou imagem de NPC como visível ao jogador | Sim | Não |
| Adicionar, trocar ou remover imagem da ficha | Sim (em qualquer ficha) | Só na própria ficha |
| Escolher pixel art da biblioteca para uma ficha | Sim (em qualquer ficha) | Só na própria ficha |
| Adicionar pixel art à biblioteca compartilhada | Sim | Sim, e fica disponível a todos |
| Salvar e restaurar versão da ficha | Sim (em qualquer ficha) | Só a própria |
| Editar recursos, bônus manuais, maestrias, perícias, caminhos e a marcação Principal dos atributos | Sim (em qualquer ficha) | Só na própria ficha, enquanto ela estiver ativa |
| Ver maestrias de NPC | Sim | Só as marcadas como visíveis, se o NPC estiver liberado |
| Ver o próprio poder total | Sim | Sim |
| Ver poder total de outras fichas | Sim | Não |
| Ver recursos, passivos, energia e bônus de um NPC | Sim | Só se o mestre liberar os atributos |
| Ver nível de ameaça de outras fichas (seção 5.8) | Sim, com o poder total | Só o nível. Em NPC, se o mestre liberar. Em PC, o nível de qualquer PC |
| Liberar nível de ameaça de um NPC ao jogador | Sim | Não |
| Criar itens | Sim, vão para o armazém | Sim, vão para a própria ficha |
| Adicionar, trocar ou remover imagem de item | Sim (em qualquer item) | Só nos itens da própria ficha |
| Escolher pixel art da biblioteca para um item | Sim (em qualquer item) | Só nos itens da própria ficha |
| Retirar item de qualquer ficha ou NPC | Sim | Não |
| Marcar item de NPC como visível ao jogador | Sim | Não |
| Passar item para outro PC | Sim | Sim |
| Ativar ou desativar item na ficha | Sim | Sim, na própria ficha |
| Relações (NPCs e PCs conhecidos) | Ver e editar todas | Ver e editar as próprias |
| Afinidade (1 a 10 corações) | Define em qualquer relação | Define nas próprias relações, menos com um familiar (5.14) |
| Sistema de jogo (PDF e links, seção 5.5) | Gerencia | Vê |
| Notas do mestre | Lê e edita | Não vê |
| Anotações do jogador | Vê | Lê e edita as próprias |
| Lore (pastas e documentos), inclusive texto e imagens | Cria, edita, apaga, libera e envia imagens | Lê o que foi liberado |
| Facções (7.11) | Cria, edita, apaga, liga e marca ligação secreta | Vê só as que têm algo visível para ele |
| Conhecimentos criados pelo jogador, inclusive texto e imagens | Vê | Cria e edita os da própria ficha |
| Guia da aventura do dia | Cria, edita e apaga | Não vê |
| Linkar PCs, NPCs, itens e lore em textos (lore, guia, entradas e anotações) | Sim | Só itens da própria ficha (ver seção 16) |
| Chat da mesa | Sim | Sim |
| Avisos automáticos de afinidade e de transferência de item | Recebe (ver seções 5.4 e 6.4) | Recebe só os de transferência em que está envolvido |
| Manual de uso | Sim | Sim |

## 4. Autenticação e acesso

- Login com Google, via Supabase Auth, restrito a e-mails autorizados.
- **Fluxo:**
  1. O mestre cadastra no sistema o e-mail de cada jogador.
  2. Só depois disso o jogador consegue entrar, fazendo login com Google usando esse mesmo e-mail.
  3. Contas Google com e-mails não cadastrados são recusadas.
- O login fica salvo no navegador, então o usuário não precisa entrar toda vez.
- Não existe cadastro aberto. O app não aceita qualquer conta Google.

## 5. Fichas

### 5.1 Tipos
- **PC:** personagem jogador. Tem um dono. Cada jogador tem um PC ativo por vez. Só o mestre marca a morte de um personagem. Quando ele faz isso, a ficha fica arquivada, e o jogador cria outro. A nova ficha começa zerada (seção 16.1, decisão 82). Os itens do personagem morto ficam na ficha arquivada (seção 6.9), que fica só para leitura do jogador. O mestre pode desarquivar a ficha, se o jogador não tiver outro PC ativo, e pode apagar um PC, mas só a partir dos arquivados (decisão 86).
- **NPC:** personagem controlado pelo mestre. Ao ser liberado, o jogador vê somente o nome, e o resto fica oculto até o mestre liberar cada parte.

### 5.2 Estrutura

A ficha tem uma parte de sistema e uma parte livre. A parte de sistema são os blocos fixos das seções 5.8 a 5.13, iguais em toda ficha, de PC ou NPC. A parte livre são as seções, as entradas e as anotações, criadas por quem edita a ficha.

- **Nome:** campo obrigatório da ficha, guardado fora do cabeçalho. É o único dado de um NPC que o jogador vê ao liberar a ficha.
- **Cabeçalho:** campos chave/valor criados livremente (nome da classe, idade, cor da aura etc.). Cada ficha tem os campos que fizerem sentido para ela. Em NPC, cada campo pode ser marcado como *visível ao jogador*. Os oito atributos base, o nível, os resets, a raça (campo próprio desde a F17.4) e os recursos não ficam aqui (ver seções 5.8 e 5.11).
- **Seções:** blocos criados por quem edita a ficha. O usuário pode criar, renomear, reordenar e apagar seções quando quiser. Cada ficha tem as próprias seções. Por exemplo, a ficha da Trafal tem Tatuagens, Livros e Selos, mas outras fichas podem ter seções completamente diferentes.
- **Entradas dentro das seções:** cada entrada tem título, campos chave/valor opcionais e descrição em markdown. Também são criadas, editadas, reordenadas e apagadas livremente. O comando `/` funciona nas entradas e nas anotações (ver seção 7.8).
- **Apagar seção:** o app pede confirmação e mostra quantas entradas ela tem, como "Apagar a seção Tatuagens e suas 5 entradas?".
- **Anotações livres:** texto em markdown no fim da ficha.
- **Ficha nova:** os blocos de sistema começam zerados (nível 1, nenhum reset, atributos em zero) e não há seções. O usuário monta a parte livre do zero.
- **Visibilidade em NPC:** as seções, os campos do cabeçalho, as anotações, as imagens e os itens de um NPC são ocultos ao jogador por padrão. O mestre marca como visível só o que o jogador pode saber.
- **Liberação de NPC:** ao liberar a ficha de um NPC, o jogador vê somente o nome. Todo o resto (cabeçalho, imagens, seções, itens e anotações) fica oculto até o mestre liberar. O cabeçalho é liberado campo a campo.

Os blocos de sistema seguem o Códice UniPolaris. Modelos prontos de seções por sistema ficam fora do MVP (seção 14). Aura, habilidades, passivas, tatuagens, livros, selos e debuffs, por exemplo, são seções livres.

### 5.3 Abas da ficha

A ficha de cada personagem tem estas abas:

1. **Ficha:** nome, cabeçalho, imagem, recursos, atributos, passivos, energia, maestrias e perícias (seções 5.8 a 5.12), equipamentos ativos em leitura (vêm da aba Itens), cola de mesa (5.13, só para o mestre), seções, anotações livres e nível de ameaça (5.8). Conteúdo principal. Os passivos são um bloco desta aba, não uma aba nova.
2. **Itens:** itens e equipamentos do personagem, em dois grupos, com aba separada para os inativos (ver seção 6).
3. **Conhecimentos:** dois grupos:
   - *Liberados pelo mestre* (somente leitura, vindos da lore, ver seção 7). São referências vivas ao nó da lore: o jogador sempre vê o texto atual. Podem trazer texto e imagens.
   - *Criados pelo jogador* (editáveis pelo dono da ficha). Também podem trazer texto e imagens (ver seção 7.6).
4. **Relações:** PCs e NPCs que o personagem conhece. Cada linha mostra só o nome, o ícone e a afinidade (ver seção 5.4). A lista completa de NPCs fica na aba NPC (seção 5.5).
5. **Anotações do jogador:** coisas importantes que não são conhecimento, como pendências, promessas e dicas de jogo. Editável pelo dono. Visível ao dono e ao mestre. Em NPC, editada pelo mestre e oculta ao jogador até ele liberar.
6. **Notas do mestre:** texto livre lido e editado somente pelo mestre. Nunca é liberado ao jogador. Para passar uma informação ao jogador, o mestre usa a liberação de conhecimento da lore.

### 5.4 Relações e afinidade

- Cada relação liga a ficha a um NPC ou a outro PC, com um valor de afinidade de **1 a 10 corações**.
- **Quem define a afinidade:** o mestre, em qualquer relação, e o jogador, nas relações da própria ficha.
- **Familiar (5.14):** enquanto o vínculo existir, só o mestre muda a afinidade e apaga a relação. O jogador muda a nota.
- O jogador vê apenas as próprias relações. Ele não vê relações de outros personagens.
- As relações de um NPC, com PCs ou com outros NPCs, são vistas só pelo mestre.
- Se a relação aponta para outro PC, o jogador vê só o nome, não a ficha desse PC.
- Se a relação aponta para um NPC que não foi liberado, ela não aparece para o jogador.
- Cada relação tem uma nota curta opcional, editável por quem tem permissão sobre a relação.
- No MVP, a afinidade não guarda histórico de alterações.
- **Aviso de alteração:** quando um jogador altera a afinidade de uma relação da própria ficha, o mestre recebe um aviso automático, como "Luca aumentou em 1 coração com Icarus." ou "Luca diminuiu em 2 corações com Icarus.".
  - O aviso é enviado em tempo real, por um canal privado entre o jogador e o mestre. Ele não aparece no chat da mesa.
  - O aviso não é gravado no servidor. Se o mestre estiver offline, não o recebe depois.
  - Alterações feitas pelo próprio mestre não geram aviso.
  - O aviso não é um histórico. A afinidade continua sem histórico no MVP.

### 5.5 Abas rápidas

A barra de abas é fixa e predefinida, visível em todas as telas. As abas mudam conforme o papel de quem usa. A lista proposta está em debate (seção 16.2).

- **Jogador:** Chat, Lore, Ficha, NPC, Facções, Biblioteca e Sistema de jogo e ajuda. O jogador não vê o armazém de itens.
- **Mestre:** Chat, Lore, Fichas, NPC, Armazém de itens, Facções, Biblioteca, Guia da aventura e Sistema de jogo e ajuda.

Sistema de jogo e ajuda ficam numa aba só, nos dois papéis: PDFs e links de referência, com o manual do papel.

**Tela inicial do jogador:** tem um botão para criar a ficha. Se o jogador já tem PC ativo, o app abre direto a ficha do personagem. O desenho da tela ainda será definido (seção 16.2).

Cada aba:
- **Ficha:** a ficha do PC ativo do jogador (seção 5.3). O mestre vê a lista de fichas de PC.
- **NPC:** lista de NPCs. O jogador vê só os liberados, com nome e ícone, como na regra de NPC liberado (seção 5.1). O mestre vê todos, com a ficha completa.
- **Armazém de itens:** os itens sem dono, com as regras da seção 6. Só o mestre acessa esta aba.
- **Facções:** as facções da campanha, com os assuntos e os personagens de cada uma (seção 7.11). O mestre cria e liga; o jogador vê só o que já descobriu.
- **Biblioteca:** o espaço usado e o livre do banco de imagens e do banco de dados, e as imagens da campanha, com o tamanho. O mestre vê todas, com onde cada uma é usada, e pode apagar. O jogador vê só as imagens que pode ver (seção 12.7) e pode enviar, mas não apaga nem vê onde são usadas.
- **Guia da aventura:** só o mestre (seção 8).
- **Sistema de jogo:** o PDF do sistema, enviado pelo mestre, e uma lista de links de referência com nome, link (opcional), texto de referência (opcional) e ordem. Só o mestre envia e edita. Todos veem. O PDF tem limite de 15 MB e fica no Storage privado, em pasta própria, separada da biblioteca de pixel art (decisão 83). A integração com o sistema fica para o backlog.
- **Chat:** seção 9.
- **Ajuda:** o manual do papel de quem usa (seção 11).

### 5.6 Imagens da ficha

A ficha de PC e de NPC pode ter três tipos de imagem:

- **Ícone:** pequeno, de lado maior de até **128 px**, em pixel art, exibido em 32 × 32. Aparece em listas, em relações e em cards de personagem. Pode ser escolhido na biblioteca de pixel art ou enviado e marcado como pixel art.
- **Retrato:** grande, com lado maior escolhido entre **128 px e 1600 px** (ver seção 12.7), padrão 1080 px. Aparece no topo da ficha.
- **Imagens dentro do texto:** as entradas e as anotações livres da ficha podem ter imagens embutidas, do mesmo jeito que na lore (ver seção 7.6), com lado maior de até 1600 px.

Regras:
- Quem pode definir ou trocar cada imagem segue a tabela da seção 3: o mestre em qualquer ficha, e o jogador na própria.
- A imagem de uma ficha de PC é visível só ao dono e ao mestre.
- O ícone e o retrato de um NPC ficam ocultos ao jogador até o mestre marcar a imagem como visível. Enquanto estiver oculta, o app mostra uma imagem padrão no lugar.
- Ao trocar uma imagem, a anterior continua na biblioteca. Ela só é apagada manualmente pelo mestre (seção 12.7).

### 5.7 Versões da ficha

- Antes de modificar uma ficha, o dono ou o mestre pode tocar em "Salvar versão". O app guarda uma cópia do texto da ficha: atributos, recursos (nível, resets, classe, bases e valores atuais), bônus manuais, maestrias, perícias, caminhos, cabeçalho, seções, entradas e anotações livres, com data e nome opcional. Versões salvas antes da v1.39 continuam restauráveis.
- **Versões de antes da v1.40** guardam as bases antigas. A conversão das fichas (5.11) ajusta também as bases guardadas nelas, com a mesma regra. Por isso, restaurar uma versão antiga não traz a conta antiga de volta.
- **Somente texto.** As imagens não entram na versão. Elas ficam na biblioteca e não são alteradas pela restauração.
- A ficha pode ser restaurada para uma versão salva. O mestre pode restaurar versões de qualquer ficha. O jogador restaura as da própria ficha.
- Antes de restaurar, o app salva o estado atual como uma nova versão, para que nada se perca. Essa versão conta no limite de 5.
- Itens e relações não entram na versão e não são alterados pela restauração.
- O app guarda as últimas **5 versões** de cada ficha. Ao salvar a sexta, a mais antiga é apagada.
- Versões de NPC são vistas somente pelo mestre.
- As versões fazem parte do backup (seção 10).

### 5.8 Atributos, nível de ameaça e poder total

Toda ficha, de PC ou NPC, tem os oito atributos base, sempre os mesmos e sempre todos, mesmo que zerados ou negativos:

- **FOR:** Força
- **CON:** Constituição
- **DES:** Destreza
- **AGI:** Agilidade
- **INT:** Inteligência
- **VON:** Força de Vontade
- **PER:** Percepção
- **CAR:** Carisma

Cada atributo tem:
- **Valor:** número inteiro, que pode ser zero ou negativo.
- **Dado:** escolha entre D4, D6, D8, D10, D12, D20 e D100. Pode ficar vazio; sem dado, o que depende dele mostra um traço. O dado define o bônus efetivo, o multiplicador (mostrado inteiro, de ×130 a ×1.300) e, na AGI, as ações por turno (5.11).
- **Principal:** marcação sim ou não, feita à mão pelo dono da ficha ou pelo mestre. Cada personagem tem 2 a 3 Atributos Principais (Códice 1.3). O app destaca o atributo e avisa se passar de 3, sem bloquear. Não altera nenhum cálculo.
- **Sacrifícios (%):** percentual acumulado pelos sacrifícios de maestrias (7.2 do Códice). É um registro. Os pontos do atributo já incluem o bônus.

O bônus efetivo e o multiplicador de cada atributo são calculados a partir do dado (5.11). O bônus de escalada deixa de existir.

Os oito atributos ficam fora do cabeçalho livre. Assim, todas as fichas têm o mesmo conjunto, e a comparação entre elas é justa.

- **Poder total:** soma dos oito valores. Bônus, dados e multiplicadores não entram na soma.
- **Referência:** a ficha de referência é o PC ativo de quem olha. Para o mestre, a comparação pode ser feita com qualquer PC.
- **PC ativo:** cada jogador tem um PC ativo por vez. Quando o mestre marca a morte do personagem, o jogador cria outro, que passa a ser o ativo. A ficha anterior fica arquivada e continua visível aos jogadores, como os demais PCs, porque pode estar citado na lore ou nos conhecimentos.
- **Nível de ameaça:** a razão entre o poder da ficha observada e o da referência define um de sete níveis, cada um com nome, cor e insígnia próprios. No limite entre dois níveis, vale o mais alto.

  | Nível | Razão |
  |---|---|
  | Inofensivo | menos de 0,5 |
  | Fraco | de 0,5 a menos de 0,8 |
  | Equilibrado | de 0,8 a menos de 1,25 |
  | Desafio | de 1,25 a menos de 2 |
  | Perigoso | de 2 a menos de 3 |
  | Letal | de 3 a menos de 5 |
  | Deus | 5 ou mais |

- **Legenda:** nas listas e nas fichas, tocar na insígnia abre a explicação dos sete níveis, em vezes o poder da referência e em números. O jogador vê os números do próprio PC ativo; o mestre, os do PC de referência. A legenda avisa que só os atributos contam.
- **Casos sem nível:**
  - Jogador sem PC ativo, por exemplo logo depois que o personagem morreu e antes de criar ou ativar outro: os níveis das outras fichas não aparecem, porque não há referência.
  - Referência com poder igual ou abaixo de zero: a razão não existe, então o nível não aparece.
  - Ficha observada com poder igual ou abaixo de zero, comparada a uma referência positiva: Inofensivo.
- **Quem vê o quê:**
  - *Mestre:* vê os atributos e o poder total de todas as fichas, e o nível de ameaça de cada ficha em relação a qualquer PC.
  - *Jogador:* vê os próprios atributos e o próprio poder total. Nas outras fichas, vê só o nível de ameaça, em relação ao próprio PC ativo. Para NPC, o nível aparece só se o mestre liberar o nível, e os atributos só se o mestre liberar os atributos.
  - Se o mestre liberar os atributos de um NPC, o jogador também consegue somar o poder total dele. Por isso a liberação dos atributos é separada da liberação do nível.
- **Atualização:** o nível é recalculado quando um atributo muda.
- **Cálculo no banco:** atributos de PC nunca vão ao navegador de outro jogador. A razão entre duas fichas é calculada no banco, na hora de exibir, para cada par de fichas. Nada disso é guardado. O navegador recebe só o nível (seção 12.3).
- **Efeito conhecido (decisão 59):** como o jogador vê o próprio número, o nível das outras fichas permite estimar o poder delas.

### 5.9 Maestrias e perícias

Maestrias e perícias são listas estruturadas, uma linha por item (Códice 1.2).

**Maestria:**
- Campos: nome, tipo (Aprendizado ou Reset), raridade (Comum, Rara, Épica ou Lendária), nível (1 a 5), atributo, pontos, ações extras por turno (0 por padrão) e efeito em markdown, com links pelo comando `/` (seção 7.8) e sem imagens.
- Cada atributo comporta no máximo **5 maestrias**.
- **Pontos:** digitados por quem edita a ficha. O app calcula o **próximo nível**: 100, 200, 400 e 800 pontos (de 1 para 2, de 2 para 3, de 3 para 4 e de 4 para 5). No nível 5, a maestria fica travada até o dado do atributo subir. Maestria de Reset não ganha pontos e mostra "sobe no próximo reset".
- **Atributo da maestria:** decide se o Bônus Efetivo do atributo vale (5.11). Atributo sem maestria mostra o bônus marcado como "sem maestria".
- **Ações extras:** somam nas ações por turno (5.11). Exemplo: Corpo Relâmpago, +1.
- Maestrias não entram no poder total e não alteram os valores dos atributos. O único efeito mecânico no MVP são as ações extras. Os demais efeitos ficam no backlog (seção 14).

**Perícia:** nome, nível opcional, atributo opcional (para agrupar), efeito em markdown (com links, sem imagens) e custo em texto. Perícias não contam para subir o dado, não entram no poder total e não têm efeito mecânico no MVP.

**Visibilidade e edição:** dono e mestre veem e editam. Em NPC, cada maestria e cada perícia tem a própria marcação de visível ao jogador. Maestrias e perícias entram na versão da ficha (5.7) e no backup (seção 10).

**Cards:** cada maestria e cada perícia aparece num card só de leitura, em todas as telas (pedido do dono, 29/12/2026).
- **Maestria:** nível, nome, atributo, raridade, ações extras (só quando há), efeito e o que falta para o próximo nível. **Perícia:** nome e efeito, com nível, atributo e custo só quando preenchidos.
- O efeito mostra três linhas, com "Ver mais" quando passa disso. Sem efeito, o card só fica menor.
- **Editar**, em cada card, abre no lugar dele o formulário completo, com a alça de ordenar, "Fechar" e, se houver mudança, "Descartar mudanças". Salvar volta ao card. Quem só lê não vê o botão.
- **Texto não salvo:** "Fechar", trocar de sub-aba e recarregar não perdem o que foi digitado, e o card avisa "Mudança não salva". Fica só na aba do navegador, e some ao fechar o app ou sair da conta.
- Os cards ficam em colunas onde houver largura e, no celular, numa coluna só. Com um formulário aberto, a lista fica em uma coluna e ele usa a largura toda.

**Texto antigo:** os blocos de maestrias e perícias em markdown da v1.38 continuam guardados, só para leitura, com o rótulo "texto antigo", para o dono refazer nas listas.

### 5.10 Liberação de ficha de PC

- Por padrão, a ficha de um PC só é vista pelo dono e pelo mestre. Outro jogador não vê, mesmo que tenha relação com o personagem.
- O dono pode liberar a ficha a jogadores escolhidos, um por um. Não é liberação para todos, porque o grupo pode ter jogadores de lados opostos.
- Em cada liberação, o dono escolhe as partes visíveis, com a mesma lista das fichas de NPC: nome, cabeçalho, nível de ameaça, atributos e poder total, imagens, seções, anotações, maestrias e perícias, e itens. Recursos, passivos, energia e bônus fazem parte de atributos e poder total. Equipamentos fazem parte de itens. As notas do mestre nunca entram.
- O dono pode mudar ou revogar a liberação a qualquer momento. O mestre sempre vê tudo.
- A liberação é por ficha. Um PC novo não herda as liberações do anterior.
- **Ficha arquivada (PC morto):** fica visível a todos os jogadores, inteira e somente para leitura. As partes são as da ficha ativa, sem seleção. As notas do mestre continuam fora.
- A ficha liberada aparece para o jogador pela aba Relações e pelos links de PC nos textos (seção 7.8).

### 5.11 Recursos, passivos e bônus manuais

Regras do Códice (versão de 26/12/2026), capítulos 1, 4, 5, 6 e 7. O app calcula no navegador, a partir dos atributos que o usuário já pode ler. Nada calculado é guardado: o app recalcula quando um atributo, o nível ou os resets mudam.

**Campos digitados:** valor, dado, Principal e Sacrifícios dos atributos; nível; resets; classe (Físico ou Mágico, além do nome livre no cabeçalho); HP base; Estamina base; base de PM (só na classe Mágica); HP, Estamina e PM atuais; Bônus de Sorte; pontos físicos reservados.

- **Nível:** de 1 em diante. **Resets:** de 0 a 7. Na tela, os resets aparecem como estrelas, uma por reset.
- **Valores atuais:** HP, Estamina e PM atuais são digitados. Vazio significa "no máximo". A Estamina pode ficar negativa (Códice 5.3). O PM não. O valor atual gravado não muda sozinho quando o máximo muda. Se ele ficar acima do máximo, a tela mostra o máximo, e o ajuste rápido parte dele.
- **Bônus de Sorte:** valor de 0 a 6 (D6 rolado na criação). O uso, uma vez por sessão, é anunciado à mesa (Códice 1.5). O app só guarda o valor.
- **Pontos livres de reset:** os +100 pontos de atributo e os +100 nos Atributos Principais de cada reset são distribuídos à mão.

**Campos calculados, sem digitação:**

| Campo | Regra |
|---|---|
| Poder total | Soma dos oito atributos |
| Carga (FOR) | 0,75 kg por ponto de FOR, arredondado para o kg mais próximo |
| Velocidade (AGI) | +4 m/s a cada 100 pontos fechados |
| Redução de dano físico (CON) | +0,5% a cada 100 pontos fechados. Teto de 60% na classe Física |
| Redução de dano mágico (INT e VON) | +0,5% a cada 100 pontos fechados da média dos dois. Teto de 40% na classe Mágica |
| Ações rápidas (DES) | +1 a cada 200 pontos, máximo 5 |
| Ações por turno (dado da AGI) | D4: 1. D6 e D8: 2. D10 e D12: 3. D20: 4. D100: 5. Mais as ações extras das maestrias |
| PER e CAR | Mostram os pontos. A cada 200 pontos reduzem penalidades e resistências em suas áreas |
| Bônus efetivo | D4 +1. D6, D8 e D10 +2. D12 +3. D20 +4. D100 +20. Só vale com maestria no atributo |
| Multiplicador | D4 ×130. D6 ×200. D8 ×260. D10 ×330. D12 ×390. D20 ×650. D100 ×1.300 |
| HP máximo | HP base + HP por nível acima do 1º (Físico 200, Mágico 75) + 500 a cada 100 pontos fechados de CON + 1.000 por reset |
| Estamina máxima | Estamina base + 8 × os pontos de CON + 500 por reset. Não sobe por nível |
| PM máximo | Classe Física: o maior entre INT + VON e 300. Classe Mágica: base de PM + INT + VON + 4 por nível acima do 1º. Nas duas, limitado ao teto de PM (5.12) |

- **Centenas fechadas:** os benefícios contam só a cada 100 pontos completos. 99 pontos não dão nada; 435 de CON dão 4 centenas, 2% de redução física. A carga conta ponto a ponto. As ações rápidas contam a cada 200. Na redução mágica, o app tira a média de INT e VON e só então conta as centenas. Atributo negativo conta como zero nestas contas e na Estamina.
- **Defesa:** Toda defesa é redução direta de dano e entra na redução física e na mágica.
- **Tetos das reduções:** valem para o total (calculado, efeitos de equipamento e bônus manuais). A redução mágica da classe Física e a redução física da classe Mágica não têm teto próprio. O teto geral de 80% do Códice é dos bônus percentuais sobre atributos e habilidades, e o app não o aplica.
- **Ciclos anteriores:** o que a ficha ganhou por nível antes de um reset fica guardado na base (HP base e, na classe Mágica, base de PM). O app não soma os ciclos anteriores sozinho. Os níveis de reset são 150, 300, 450, 600, 750, 900 e 999.
- **Exemplos conferidos com o mestre:**

  | Ficha | HP | Estamina | PM, antes do teto |
  |---|---|---|---|
  | Trafal: Física, nível 127, 1 reset, CON 530, INT 124, VON 181 | 32.000 + 200 × 126 + 500 × 5 + 1.000 = 60.700 | 600 + 8 × 530 + 500 = 5.340 | 124 + 181 = 305 |
  | Luca: Mágica, nível 113, 1 reset, CON 269, INT 795, VON 366 | 11.250 + 75 × 112 + 500 × 2 + 1.000 = 21.650 | 300 + 8 × 269 + 500 = 2.952 | 600 + 795 + 366 + 4 × 112 = 2.209 |

- **Bases de ficha nova:** HP 1.200 e Estamina 600 na classe Física; HP 500, Estamina 300 e base de PM 600 na Mágica. Ao trocar a classe, as bases que ainda estão no valor inicial passam para o da outra classe; as que alguém já mudou ficam como estão. Todas continuam editáveis.
- **Registrar reset:** botão nos recursos, para quem edita a ficha. O app mostra o que vai mudar e pede confirmação. Ao confirmar, soma à HP base o HP ganho por nível (200 ou 75 × (nível − 1)) e, na classe Mágica, soma à base de PM o PM ganho por nível (4 × (nível − 1)); depois acrescenta um reset e volta o nível para 1. Abaixo do nível de reset esperado, o app avisa e não bloqueia. Com 7 resets, o botão some. Os pontos de atributo e a maestria do reset continuam à mão.
- **CON temporária:** bônus temporário de CON não altera HP nem Estamina. A CON de equipamento segue a marca do efeito (6.10).
- **Arredondamento:** os efeitos percentuais de equipamento arredondam meio para cima, com conta em números inteiros. Carga aparece em kg inteiro; velocidade e percentuais, com uma casa. Pontos de formas (multiplicador ou percentual) arredondam para baixo antes da conta.
- **Bônus de reset:** +1.000 de HP e +500 de Estamina por reset entram sozinhos, a partir do campo Resets.
- **Ordem da conta:** atributo base e efeitos de atributo; depois recursos e passivos; depois efeitos de recurso e de passivo; depois bônus manuais; por último os tetos.
- **Fichas que já existiam (conversão única):** na publicação da v1.40, o mestre roda uma conversão, com backup antes. Ficha com reset recebe na HP base os níveis dos ciclos anteriores, a não ser que a base dela já os tenha. A Estamina base passa a ser a da classe (600 ou 300). A classe Mágica recebe a base de PM de 600. A conversão não mexe em atributos, nível, resets nem valores atuais. Só nas fichas que o mestre corrigiu, ajusta a energia, os bônus e os efeitos de item.

**Bônus manuais:** todo campo calculado aceita uma lista de bônus somados ao resultado. Cada bônus tem valor (inteiro; em pontos percentuais nas reduções, que aceitam uma casa decimal), podendo ser positivo ou negativo, e uma nota com a origem. Exemplo: Estamina 5.340 mais 350 (Anel do Vigor) resulta em 5.690. A tela mostra o calculado, os bônus e o total. **Calculado** é o que a ficha dá sozinha, com os atributos base. **Bônus** é tudo o que vem de fora: equipamento, familiar, maestria e bônus manual. Cada parte aparece numa pílula com o valor e a origem, e o que sobe por causa de um atributo diz qual ("pela CON de Anel do Vigor"). O calculado mais as pílulas dá o total, antes do teto. O atributo que recebe algo de fora mostra o valor base, o total e as pílulas. Cada bônus manual pode ser editado ou removido. Os campos que aceitam bônus: HP, Estamina, PM, carga, velocidade, redução física, redução mágica, ações rápidas e ações por turno.

**Visibilidade e edição:** recursos, passivos e bônus seguem a parte "atributos e poder total". Em PC, dono e mestre. Em NPC, o mestre, e o jogador só se o mestre liberar os atributos. Quem edita a ficha edita os bônus. Ficha arquivada é só leitura.

### 5.12 Energia

- **Campos digitados:** nível energético (0 a 5), categoria (D, C, B, A ou S), pontos de refinamento e polaridade (texto).
- **Cores de energia (PC e familiar):** até três cores livres, que podem se repetir: núcleo, braços e brilho da galáxia. Quem edita a ficha escolhe; no familiar que é NPC, só o mestre. Quem lê a ficha do familiar vê as cores dele. O código fica guardado como foi escolhido; se a cor for escura demais para o fundo, só o desenho clareia. Com cores próprias, a polaridade muda só o sentido do giro. Sem elas, vale a galáxia padrão.
- **Caminhos:** lista com caminho (um dos 12 Caminhos Energéticos do Códice), nível de domínio e anotações. Cada caminho aparece uma vez.
- **Teto de PM (calculado):** sai do nível energético e da categoria (Códice, capítulo 6). O PM máximo da ficha para no teto, já com equipamento e bônus manuais. Ficha sem energia preenchida está no nível 0, categoria D, com teto de 100.

  | Nível | D | C | B | A | S |
  |---|---|---|---|---|---|
  | 0 | 100 | 120 | 140 | 170 | 210 |
  | 1 | 250 | 300 | 360 | 430 | 520 |
  | 2 | 620 | 750 | 900 | 1.080 | 1.290 |
  | 3 | 1.550 | 1.860 | 2.230 | 2.680 | 3.220 |
  | 4 | 3.860 | 4.640 | 5.560 | 6.680 | 8.020 |
  | 5 | 9.630 | 11.560 | 13.870 | 16.650 | 20.000 |

- **Excedente de PM (calculado):** é o PM que passa do teto. Na classe Física conta INT + VON ou o piso de 300, o que for maior. Na Mágica conta o PM inteiro, com equipamento e bônus manuais.
- **Bônus do excedente:** +1% na ação de energia a cada 5% completos do teto, até +50%. O app mostra o bônus e não o soma em nada: quem age decide onde ele entra. Exemplo do Códice: teto 300 e PM 360 deixam 60 de excedente, 20% do teto, e o bônus é de +4%. O PM utilizável continua em 300.
- O bloco de energia mostra o teto, o excedente e o bônus. Os valores digitados antes da v1.40 ficam no banco, sem uso.
- **Visibilidade e edição:** a mesma da seção 5.11.

### 5.13 Cola de mesa

Botão "Cálculos" no cabeçalho de toda ficha, só para o mestre. Abre uma gaveta que fica aberta durante a edição, com cada regra de cálculo em uma frase e, em "Nesta ficha", a conta do personagem aberto, atualizada quando a ficha é salva. A conta parte do calculado e mostra em pílulas o que vem de fora, até o total. Ficha zerada mostra só as regras. A última seção, "Consulta de mesa", não tem dado do personagem e traz as tabelas do Códice: fórmula de dano, multiplicadores, bônus efetivo e ações por turno por dado, custos de Estamina, custo real de PM por categoria (D 100%, C 90%, B 80%, A 70%, S 60%), Fator do Nível por nível energético (0: 800%, 1: 1.200%, 2: 1.600%, 3: 2.000%, 4: 2.400%, 5: 2.800%), com a fórmula do dano mágico, e recuperação de PM por turno (2,5% × nível energético + valor do dado de VON + valor do dado de INT) e no descanso. Fórmula de dano: (rolagem do ataque + rolagem da arma) × multiplicador. Sem maestria de ataque, usa FOR. Multiplicadores: D4 ×130, D6 ×200, D8 ×260, D10 ×330, D12 ×390, D20 ×650 e D100 ×1.300, sempre inteiros. Custos de Estamina (Códice 5.3): ação física 100; ação mágica de origem física 140; ação mágica de origem externa que envolve o corpo 90; defesa ou esquiva 50; ação puramente mágica 0.

### 5.14 Familiares

**O que é:** familiar é quem está ligado a um personagem e anda com ele. Não é só bicho: pode ser um animal, um espírito, uma criatura invocada, um aprendiz, um parente ou uma arma com vontade. Cada um tem a própria ficha, com a própria Vida, Estamina e PM, e a própria vontade. O app fala em vínculo, e não em posse: "ligado a Fulano".

Não existe um tipo de personagem novo. Familiar é um NPC, ou um PC, com um vínculo.

**Regras do vínculo**

- Um PC ou NPC pode ser ligado a outro PC ou NPC, a um só por vez. Um personagem pode ter quantos familiares o mestre quiser.
- Um familiar pode ter os próprios familiares. O vínculo só não pode fechar um círculo: ninguém é ligado a si mesmo, nem a quem já está ligado a ele, direto ou por outros familiares. O banco recusa.
- Só o mestre cria um familiar, liga um personagem que já existe, passa o vínculo para outro e desfaz o vínculo. Só personagens vivos entram num vínculo novo.
- Passar ou desfazer o vínculo de alguém não mexe em quem está ligado a ele.
- Ao desfazer, o NPC volta para a lista de NPCs. O PC só deixa de aparecer como familiar.

**Nota e afinidade**

- O vínculo tem uma nota curta, que diz a natureza dele ("Pacto de sangue"), e uma afinidade de 1 a 10 corações, que diz a força. O mestre informa as duas ao ligar e ao passar o vínculo.
- As duas ficam na relação entre o personagem e o familiar (5.4), criada ao ligar. Se essa relação já existe, ela recebe a nota e a afinidade novas.
- **Só o mestre muda a afinidade e apaga essa relação** enquanto o vínculo existir. O jogador vê os corações e pode mudar a nota, na aba Relações, onde a linha traz a marca "familiar".
- Ao desfazer ou passar o vínculo, a relação anterior continua como uma relação comum, e o jogador volta a poder mudar a afinidade dela.
- A afinidade dá um bônus em combate, que o app mostra e não soma (ver "Bônus de afinidade").

**Divisão de status**

- Só o mestre liga, por vínculo, na ficha do familiar. Ele escolhe a porcentagem (1 a 100), se o familiar recebe, dá ou os dois, e o que divide: qualquer atributo, a Vida, a Estamina e o PM. Ao ligar, vêm marcados os oito atributos. A porcentagem começa em 0, e nada é dividido até o mestre escolher.
- Quem recebe ganha a porcentagem do valor base de cada atributo de quem dá, sem equipamento, arredondada de meio para cima. Na Vida, na Estamina e no PM, vale o máximo de quem dá, sem o que ele recebeu de outro vínculo.
- Quem cede não perde nada, e o recebido não é repassado. A CON recebida não aumenta a Vida nem a Estamina. O Poder total não muda.
- Cada valor recebido aparece na ficha com o nome de quem deu. Quem vê a ficha sem conhecer o vínculo lê "de familiar", sem o nome.
- O jogador lê a divisão e não a altera. Passar ou desfazer o vínculo desliga a divisão; a morte não desliga.

**Bônus de afinidade**

- A cada 2 de afinidade: +1,5% de dano em habilidade conjunta e +2% nos multiplicadores de dano e de defesa, em combate juntos. Com afinidade 10, são 7,5% e 10%.
- O app mostra o bônus no vínculo e na gaveta Cálculos, e não soma sozinho. Os bônus de familiares diferentes não somam: vale o de um só.

**Cores de energia:** cada familiar tem as próprias, separadas das do personagem a quem está ligado. Passar ou desfazer o vínculo não as apaga. O NPC sem vínculo mostra a galáxia padrão, e as cores voltam se ele for ligado de novo.

**Aviso:** quando o mestre liga um familiar a um PC, ou passa o vínculo para ele, o jogador desse PC recebe uma notificação com o nome dos dois.

**O jogador e os familiares do próprio PC**

- **Lê a ficha inteira** do familiar, mesmo que o mestre não tenha liberado o NPC: atributos, poder total, recursos, passivos, bônus, energia, caminhos, maestrias, perícias, cabeçalho, seções, imagens, itens e anotações. Não vê as Notas do mestre nem as Versões. O nível de ameaça segue a regra da seção 5.8.
- **Usa o atalho** de Vida, Estamina e PM do familiar. É a única coisa que ele altera. Vida e PM param em zero; a Estamina pode ficar negativa.
- Não edita mais nada: nem campos da ficha, nem itens. O jogador vê os itens do familiar, mas não os ativa, transfere, reivindica nem apaga.
- Isso vale só para quem está ligado direto ao PC dele. Os familiares de um familiar ele vê como qualquer NPC, pelo que o mestre liberar.

**O mestre** edita a ficha do familiar como a de qualquer NPC e usa o atalho em qualquer familiar. Nos familiares de um NPC, só ele usa o atalho.

**Os outros jogadores** veem um familiar como veem qualquer NPC, pelo que o mestre liberar (5.2). O app não mostra a eles a quem o familiar está ligado.

**PC ligado como familiar**

- Continua sendo PC: tem dono, aparece na lista de PCs, fala no chat, e o jogador dele continua editando a ficha.
- O jogador do personagem a quem ele está ligado tem o acesso de qualquer familiar: lê a ficha inteira, com as anotações, e usa o atalho. Não altera mais nada.
- O jogador do PC ligado vê, na própria ficha, "Ligado a Fulano". Se Fulano for um NPC não liberado, o vínculo não aparece para ele, para o nome não vazar. A nota e a afinidade ele não vê, porque são da ficha do outro (5.4).

**Morte e exclusão**

- Se o PC morre, os familiares continuam ligados a ele. O jogador dele continua lendo as fichas, mas o atalho para de funcionar. O vínculo fica assim até o mestre passar ou desfazer.
- Se quem morre é um PC ligado como familiar, o vínculo também continua, e só o mestre mexe na Vida, na Estamina e no PM dele: ficha arquivada é só leitura para os jogadores.
- Se um personagem é apagado, quem estava ligado a ele deixa de ser familiar.

**Onde aparece**

- **Ficha:** aba "Familiares", depois de Versões, só quando o personagem tem familiar. O jogador vê a do próprio PC; o mestre, a de qualquer personagem. Cada familiar é um cartão com ícone, nome, nível, raça, corações, nota, Vida, Estamina, PM, o atalho e "Abrir ficha". Só o mestre vê "Mudar afinidade". Na ficha de um familiar, quem abre é o mestre: o jogador não vê esta aba ali.
- **Ficha do familiar:** o cabeçalho diz "Ligado a Fulano", com a nota, os corações e o caminho de volta.
- **Fichas do mestre:** pílulas "PCs | NPCs | Familiares | Contas". "NPCs" mostra só quem não tem vínculo. "Familiares" mostra todos os ligados, com busca pelo nome do familiar e pelo nome de quem ele está ligado. O PC ligado aparece em "PCs" e em "Familiares".
- **Links e lore:** o familiar aparece como qualquer personagem, para quem pode vê-lo (7.8).

O familiar NPC não fala no chat: quem fala por ele é o mestre.

## 6. Itens

### 6.1 Regras gerais
- Cada item tem um **ID aleatório de 10 caracteres** (letras e números), gerado no cliente e único no banco.
- Cada item tem uma **categoria**: item ou equipamento (seção 6.10).
- Um item está sempre em um de três estados:
  - **No armazém:** sem dono. Qualquer jogador pode reivindicar pelo ID.
  - **Ativo** em uma ficha (ou NPC).
  - **Inativo** em uma ficha. Continua na ficha, mas fica na aba de inativos.

### 6.2 Criação
- Jogador cria item → vai direto para a própria ficha, ativo.
- Mestre cria item → vai para o armazém. Para entregar, o mestre passa o ID ao jogador.

### 6.3 Reivindicação
- O jogador digita o ID e o item é adicionado à sua ficha, desde que esteja no armazém.
- A reivindicação é feita por uma função do banco, que verifica o estado do item e faz a troca em uma única operação. Isso evita que dois jogadores peguem o mesmo item ao mesmo tempo.
- Quem souber o ID pode reivindicá-lo. O grupo aceita esse risco (ver seção 16).

### 6.4 Transferência entre PCs
- Jogador pode passar um item da sua ficha para outro PC.
- A transferência é direta, sem confirmação do recebedor. Ela aparece na ficha do recebedor.
- Assim como a reivindicação, é feita por função do banco.
- A imagem do item vai junto com ele.
- **Aviso:** quando a transferência acontece, o mestre e os dois jogadores envolvidos recebem um aviso automático, como "Luca mandou algo para Icarus.". O aviso não diz qual é o item e vai por canal privado, não pelo chat da mesa.
- O aviso não é gravado no servidor. Quem estiver offline não o recebe, mas a transferência continua aparecendo na ficha do recebedor.

### 6.5 Retirada
- Somente o mestre pode retirar um item de uma ficha ou NPC, ativo ou inativo.
- O item retirado volta para o armazém. Não é apagado.

### 6.6 Ativar e desativar
- O dono da ficha pode ativar ou desativar os próprios itens.
- O mestre pode ativar ou desativar qualquer item.

### 6.7 Visibilidade de itens de NPC

Liberar a ficha de um NPC não libera automaticamente os itens dele.

- Cada item de NPC tem uma flag **"visível ao jogador"**, desligada por padrão.
- O mestre liga a flag item a item, para mostrar só o que o jogador pode saber.
- Itens de PC são visíveis apenas ao dono e ao mestre. Outro PC não vê, mesmo que a ficha esteja em contato com ele por uma relação.
- Quando um item de NPC é entregue a um PC, ele passa a ser do PC e segue as regras de item de PC.

### 6.8 Imagem do item

- Cada item pode ter **uma imagem**, opcional, de tamanho de ícone (lado maior de até **128 px**, exibido em 32 × 32).
- A imagem pode ser **enviada** ou **escolhida** na biblioteca de pixel art (ver seção 12.7). Ícones de item costumam ser pixel art.
- Quem pode definir ou trocar a imagem segue a tabela da seção 3: o mestre em qualquer item, e o jogador só nos itens da própria ficha.
- A imagem de um item de NPC segue a flag "visível ao jogador": se o item estiver oculto, a imagem também fica oculta.
- Ao trocar ou remover a imagem, o arquivo anterior continua na biblioteca (seção 12.7).

### 6.10 Itens e equipamentos

Itens e equipamentos seguem a mesma lógica: a mesma tabela, o mesmo ID, o armazém, a transferência, a retirada, a ativação, a imagem e a visibilidade. A categoria os separa.

- **Equipamento:** arma, armadura ou escudo. Tem dado da arma (D4 a D100, opcional), atributo do dano (FOR a CAR, opcional) e bônus (texto livre, opcional, por exemplo "+25%").
- **Efeitos de equipamento (F15, decisões do dono de 20/12/2026):** cada equipamento pode ter vários efeitos calculados, com alvo (um dos oito atributos, um passivo de `bonus_ficha` ou o dano), tipo (fixo, ou porcentagem da base sem nenhum equipamento) e valor. Enquanto o equipamento está ativo e na ficha, os efeitos de atributo e de passivo entram sozinhos na ficha, com a origem à vista; o poder total conta só os atributos base. Os efeitos de dano e o atributo do dano são só informação: o dano e as rolagens são feitos fora do app. O mestre e o dono do PC ativo editam os efeitos (decisão do dono de 20/12/2026; a RLS já permitia); o editor sugere efeitos lidos do texto do bônus, que o mestre confirma um a um, e o texto nunca é apagado. Os efeitos seguem a visibilidade do item e vão no backup e na importação por JSON.
- **CON de equipamento:** efeito com alvo CON tem a marca **"Conta para Vida e Estamina"**, desligada por padrão. Desligada, a CON do efeito entra no atributo e na redução física, mas não no HP nem na Estamina. Ligada, conta para tudo. A marca aparece no editor só quando o alvo é a CON. Efeito direto em HP ou Estamina não depende dela. INT e VON de equipamento contam para o PM.
- **Item:** os demais. Dado e bônus ficam vazios.
- A aba Itens mostra os dois grupos separados. A aba Ficha mostra os equipamentos ativos em leitura, com o ícone de cada um; sem imagem, uma armadura apagada guarda o lugar (F21.4).
- Na ficha, a descrição de cada item e equipamento fica sempre à vista, em destaque, porque é nela que costuma estar o poder especial.
- O item de PC segue a regra de visibilidade de item de PC. O de NPC, a do item de NPC.

### 6.9 Itens de PC arquivado

- Desde a F17.1, o mestre decide sobre os itens no próprio ato de marcar a morte: devolver ao armazém ou deixar na ficha. As regras de aviso abaixo valem só para as pendências antigas, ainda abertas.
- Antes, quando o mestre marcava a morte de um PC, nenhum item era movido. Os itens ficavam na ficha arquivada.
- O mestre recebe um aviso pendente, com o nome do personagem e a quantidade de itens, perguntando o que fazer. As opções são:
  - **Retirar:** os itens voltam ao armazém (seção 6.5).
  - **Deixar com o personagem:** os itens continuam na ficha arquivada.
- O aviso fica guardado até o mestre decidir. Ele pode decidir depois, a qualquer momento, pela ficha arquivada. Ao contrário dos avisos de afinidade e de transferência, este não é só em tempo real: ele continua pendente se o mestre estiver offline.
- Enquanto os itens estiverem na ficha arquivada, os jogadores não podem transferi-los nem reivindicá-los. Só o mestre os retira.
- Itens deixados com o personagem seguem a regra de itens de PC (seção 6.7): visíveis só ao dono e ao mestre.

## 7. Lore (mundo)

### 7.1 Estrutura
- Árvore de **pastas dentro de pastas**, sem limite de profundidade.
- Dois tipos de nó: **pasta** (contém outros nós) e **documento** (texto em markdown). Pastas podem ter uma data opcional. Cada documento fica em uma única pasta.
- Nomes como dimensão, universo, galáxia, sistema solar, planeta, continente e reino são sugestões, não níveis fixos.

### 7.2 Edição
- Somente o mestre cria, edita, move e apaga nós.

### 7.3 Imagens da lore

- **Pasta:** pode ter um **ícone** em pixel art, de lado maior de até **128 px**, exibido em 32 × 32, escolhido na biblioteca de pixel art ou enviado e marcado como pixel art. Serve para identificar a pasta na árvore.
- **Documento:** pode ter uma **capa**, de lado maior de até **1600 px**. Serve para cenas, cidades, batalhas e acontecimentos.
- Ao abrir o documento, a capa aparece no topo, em tela cheia com toque para ampliar.
- A imagem segue a mesma visibilidade do nó: o jogador só vê se o nó estiver liberado para a sua ficha.
- Ao trocar ou remover a imagem, a anterior continua na biblioteca (seção 12.7).
- Somente o mestre envia e troca imagens da lore.

### 7.4 Liberação para fichas
Liberação é feita por ficha, em nível de nó. Cada nó guarda uma allowlist com os IDs das fichas de PC que podem vê-lo, então o conteúdo vai só para a pessoa certa. Um mesmo nó pode estar liberado para um jogador e não para outro. Como a liberação é por ficha, um PC novo não herda as liberações do anterior (decisão 82).

- **Liberar pasta inteira:** ao clicar em "liberar" numa pasta, o mestre recebe um diálogo com duas opções:
  - **Liberar tudo:** libera a pasta e tudo que está dentro dela, inclusive o conteúdo criado depois.
  - **Selecionar:** abre a árvore da pasta com caixas de marcação. Só o que o mestre marcar é liberado.
- **Liberar um documento** isolado também é possível.
- **Revogar:** o mestre pode remover qualquer liberação.
- Um nó liberado de forma recursiva cobre todos os filhos, inclusive os criados depois.
- Um nó liberado por seleção vale só para ele, não para os filhos.

### 7.5 Visibilidade
- Cada jogador vê somente os nós liberados para a sua ficha.
- Um mesmo nó pode ser liberado para jogadores diferentes, e cada um vê uma parte diferente da árvore.
- Documentos e pastas liberados aparecem na aba Conhecimentos da ficha, como referências vivas: se o mestre editar o documento, o jogador vê a versão atual. Se a liberação for revogada, o item some da aba.

### 7.6 Texto com imagens (lore e conhecimentos)

Documentos da lore, conhecimentos, entradas e anotações livres da ficha aceitam **texto em markdown com imagens embutidas**, para dar imersão à leitura.

- O autor escreve o texto normalmente e usa o botão **"Inserir imagem"** para colocar uma imagem no ponto do cursor. O seletor de imagens é descrito na seção 12.9.
- A imagem inserida ocupa uma linha própria, com uma legenda opcional.
- Imagens embutidas no texto têm lado maior de até **1600 px**.
- Quem pode inserir imagens nos conhecimentos é o dono da ficha. Nos documentos da lore, somente o mestre.
- Se a imagem embutida for removida do texto, ela continua na biblioteca e pode ser inserida de novo depois.
- Os conhecimentos liberados pelo mestre mostram o texto e as imagens atuais da lore, seguindo a visibilidade de cada imagem (ver seção 12.8).

### 7.7 Compatibilidade com .md

- O texto dos documentos e conhecimentos é markdown padrão.
- As imagens são escritas no padrão de markdown (`![legenda](caminho)`), e o app troca o caminho por uma referência interna ao gravar (ver seção 12.8).
- Ao exportar pelo backup, cada documento vira um arquivo `.md` que abre em qualquer editor, com as imagens em uma pasta ao lado.

### 7.8 Links entre nós da lore

Qualquer nó da lore pode ser ligado a outro, mesmo que estejam em pastas diferentes. Isso permite navegar pelos acontecimentos do mundo sem seguir a árvore de pastas.

- **Como inserir:** ao digitar `/` no editor, abre-se uma busca por nome. Conforme o mestre digita, a lista mostra os nós que combinam com o texto, com o caminho de cada um (por exemplo, "Planeta Thessa > Continente Norte > Reino de Brenn"). Ao escolher um item, o app insere o link. O caminho ajuda a diferenciar nomes repetidos.
- **Busca:** feita sobre um índice local de títulos, carregado pelo app. A resposta é imediata, sem consulta ao servidor a cada tecla. O mesmo comando `/` também busca NPCs, PCs e itens.
- **Teclado:** no celular, a lista aparece logo abaixo do cursor. No computador, as setas navegam e Enter insere.
- **Gravação:** o link é guardado como referência interna (`lore:ID`), e não como caminho de pasta. Mover o nó de pasta não quebra o link.
- **Como aparece:** o link mostra o nome do nó de destino. Ao tocar, o app abre esse nó.
- **Link para conteúdo não liberado:** o jogador que não tem acesso ao destino vê o link como "conteúdo não liberado", sem o nome do nó. Assim, o título de um segredo não vaza.
- **Link para nó apagado:** o link mostra "conteúdo removido".
- **Referenciado por:** cada documento mostra, no fim, a lista de nós que o citam. A lista só mostra os nós que o usuário pode ver.
- **Guia da aventura:** os links do guia (NPCs, PCs, lore e itens) usam o mesmo mecanismo, com o comando `/`.
- **Familiares (5.14):** entram na busca e nos links como qualquer NPC. O jogador do personagem a quem o familiar está ligado vê o nome e abre o link, mesmo com o NPC não liberado.
- **Link para PC:** o nome do PC aparece no texto para quem puder ler o documento, porque os nomes são conhecidos pelo grupo. A ficha abre para o dono, para o mestre e para os jogadores que receberam liberação (seção 5.10). Para os demais, o nome aparece sem navegação.
- **Citado em (PC):** a ficha de PC mostra a lista de documentos da lore que o citam. A lista respeita a visibilidade de quem está olhando, e aparece para o dono e para o mestre.
- Um link não libera nada. Liberar um nó não libera os nós que ele cita, e um link para um nó não liberado não dá acesso a ele.

### 7.9 Linha do tempo da lore

A linha do tempo mostra os documentos da lore em ordem cronológica do mundo. O mundo é contado aos poucos: um documento criado hoje pode tratar do passado, do presente ou do futuro, e pode ser inserido em qualquer ponto da linha. A ordem de cadastro no app não tem efeito sobre a linha.

- **Ano do mundo:** número inteiro, que aceita valores negativos para o passado distante (por exemplo, -340). O ano é o eixo principal da linha.
- **Texto de exibição:** descrição livre da data, como "inverno, após a queda de Vastmoor". O texto é só para leitura e não é usado para ordenar.
- **Posição dentro do ano:** eventos do mesmo ano são ordenados por uma posição numérica fracionária. Uma posição 1,5 fica entre 1 e 2. Ao inserir um evento "antes de" ou "depois de" outro, o app calcula a posição sozinho. Quando as posições ficam muito próximas, o app redistribui as posições daquele ano.
- **Reordenar:** o mestre pode arrastar um evento na linha. Só a posição do evento arrastado muda. Os outros eventos ficam onde estão.
- **Quem entra:** só documentos com ano aparecem na linha. Documentos sem ano ficam numa lista "sem data", separada da linha, visível só para quem pode ver o documento. Para entrar na linha, o mestre preenche o ano do documento que estava em "sem data".
- **Visibilidade:** o jogador vê só os documentos liberados para a sua ficha. Um evento secreto não aparece na linha, mesmo que tenha ano.
- **Navegação:** cada item abre o documento. Ao abrir um evento, aparecem os links dele e a lista "Referenciado por" (seção 7.8). Os links entre nós continuam funcionando a partir dele.
- Somente o mestre edita o ano, o texto de exibição e a posição.

### 7.10 Estrutura da lore: pastas, documentos e linha do tempo

A lore se organiza em três partes, que se complementam:

- **Pastas (a árvore):** organizam o mundo por lugar e hierarquia, de dimensão até reino. Uma pasta pode ser genérica, como "Conhecimento de energia", e não precisa de data. Pastas podem ter uma data opcional.
- **Documentos (a história):** contam os acontecimentos e as informações do mundo. Cada documento fica em uma única pasta.
- **Linha do tempo (uma vista por ano):** mostra só os documentos com ano do mundo, em ordem cronológica. Não é uma pasta nem uma estrutura nova: é outra forma de ver os mesmos documentos.

Exemplo de organização:

```
Dimensão Éter
├─ Universo Aurelion
│  └─ Sistema Vael
│     └─ Planeta Thessa
│        └─ Continente Norte
│           ├─ Reino de Vastmoor
│           │  ├─ Fundação de Vastmoor        (-340)
│           │  ├─ Queda de Vastmoor           (1031)
│           │  └─ Guerra das Cinzas           (-12)
│           └─ Reino de Brenn
│              └─ Rota das caravanas          (1032)
└─ Dimensão Sombra
   └─ ...
```

Regras:
- Um documento fica em uma única pasta. Para que ele apareça em outros lugares, usa-se um link (seção 7.8), que não muda a pasta de origem.
- A árvore e a linha do tempo mostram os mesmos documentos, respeitando a visibilidade de cada jogador.
- Mover uma pasta não altera o ano dos documentos dentro dela.
- Mudar um documento de pasta não altera o ano dele.
- Pastas podem ser criadas, renomeadas, movidas e apagadas pelo mestre.
- Ao apagar uma pasta que tem documentos, o app pede para escolher a pasta de destino dos documentos ou confirmar a exclusão de tudo. Para confirmar a exclusão de tudo, o mestre digita o nome da pasta.

### 7.11 Facções

- O mestre cria, edita e apaga facções. Cada uma tem nome, cor e, se ele quiser, descrição e um ícone da biblioteca de imagens.
- **Cor da facção:** uma cor livre, com oito cores prontas de atalho. O código fica guardado como foi escolhido; se a cor for escura demais para o fundo, só o desenho clareia.
- Documentos da lore, NPCs e PCs podem ser ligados a uma ou mais facções. Pastas não.
- O jogador vê uma facção só quando ela tem pelo menos um documento liberado para a sua ficha, um NPC liberado ou um PC, com ligação não secreta. Dentro dela, vê só esses. As contagens seguem a mesma regra.
- Quem vê a facção lê o nome, a cor, a descrição e o ícone.
- O mestre pode marcar uma ligação como secreta. O documento ou o personagem continua visível onde já era, mas nenhum jogador vê que ele é da facção, nem o dono do PC.
- Ligar a uma facção não libera nada.
- Apagar uma facção não apaga os documentos nem os personagens.
- O banco aplica essas regras: o que o jogador não pode ver não é enviado ao aparelho dele.

## 8. Guia da aventura do dia (mestre)

Ferramenta de planejamento para o mestre preparar e consultar cada sessão.

### 8.1 Visibilidade
- Visível somente ao mestre. Os jogadores não veem o guia. Quando o mestre avisa uma sessão, eles recebem só o título, a data e a hora.

### 8.2 Conteúdo
- Um guia por sessão, com título e, se o mestre quiser, data e hora.
- Texto em markdown, já criado com um modelo de seções:
  - Sinopse
  - Objetivos
  - Cenas (lista ordenada, com título e descrição)
  - NPCs envolvidos (links para os NPCs)
  - Lore relacionada (links para os nós de lore)
  - Itens e recompensas (links para os itens)
  - Checklist de preparação
- O mestre pode editar o modelo livremente, apagar seções e acrescentar outras.
- O guia não aceita imagens embutidas no MVP (ver seção 14).

### 8.3 Uso
- Lista ordenada por data, com o mais recente em destaque; os guias sem data ficam no grupo "Sem data". O mestre escolhe se avisa os jogadores de uma sessão com data e hora, e se avisa quando elas mudam.
- Com o aviso ligado, os jogadores recebem um lembrete antes da sessão. O mestre escolhe o tempo em cada guia, de 1 a 72 horas; nasce em 6. Se a data, a hora ou o tempo mudar, o lembrete é refeito.
- Opção de **duplicar** um guia, útil para aventuras que se repetem em formato semelhante.
- Pensado para ser consultado durante a sessão, com boa legibilidade no celular.

## 9. Chat

### 9.1 Escopo
- Um único canal de chat para toda a mesa.
- Sem conversas privadas no MVP.
- Cada mensagem mostra o nome e o ícone do personagem de quem enviou; o mestre aparece como "Mestre". O e-mail não aparece nem é enviado. O jogador sem personagem vivo aparece com o nome do último, com o selo de morto.
- Avisos automáticos (transferência de item e afinidade) não vão para o chat. Eles seguem os canais privados das seções 5.4 e 6.4.

### 9.2 Armazenamento
- As mensagens são retransmitidas em tempo real. O servidor é só passagem: guarda cada uma por **12 horas**, para quem estava com o app fechado ou sem conexão, e depois a apaga.
- Ao abrir, ao reconectar e ao voltar para a tela, o app busca no servidor o que o aparelho ainda não tem.
- Só quem é da mesa lê as mensagens guardadas. O nome de quem fala é posto pelo servidor, pelo login; o e-mail não é guardado com elas.
- Cada aparelho guarda o próprio histórico no navegador (IndexedDB).
- Cada mensagem é apagada do aparelho 2 dias depois de enviada.
- Quem ficar mais de 12 horas sem abrir o app perde o que foi enviado antes disso. Isso deve constar no manual.

### 9.3 Notificações
- **Com o app aberto:** contador de mensagens não lidas e aviso visual ou sonoro. Em outra aba, um aviso na tela mostra o nome e o começo da mensagem; tocar nele abre o Chat.
- **Com o app fechado ou em segundo plano:** notificação push pelo navegador (Chrome, Edge ou Firefox, no computador ou no Android).
  - No iPhone, a notificação só chega com o app na Tela de Início (iOS 16.4 ou mais novo).
  - O conteúdo da mensagem não vai na notificação por padrão. A notificação diz só quem enviou: "Nova mensagem de *Nome*" ou "Nova mensagem do Mestre".
  - O envio é feito por uma função do servidor (ver seção 12), chamada pelo cliente de quem enviou a mensagem. Ela não recebe o texto.
- **Preferência:** em Sistema, cada usuário liga as notificações em cada aparelho e escolhe os assuntos: Sessão marcada, Lembrete da sessão e Novo familiar (jogadores) e Chat.
- Quem envia a mensagem não recebe notificação da própria mensagem.

## 10. Backup

- Botão que baixa um arquivo **ZIP** com tudo o que o usuário pode ver:
  - Um arquivo JSON com os dados (fichas, maestrias, perícias, itens, relações, notas, guias, versões salvas das fichas e configurações).
  - Os documentos da lore e os conhecimentos como arquivos `.md`, com as imagens embutidas.
  - Uma pasta de imagens com todas as imagens enviadas que o usuário pode ver, incluindo ícones, capas e as imagens embutidas nos textos.
- **Mestre:** exporta tudo, inclusive as versões salvas de todas as fichas.
- **Jogador:** exporta a própria ficha, os itens, as relações, as anotações, as imagens dessas fichas e itens, os conhecimentos, as versões salvas da própria ficha e o que foi liberado para ele, com as imagens dos nós liberados.
- O backup inclui todas as imagens que o usuário pode ver, inclusive a pixel art, porque as imagens também fazem parte da lore.
- O backup não inclui o histórico do chat (o servidor só o guarda por 12 horas) nem dados de login.
- A importação fica para depois do MVP (ver seção 14).

## 11. Manuais de uso (entregáveis do MVP)

A documentação de uso é um README em markdown, no repositório. Faz parte da entrega do MVP, não do backlog. A aba "Ajuda" do app mostra a parte do papel de quem usa. O README deve dar ênfase à lore, à linha do tempo, aos links entre personagens, itens e lore, e aos conhecimentos.

- **Manual do jogador:** login, ficha, abas, recursos, passivos e bônus, maestrias e perícias, seções e campos, imagens, itens, relações e afinidade, avisos de afinidade e de transferência de item, versões da ficha, conhecimentos (com texto e imagens), anotações, lore, chat, notificações, backup e limitações conhecidas (como o chat offline e o iPhone, em que as notificações pedem o app na Tela de Início).
- **Manual do mestre:** tudo do manual do jogador, mais cadastro de jogadores, estrutura da lore (pastas, documentos e linha do tempo), links entre nós com o comando `/`, seletor de imagens, etiquetas obrigatórias nas imagens e comando `/imagem`, liberação de lore, ícones de pasta e capas de documento, texto com imagens na lore, criação de NPCs, visibilidade de seções, campos, anotações, imagens e itens de NPC, nível de ameaça (cálculo, comparação entre fichas e liberação), notas do mestre, guia da aventura do dia, itens (armazém, entrega, retirada), aba do sistema de jogo e backup completo.

Os manuais devem ser atualizados sempre que uma funcionalidade mudar.

## 12. Arquitetura e stack

### 12.1 Visão geral

```
Celular / PC
  └─ SPA em React + TypeScript (PWA), publicado na Vercel
        │  supabase-js, com o token do usuário logado
        ▼
Supabase
  ├─ Auth: login com Google e validação da sessão
  ├─ API automática (PostgREST): leitura e escrita nas tabelas
  ├─ Row Level Security (RLS): regras de quem vê e altera cada dado
  ├─ Funções SQL (RPC): operações que envolvem mais de uma tabela
  ├─ Storage: arquivos de imagem
  ├─ Realtime: canal do chat da mesa e canais privados de aviso
  └─ Edge Functions: envio de notificações push

Vercel
  └─ Arquivos estáticos do app, incluindo a biblioteca de pixel art
```

O navegador conversa diretamente com o Supabase. Não existe servidor de aplicação próprio no MVP. As permissões ficam no banco (RLS), e não apenas na interface.

### 12.2 Stack

| Camada | Tecnologia | Função |
|---|---|---|
| Linguagem | TypeScript | Tipagem em todo o código, inclusive nos tipos gerados do banco |
| Interface | React | Componentes e navegação |
| Build | Vite | Empacotamento e servidor de desenvolvimento |
| Dados no cliente | TanStack Query | Cache, revalidação e estados de carregamento |
| Markdown | react-markdown, com rehype-sanitize | Exibição de lore, conhecimentos, fichas e guias, sem executar HTML embutido |
| Arrastar e soltar | dnd-kit | Reorganização de pastas, seções e entradas |
| PWA | vite-plugin-pwa (Workbox) | Service worker, cache do app e instalação na tela inicial |
| Histórico do chat | Dexie (IndexedDB) | Armazenamento local das mensagens em cada aparelho |
| Compressão de imagem | Canvas no navegador | Redimensiona e converte para WebP antes do envio |
| Banco e autenticação | Supabase (Postgres, Auth) | Dados, login com Google e permissões |
| Armazenamento de imagens | Supabase Storage | Arquivos de imagem enviados por usuários |
| Tempo real | Supabase Realtime | Chat da mesa e avisos privados |
| Funções do servidor | Supabase Edge Functions | Notificações push |
| Hospedagem | Vercel | Publicação automática a partir do GitHub |
| Testes | Vitest e Playwright | Unitários, fluxos no navegador e testes de permissão |

### 12.3 Responsabilidades do Supabase

| Tarefa | Mecanismo |
|---|---|
| Leitura e gravação de fichas, seções, entradas, lore, relações, guias e atalhos | API automática, com RLS |
| Login e lista de e-mails autorizados | Auth, com a tabela de autorizados consultada pelas políticas |
| Reivindicar item pelo ID | Função SQL que verifica o estado e faz a troca em uma operação |
| Transferir item entre PCs | Função SQL com as mesmas verificações de permissão |
| Retirar item (somente mestre) | Função SQL restrita ao papel de mestre |
| Liberar pasta ou documento para uma ficha | Gravação na tabela de liberações, com RLS que permite só ao mestre |
| Apagar pasta com documentos | Função SQL que move ou apaga o conteúdo em uma operação, depois da confirmação no app |
| Nível de ameaça e poder total | Funções SQL: o nível compara duas fichas, e o poder total só é devolvido ao mestre e ao dono da ficha. Os atributos dos PCs não saem do banco |
| Recursos, passivos, bônus efetivo e multiplicador | Cálculo no navegador, a partir dos atributos que o usuário já pode ler. Nada é guardado |
| Salvar e restaurar versão da ficha | Função SQL que guarda o texto da ficha e mantém 5 versões por ficha. Restaurar salva antes o estado atual |
| Upload e leitura de imagens | Storage, com bucket privado e RLS nos objetos |
| Biblioteca de imagens | Mesmo Storage para todas as imagens. Quem vê cada imagem segue a visibilidade do conteúdo que a usa. A pixel art compartilhada pode ser escrita por qualquer usuário autenticado |
| PDF do sistema de jogo | Mesmo Storage privado, em pasta própria, fora da biblioteca de pixel art. Leitura por todos os usuários autenticados, escrita só pelo mestre |
| Marcar morte de PC | Função SQL restrita ao mestre: arquiva a ficha e, no mesmo ato, devolve os itens ao armazém ou os deixa na ficha |
| Desarquivar e apagar PC | Funções SQL restritas ao mestre: desarquivar falha se o dono tiver outro PC ativo; apagar só vale para PC arquivado e devolve os itens ao armazém |
| Ligar, criar e desfazer familiar | Funções SQL restritas ao mestre, que gravam o vínculo e a relação em uma operação. O banco recusa o vínculo que fecha um círculo |
| Ajustar Vida, Estamina e PM de um familiar | Função SQL para o mestre e para o jogador do personagem a quem ele está ligado. Muda só os três valores |
| Decidir sobre itens de PC arquivado | Função SQL restrita ao mestre: retira os itens ou só fecha a pendência |
| Linha do tempo | Consulta ordenada por ano e posição, com o mesmo RLS dos nós da lore |
| Busca de imagens por nome e etiqueta | Consulta no Postgres, com o mesmo RLS das mídias |
| Registrar uso de imagens | Função SQL que atualiza as referências de visibilidade. Imagens não são apagadas automaticamente |
| Apagar imagem da biblioteca | Função SQL restrita ao mestre. O app avisa antes se a imagem estiver em uso |
| Chat em tempo real | Realtime, em canal único com autorização para os membros da mesa |
| Avisos de afinidade e de transferência | Realtime, em canais privados (mestre e envolvidos), sem gravação |
| Notificação push do chat | Edge Function que envia o aviso, sem o texto da mensagem |
| Lembrete da sessão | Agendador do banco, a cada 15 minutos, que chama uma Edge Function. Cada lembrete sai uma vez só |

### 12.4 Modelo de dados (principais tabelas)

Os dados que precisam de visibilidade diferente ficam em tabelas separadas, porque o RLS filtra linhas, e não campos dentro de uma linha. O schema detalhado está no rascunho anexo a esta versão.

- **usuarios_autorizados:** e-mail, papel (mestre ou jogador).
- **preferencias_usuario:** e-mail, era, modo sóbrio e notificações de sessão, de lembrete, de familiar e do chat.
- **configuracao_mesa:** sem uso desde os sete níveis de ameaça (5.8). Continua no banco e no backup.
- **personagens (identidade):** id, tipo (PC ou NPC), nome (obrigatório), dono (só PC), NPC liberado ao jogador (somente o nome), nível de ameaça liberado ao jogador (só NPC), atributos liberados ao jogador (só NPC). Todo jogador lê os PCs e os NPCs liberados.
  - **vinculado_a_id** (5.14): a quem o personagem está ligado, ou nulo. Só o mestre grava. A coluna não é lida pela API: o vínculo sai só pela função `vinculos_visiveis`, que devolve ao jogador apenas o que ele pode saber. Por isso a leitura da tabela é liberada coluna a coluna, e **toda coluna nova precisa do próprio `grant select`**.
  - Ligar, criar, desfazer e ajustar os recursos passam por funções: `ligar_familiar`, `criar_familiar`, `desfazer_vinculo` e `ajustar_recurso_familiar`. Um trigger recusa o círculo e o vínculo com quem está morto.
- **campos_cabecalho:** id, personagem, chave, valor, ordem, visível ao jogador (só NPC). Um campo por linha, para que campos ocultos não sejam enviados junto com os visíveis.
- **atributos_personagem:** personagem, código (um dos oito: FOR, CON, DES, AGI, INT, VON, PER, CAR), valor inteiro, dado (D4, D6, D8, D10, D12, D20, D100 ou vazio), principal (sim ou não), sacrifício em percentual. Criada automaticamente com os oito atributos em cada ficha nova.
- **textos_personagem:** personagem, tipo (anotações; maestrias e perícias só como texto antigo, em leitura), texto em markdown, visível ao jogador (só NPC). Uma linha por tipo e por personagem. Tabela separada, pelo mesmo motivo.
- **ficha_sistema:** uma linha por personagem, criada por trigger: classe (físico ou mágico), nível, resets, HP base, Estamina base, base de PM, HP, Estamina e PM atuais (nulo significa no máximo), Bônus de Sorte, pontos físicos reservados, nível energético, categoria, teto e excedente de PM (sem uso desde a v1.40), marca de bases já convertidas para o Códice, pontos de refinamento, polaridade, raça (texto livre de até 40 letras, F17.4) e cores de energia (núcleo, braços e brilho, em código hexadecimal; vazio é o padrão, F16.11). Segue a visibilidade dos atributos.
- **bonus_ficha:** id, personagem, campo (hp, estamina, pm, carga, velocidade, reducao_fisica, reducao_magica, acoes_rapidas ou acoes_turno), valor numérico, nota, ordem. Um bônus por linha. Segue a visibilidade dos atributos.
- **maestrias_personagem:** id, personagem, nome, tipo (aprendizado ou reset), raridade, nível (1 a 5), atributo, pontos, ações extras, efeito em markdown, ordem, visível ao jogador (só NPC). No máximo 5 por atributo, validado por trigger.
- **pericias_personagem:** id, personagem, nome, nível opcional, atributo opcional, efeito em markdown, custo em texto, ordem, visível ao jogador (só NPC).
- **caminhos_personagem:** id, personagem, caminho (um dos 12), nível de domínio, anotações, ordem. Um por caminho e por personagem. Segue a visibilidade dos atributos.
- **imagens_personagem:** personagem, papel (ícone ou retrato), mídia, visível ao jogador (só NPC).
- **secoes:** id, personagem, nome, ordem, visível ao jogador (só NPC).
- **entradas:** id, seção, título, campos em JSON, descrição em markdown, ordem. A visibilidade segue a seção.
- **itens:** id de 10 caracteres, nome, descrição, categoria (item ou equipamento), dado da arma e bônus (só equipamento, opcionais), personagem (ou nulo, se estiver no armazém), ativo, visível ao jogador (só NPC), imagem (referência a uma mídia).
- **nos_lore:** id, pai, tipo (pasta ou documento), título, conteúdo em markdown, ordem, imagem de ícone ou capa (referência a uma mídia), ano do mundo (inteiro, pode ser negativo), texto de exibição da data, posição dentro do ano (número fracionário).
- **links:** origem (nó da lore, entrada, anotação de ficha, maestria ou guia da aventura) e destino (nó da lore, personagem ou item). Atualizada a cada salvamento do texto, para montar a lista de referências.
- **liberacoes_lore:** nó, personagem liberado (só PC), modo (recursivo ou só o nó).
- **faccoes:** id, nome, cor (código hexadecimal), descrição e ícone (referência a uma mídia).
- **faccao_ligacoes:** facção, documento da lore ou personagem, e se é secreta.
- **conhecimentos:** id, personagem (PC), título, conteúdo em markdown. Só os criados pelo jogador. Os liberados pelo mestre são derivados de `liberacoes_lore`, como referências vivas ao nó.
- **midias:** id, caminho no Storage, largura, altura, tamanho em bytes, quem enviou, data de envio, hash do conteúdo (para não guardar a mesma imagem duas vezes), nome, etiquetas (pelo menos uma), tipo (pixel art, ilustração ou retrato), indicação de pixel art compartilhada (aparece na aba Biblioteca do seletor).
- **midia_referencias:** mídia, tipo de origem (imagem de personagem, item, nó da lore, entrada, anotação, guia ou conhecimento), id de origem. Usada para saber quem pode ver cada imagem.
- **relacoes:** ficha, alvo (NPC ou PC), afinidade de 1 a 10, nota curta.
- **notas_mestre:** texto por personagem, lido e editado só pelo mestre.
- **guias_sessao:** id, título, data e hora opcionais, conteúdo em markdown, quando os jogadores foram avisados e de qual data, o tempo do lembrete, quando ele sai e quando saiu.
- **atalhos_sistema:** nome, link, texto de referência, ordem.
- **pdfs_sistema:** nome, caminho no Storage (pasta própria, fora da biblioteca de pixel art), tamanho (até 15 MB), ordem.
- **pendencias_mestre:** pendências que esperam a decisão do mestre. Hoje, só a dos itens de PC arquivado: personagem, decisão tomada (retirar ou deixar), data de criação e de resolução. Fica aberta até o mestre decidir.
- **fichas_versoes:** id, personagem, data, nome opcional, conteúdo da ficha em JSON (atributos, recursos, bônus, maestrias, perícias, caminhos, cabeçalho, seções, entradas e anotações, somente texto). Máximo de 5 por ficha.
- **mensagens_chat:** id, autor (id do personagem ou "mestre"), nome, morto, texto (até 500 letras) e quando foi enviada. Apagada depois de 12 horas. O app só lê; escrever passa pela função `enviar_mensagem_chat`.
- **inscricoes_push:** usuário e dados de inscrição do navegador.

Imagens nunca são guardadas como URL. A tabela `midias` guarda o caminho interno, e os textos guardam apenas uma referência à mídia (ver seção 12.8).

Os campos de entradas são guardados em JSON, com validação no código. Os campos do cabeçalho ficam em linhas (`campos_cabecalho`), para que a visibilidade seja aplicada campo a campo pelo banco.

### 12.5 Segurança

- A chave pública (`anon key`) fica no aplicativo. Ela é segura de expor porque o acesso é controlado pelo RLS.
- A chave de serviço (`service_role key`) nunca vai para o navegador nem para o repositório. Fica só nas Edge Functions, como variável de ambiente.
- Toda tabela tem RLS ativo. Nenhuma tabela fica sem política.
- Campos ocultos ficam em tabelas ou linhas separadas dos campos visíveis. Nenhum campo oculto fica na mesma linha de um campo visível, para que o banco possa filtrar o que o jogador recebe.
- O bucket de imagens é **privado**, e todas as imagens ficam nele. Uma mídia só é lida se pelo menos um conteúdo que a usa estiver visível para o usuário naquele momento. Imagem oculta de NPC não gera link para o jogador. A pixel art compartilhada é a exceção: lida e escrita por qualquer usuário autenticado. O app gera links temporários de acesso para exibir as imagens.
- Atributos de PC nunca são enviados ao navegador de outro jogador. O poder total só vai ao mestre e ao dono da ficha. O nível de ameaça é calculado no banco, que devolve só o nível (seção 5.8). Para NPC, só quando o mestre liberou. Recursos, passivos, energia e bônus seguem a mesma regra dos atributos.
- Cada política tem teste automatizado com usuários de cada papel: mestre, jogador, NPC liberado e NPC não liberado.
- Os testes de permissão cobrem também campos ocultos, anotações ocultas, imagens ocultas, itens no armazém, versões de NPC, relações com NPC não liberado, nível de ameaça e poder total.
- O envio de arquivos aceita somente os formatos listados na seção 12.7. A validação acontece no navegador e de novo no servidor, por política do bucket e por verificação do tipo real do arquivo.
- O markdown é renderizado sem HTML embutido. Isso impede que um texto execute código no app.

### 12.6 Banco de dados como código

- Alterações no schema são feitas por migrações SQL versionadas no repositório, usando a CLI do Supabase.
- Os tipos TypeScript são gerados a partir do schema. Uma mudança no banco que não for refletida no código quebra o build.

### 12.7 Imagens e biblioteca de pixel art

**Componente de upload (comum a fichas, itens, lore e textos):**
- Um botão "Enviar imagem" abre o seletor do dispositivo:
  - No celular, oferece as opções do sistema: galeria, câmera ou arquivos.
  - No computador, abre a janela de seleção de arquivos.
- Antes de enviar, o app pede um **nome** e pelo menos uma **etiqueta**. Sem etiqueta, a imagem não é enviada, e o app avisa o motivo.
- Abaixo do botão, um aviso fixo informa o que é aceito:
  - **Formatos:** JPEG, PNG e WebP.
  - **Tamanho máximo do arquivo original:** 15 MB.
  - **Não aceitos:** GIF animado, SVG e vídeos.
- Se o arquivo escolhido não for aceito, o app mostra a mensagem de erro com o motivo (formato não suportado ou arquivo maior que o limite), e não envia nada.
- Antes de salvar, o app mostra uma **pré-visualização** da imagem já ajustada, com a opção de confirmar ou escolher outra.
- **Aviso de resolução:** se o arquivo for menor que o tamanho escolhido, o app avisa que a imagem pode ficar borrada e pede confirmação. O aviso não bloqueia o envio.
- **Marcação de pixel art:** caixa "Esta imagem é pixel art". Quando marcada, a imagem é exibida com renderização pixelada, sem suavização. A marcação não altera o tamanho nem o formato enviado.

**Ajuste automático antes do envio (feito no navegador):**

| Uso | Lado maior | Formato enviado | Peso estimado |
|---|---|---|---|
| Ícone de pasta da lore | até 128 px | WebP | 5 a 20 KB |
| Ícone de item | até 128 px | WebP | 5 a 20 KB |
| Ícone de ficha (PC e NPC) | até 128 px | WebP ou PNG em pixel art | 5 a 20 KB |
| Retrato de ficha (PC e NPC) | escolhido pelo usuário, de 128 a 1600 px | WebP | 5 a 500 KB, conforme o tamanho |
| Capa de documento da lore | até 1600 px | WebP | 200 a 500 KB |
| Imagem embutida em texto (lore e conhecimentos) | até 1600 px | WebP | 200 a 500 KB |

**Ícones em 32 × 32:** os ícones de pasta, de item e de ficha são exibidos em 32 × 32 nas listas, nos menus e nas relações. O arquivo de 128 px é 4 vezes maior, e essa proporção inteira mantém a pixel art nítida, sem pixels de tamanhos diferentes. A área de toque é de pelo menos 48 × 48, e o arquivo de 128 px cobre telas de alta densidade.

**Seletor de tamanho do retrato:**
- Ao enviar um retrato, o app mostra um seletor de tamanho com faixa de **128 a 1600 px**. Valores comuns (128, 256, 512, 1024, 1080 e 1600) ficam como atalhos.
- O tamanho padrão é **1080 px**.
- A pré-visualização mostra o tamanho escolhido e o peso estimado do arquivo.
- Quem envia pode escolher um tamanho diferente para cada retrato. A escolha não muda os outros usos de imagem (pasta, item, documento e textos).

- A imagem original não é guardada. Só a versão ajustada vai para o Storage.
- O ajuste preserva a proporção da imagem, sem cortar.
- Os pesos são estimativas. Imagens com muito detalhe pesam mais, e ilustrações com cores chapadas pesam menos.

**Biblioteca de pixel art:**
- A pixel art fica no mesmo Storage das demais imagens. As marcadas como **compartilhadas** aparecem para todos na aba Biblioteca do seletor.
- Mestre e jogadores enviam pixel art para a biblioteca compartilhada. Todos os usuários autenticados podem escolhê-la para fichas, itens e ícones de pastas.
- Imagens que não são pixel art, enviadas por um jogador, também vão para a biblioteca. Elas só ficam visíveis onde forem usadas, pela regra de visibilidade do conteúdo que as usa.
- Estilo: 2D pixel art, inclusive em 8 e 16 bits.
- **Licenças:** sprites criados pelo grupo não precisam de licença. Pacotes de terceiros precisam de licença que permita o uso no projeto, verificada e registrada antes do envio.
- **Reaproveitamento:** cada imagem é identificada pelo hash do conteúdo. Se o mesmo arquivo for enviado de novo, o app reaproveita a imagem já guardada. Pastas, itens e fichas diferentes podem usar o mesmo ícone.
- A pixel art da biblioteca é exibida com renderização pixelada (`image-rendering: pixelated`), para manter a nitidez em qualquer tamanho. Imagens enviadas e marcadas como pixel art recebem o mesmo tratamento. Fotos e ilustrações ficam com renderização normal.
- **Permanência:** todas as imagens ficam na biblioteca, mesmo quando deixam de ser usadas. Assim o backup e a lore continuam completos. Apagar uma imagem é ação manual do mestre, com aviso se ela estiver em uso.
- Capas de documentos e imagens em textos usam imagens enviadas por quem tem permissão.

**Limites:**
- A aba Biblioteca mostra ao mestre e aos jogadores o espaço usado e o livre do banco de imagens (1 GB) e do banco de dados (500 MB), com aviso a partir de 80% e de 95%. Apagar uma imagem em uso pede confirmação, e os lugares que a usavam ficam sem imagem. A biblioteca de pixel art ocupa pouco espaço: cada imagem pesa poucos KB. Ao jogador, o aviso pede para falar com o mestre.
- O plano gratuito oferece 1 GB de armazenamento. Com imagens de 200 a 500 KB, cabem entre cerca de 2.000 e 5.000 imagens de tamanho grande, o que sobra para uma mesa.

### 12.8 Texto com imagens: como é guardado

Um texto de lore ou de conhecimento é guardado em duas partes separadas:

- **Texto:** vai para a coluna de conteúdo na tabela do documento ou do conhecimento, em markdown.
- **Imagens:** cada uma vai para o Storage e recebe um registro na tabela `midias`.

No texto, a imagem aparece como uma referência interna, e não como URL:

```markdown
Os portões de Vastmoor se abriram ao amanhecer.

![Portões de Vastmoor](midia:7c1e4a92)

Os guardas não se moveram.
```

**Ao exibir:** o app lê o texto, encontra `midia:7c1e4a92` e pede ao Supabase um link temporário de acesso. Esse link só é gerado se a imagem estiver visível para o usuário.

**Por que não guardar a URL direta:** links do Storage expiram, e um link fixo ficaria acessível para quem o tivesse. A referência interna mantém o controle de acesso e permite trocar o arquivo sem editar o texto.

**Ao salvar:** o app registra na tabela `midia_referencias` cada imagem usada no texto. Quando uma imagem sai do texto, a referência é removida. A imagem continua na biblioteca.

**Ao exportar pelo backup:** o `midia:ID` é trocado por um caminho relativo, como `imagens/7c1e4a92.webp`. O arquivo `.md` fica com as imagens ao lado, e abre normalmente em qualquer editor de markdown.

**Ao importar (fora do MVP):** o processo inverso recria as referências `midia:ID`.

### 12.9 Seletor de imagens

Ao inserir uma imagem em um texto, o usuário não precisa lembrar nomes nem códigos. Abre-se um seletor com três abas:

- **Biblioteca:** pixel art compartilhada, como ícones de pasta, de item e retratos genéricos. Visível a todos.
- **Minhas imagens:** imagens enviadas pelo próprio usuário.
- **Enviar nova:** o mesmo componente de upload da seção 12.7, com pré-visualização e aviso de formatos.

Recursos de busca:
- Busca por nome e por etiquetas, como "cidade", "batalha" ou "floresta".
- Filtros por tipo (pixel art, ilustração ou retrato) e por ordem (recentes ou mais usadas).
- As listas mostram miniaturas leves. A imagem em alta só carrega quando o usuário escolhe.
- Se a imagem escolhida já existir (mesmo conteúdo), o app reaproveita a imagem guardada, sem duplicar.

Inserção:
- Ao confirmar, o app insere a imagem no texto com uma legenda que o usuário pode editar tocando sobre ela. O código `midia:ID` fica oculto.
- O comando `/imagem` seguido de palavras, como `/imagem cidade`, lista as imagens que combinam, com miniatura. Ele segue o mesmo padrão do comando `/` da seção 7.8.

Etiquetas:
- Quem envia uma imagem dá um nome e pelo menos uma etiqueta, como "cidade", "batalha" ou "floresta". O app sugere etiquetas já usadas no grupo.
- As etiquetas são obrigatórias e servem para achar a imagem depois.

Visibilidade do seletor:
- O seletor só lista imagens que o usuário pode ver: a biblioteca, as próprias imagens e as que aparecem em conteúdo visível para ele.
- Uma imagem de conteúdo que o usuário não vê não aparece no seletor, mesmo que ele saiba o nome dela.
- O mestre vê todas as imagens.

## 13. Requisitos não funcionais

- **Tecnologia:** React, TypeScript e Vite, conforme a seção 12.
- **Build e publicação:** a Vercel faz o build automaticamente a cada envio ao GitHub. Cada branch gera uma versão de teste (preview) antes de ir para produção.
- **Hospedagem:** Vercel (plano Hobby, gratuito, uso pessoal).
- **Banco, autenticação, armazenamento e tempo real:** Supabase (plano gratuito). O projeto pausa após 1 semana sem atividade. O mestre fica responsável por reativar o projeto manualmente, antes das sessões.
- **Segurança:** permissões aplicadas no banco (RLS), com testes automatizados para cada papel. Bucket de imagens privado, validação de formato no navegador e no servidor, e markdown sem HTML embutido.
- **Imagens:** ajustadas no navegador antes do envio. Carregadas sob demanda, com miniaturas nas listas e versão em alta na abertura do documento.
- **Offline:** o service worker faz cache do shell do app. As fichas, a lore, as notas, os conhecimentos e as imagens já carregadas ficam disponíveis sem internet. O histórico do chat fica no aparelho.
- **Atualização do app (F21.5):** a versão nova baixa em segundo plano e entra sozinha ao abrir o app ou depois de 3 segundos fora da tela. O app procura ao abrir, ao voltar para a tela e de hora em hora. Com campo mudado e não salvo, ou com uma janela aberta, ele não troca: mostra o aviso "Versão nova disponível", com o botão Atualizar. A aba Sistema mostra a data e o código da versão, gravados ao montar o app.
- **PWA:** instalável na tela inicial, com abertura rápida pelo cache.
- **Mobile first:** layout pensado para celular, com compatibilidade para PC. Os controles de toque têm tamanho adequado para uso com o dedo. Textos com imagens quebram bem em telas estreitas.
- **Desempenho:** a lore e as fichas são carregadas sob demanda, para que o app abra rápido mesmo com muitos documentos.
- **Busca e paginação:** as listas de NPCs, fichas, itens, lore, guias e biblioteca de imagens têm barra de pesquisa e paginação, com 20 itens por página. As contas cadastradas e as relações da ficha seguem a mesma regra; nas relações, a pesquisa só aparece com mais de 8. Nas listas de personagens, a pesquisa e a página continuam ao abrir uma ficha e voltar. Todo campo em que se escolhe um personagem tem pesquisa pelo nome (F17.8).
- **Compatibilidade de navegadores:** as duas últimas versões de Chrome, Edge e Firefox, no computador e no Android, e o Safari do macOS. O iPhone recebe notificações com o app na Tela de Início, mas não entra nos testes do MVP.
- **Idioma:** interface em português do Brasil.
- **Testes:** unitários para a lógica de permissão, de itens, de imagens, do nível de ameaça, do poder total e do cálculo de passivos e recursos, e fluxos completos no navegador para login, criação de ficha, upload de imagem (incluindo casos de formato inválido), texto com imagem na lore, liberação de lore, versões da ficha e chat.
- **Limites gratuitos:** 500 MB de banco e 1 GB de armazenamento de imagens. Ambos são suficientes para uma campanha, com as imagens ajustadas.

## 14. Fora do MVP (backlog)

Itens anotados para versões futuras:

- **Visitante:** login de visitante para outras pessoas lerem a lore do mundo. No MVP, a lore só é vista pelos jogadores autorizados.
- Visitante com acesso a fichas liberadas.
- Demais efeitos mecânicos das maestrias: redução de dado, bônus de esquiva e outros. As ações extras já entram no MVP (seção 5.9).
- Armazém de maestrias: funciona como o armazém de itens. As maestrias ficam separadas por atributo, e a mesma maestria pode aparecer em mais de um personagem.
- Comando `/` com caminho completo (por exemplo, `/Brenn/rota`), para filtrar a busca pelo contexto da árvore.
- Bilhete do mestre: texto visível ao jogador, liberável por parte, como as anotações de NPC. No MVP, a informação ao jogador segue pela liberação de conhecimento da lore.
- Remover acesso de quem já tem conta: hoje, tirar um e-mail da lista impede o acesso aos dados (as políticas consultam a lista), mas a conta Google continua existindo e pode entrar. Opção futura: checar a lista a cada login.
- Múltiplas campanhas e múltiplos mestres.
- Cálculos do sistema de RPG além dos da seção 5.11 (por exemplo, dano e validações).
- Modelos prontos de seções por sistema de RPG.
- Galeria de imagens da lore, com várias imagens por nó.
- Imagens embutidas no texto do guia da aventura e nas anotações do jogador.
- Visualização em grafo das conexões entre lore, PCs, NPCs e itens, além dos links em texto e da lista "Referenciado por".
- Importar imagens do Google Drive (com o seletor do Google, sem links públicos).
- Importação de backup, para migrar de banco ou infraestrutura.
- Histórico de chat no servidor além das 12 horas de passagem (9.2).
- Conversas privadas no chat.
- Silenciar chat por período e menções (@nome).
- Notificações de outros eventos: lore liberada, item recebido, ficha alterada.
- Histórico de transferências de itens e de alterações de afinidade, gravado no servidor. No MVP existem só avisos em tempo real, sem registro.
- Busca global em lore, fichas, itens e guias.
- Histórico automático de edições de documentos e fichas (o "Salvar versão" manual já existe no MVP).
- Leitura offline completa (hoje, só o último estado carregado).
- Confirmação do recebedor em transferências de item.
- Guia da aventura com links automáticos e modo de sessão em tela cheia.
- Liberar trechos do guia da aventura para os jogadores.
- Testes no iOS.
- Retrato quadrado 1:1 (1080 × 1080) com recorte.
- Filtro da linha do tempo por conexão (personagem, lugar ou tema). Para achar falas de um personagem dentro dos textos, vale a busca global, que também está neste backlog.
- Pastas com data aparecendo na linha do tempo como era, por exemplo "Era dos Reinos, do ano -340 ao 1031".
- **Botões de custo personalizáveis (Estamina e PM).** Cada personagem cria botões nomeados com custo de Estamina, de PM ou dos dois (exemplo: o botão 1 gasta 25 de Estamina; o botão 2 gasta 30 de Estamina e 20 de PM). Um toque desconta de Estamina atual e PM atual, com desfazer. Presets pelo Códice 5.3: 100, 140, 90, 50 e 0. O desconto é uma função SQL atômica, para dois aparelhos não se sobreporem. O PM não fica negativo. A Estamina pode ficar negativa. Em aberto: custo de PM em valor fixo ou em porcentagem do PM Total (Códice, capítulo 6)? Depende da tabela ficha_sistema (F2R.3).
- **Aviso de Estamina.** Faixa na ficha: Estamina em 0 mostra o Modo de Desgaste (−35% em rolagens físicas). Estamina negativa mostra −60% (Códice 5.3).
- **Totais por forma automáticos.** Aura Para-Demônio, Modo Airam e Corpo Grey como modificadores ligáveis (soma, multiplicador e percentual) que recalculam os passivos. O módulo de cálculo já aceita pontos sobrescritos para isso.
- ~~**Dano calculado (Códice, capítulo 3).**~~ Descartado pelo dono em 20/12/2026: o dano e as rolagens são feitos fora do app e não mudam a ficha.
- **Custo de PM com refinamento (Códice, capítulo 6),** derivado da categoria. O teto e o excedente já são calculados (5.12).
- **Pontos de maestria assistidos.** Botão de +5 ou +15 uma vez por cena (Códice 1.2) e alerta de que o dado do atributo pode subir (3 maestrias de nível 5).
- **Bônus de Sorte.** Marcar o uso na sessão (uma vez por sessão, Códice 1.5).
- **Recuperação de PM** por turno e por descanso (Códice, capítulo 6).
- **Bloco de cálculos prontos da ficha.** Custo real de PM por categoria, dano de energia, recuperação de PM e de HP por turno, reduções combinadas (Grey, Tenacidade e Aura) e contagem de ações por Estamina. A ficha da Trafal (V2) já traz esses valores digitados.
- ~~**Itens com bônus automático.**~~ Feito na F15 para equipamentos (seção 6.10): o equipamento ativo aplica os seus efeitos e eles somem ao desativar. Item comum não tem efeito.

## 15. Regras de visibilidade resumidas

Para evitar confusão, cada tipo de informação tem regra própria:

| Informação | Quem vê |
|---|---|
| Ficha de PC | Dono e mestre; outros jogadores só se o dono liberar a eles, por parte (5.10), ou se a ficha estiver arquivada |
| Ficha de NPC | Mestre; jogadores, só o nome, se o mestre liberar a ficha |
| Ficha de um familiar (5.14) | Mestre; o jogador do personagem a quem ele está ligado lê tudo, menos as Notas do mestre e as Versões; os outros, como em qualquer NPC ou PC |
| Vínculo de um familiar | Mestre; o jogador do personagem a quem ele está ligado; o dono do PC ligado, se puder ver o outro personagem |
| Seção de NPC | Mestre; jogadores, só se a seção estiver marcada como visível |
| Campo do cabeçalho de NPC | Mestre; jogadores, só os campos marcados como visíveis |
| Anotações de NPC | Mestre; jogadores, só se o mestre liberar |
| Imagem de ficha de NPC | Mestre; jogadores, só se a imagem estiver marcada como visível |
| Nível de ameaça de NPC | Mestre; jogadores, só o nível, se o mestre liberar |
| Poder total | Mestre; cada jogador, o da própria ficha |
| Atributos de NPC | Mestre; jogadores, se o mestre liberar os atributos |
| Nível de ameaça de PC | Todos os jogadores, só o nível |
| Item de NPC | Mestre; jogadores, só se o item estiver marcado como visível |
| Imagem de item de NPC | Mesma regra do item de NPC |
| Item de PC | Dono e mestre |
| Imagem de ficha ou item de PC | Dono e mestre |
| Maestrias de PC | Dono e mestre |
| Maestrias de NPC | Mestre; jogadores, só as marcadas como visíveis, se o NPC estiver liberado |
| Perícias de PC | Dono e mestre |
| Perícias de NPC | Mestre; jogadores, só as marcadas como visíveis, se o NPC estiver liberado |
| Recursos, passivos, energia, caminhos e bônus de PC | Dono e mestre; outros jogadores só se o dono liberar a parte atributos (5.10) |
| Recursos, passivos, energia, caminhos e bônus de NPC | Mestre; jogadores, se o mestre liberar os atributos |
| Equipamento | Mesma regra do item (de PC ou de NPC) |
| Cola de mesa (botão "Cálculos") | Mestre |
| Marcar morte de PC e decidir sobre os itens dele | Mestre |
| Sistema de jogo (PDF e links) | Mestre gerencia; todos veem |
| Lore (pastas e documentos) | Mestre; jogadores, só o que for liberado para a sua ficha |
| Facção e ligação com ela | Mestre; jogadores, só a ligação não secreta com algo que já podem ver |
| Ícone de pasta e capa de documento | Mesma regra do nó ao qual pertencem |
| Imagem embutida em texto da lore | Mesma regra do documento onde aparece |
| Link para nó da lore | Quem tem acesso ao destino vê o nome; os demais veem "conteúdo não liberado" |
| Lista "referenciado por" | Só os nós que o usuário pode ver |
| Link para PC | Nome visível a quem lê o texto; ficha aberta pelo dono, pelo mestre e por quem recebeu liberação (5.10) |
| Conhecimento criado pelo jogador | Dono da ficha e mestre |
| Imagem embutida em conhecimento criado | Dono da ficha e mestre |
| Conhecimento liberado pelo mestre | Dono da ficha e mestre (texto atual da lore) |
| Relações de PC | Dono da ficha e mestre (jogador vê só as próprias, e não as de NPC não liberado) |
| Relações de NPC | Só mestre |
| Versões da ficha | Dono da ficha e mestre (versões de NPC: só mestre) |
| Guia da aventura | Só mestre |
| Notas do mestre | Só mestre |
| Aviso de afinidade | Só mestre |
| Aviso de transferência de item | Mestre e os dois jogadores envolvidos |
| Pixel art compartilhada | Usuários autenticados |
| Linha do tempo | Mesma regra dos nós da lore, só os documentos com data |

## 16. Decisões

### 16.1 Decisões confirmadas

1. **Afinidade:** mestre em qualquer relação, jogador nas próprias, sem histórico, com aviso ao mestre (5.4).
2. **Sistema de jogo:** aba com PDF e links de referência, geridos pelo mestre (5.5). O nível de ameaça tem seção própria (5.8).
3. **Notas do mestre:** só o mestre vê, sem liberação.
4. **Cadastro de jogadores:** o mestre cadastra o e-mail antes do primeiro login.
5. **Transferência de item:** sem confirmação, com aviso privado ao mestre e aos envolvidos (6.4).
6. **Item retirado pelo mestre:** volta ao armazém.
7. **Push do chat:** sem o conteúdo da mensagem.
8. **Liberação de pasta "tudo":** inclui conteúdo criado depois. Para conteúdo sensível, usar "Selecionar".
9. **Guia da aventura:** só o mestre vê.
10. **NPC liberado:** o jogador vê só o nome. Cabeçalho, imagens, seções, itens e anotações ficam ocultos até o mestre liberar.
11. **Itens de NPC:** ocultos por padrão.
12. **Seções de jogador:** livres, com confirmação ao apagar, mostrando quantas entradas serão apagadas (5.2).
13. **Stack:** React, TypeScript e Vite, com Supabase e Vercel. O mestre reativa o Supabase manualmente.
14. **Campos:** o cabeçalho fica em linhas, para que a visibilidade seja aplicada campo a campo. Os campos de entradas ficam em JSON, com validação no código.
15. **Push:** Web Push. No iPhone, só com o app na Tela de Início.
16. **Imagens:** todas ficam na biblioteca, inclusive as que saem de uso. Apagar é manual (12.7).
17. **Backup:** ZIP com JSON, `.md` e imagens. Inclui as versões salvas das fichas.
18. **Licenças:** pacotes de terceiros precisam de licença que permita o uso. Sprites criados pelo grupo não precisam.
19. **Limite de 15 MB por arquivo:** fotos, pixel art e o PDF do sistema.
20. **HEIC:** removido, sem iPhone na mesa.
21. **Uma capa por documento e um ícone por pasta.** Galeria no backlog.
22. **Retrato de 128 a 1600 px, padrão 1080 px.**
23. **Imagens embutidas no conhecimento:** limite de 1600 px.
24. **Formato do texto:** markdown com `midia:ID`, sem HTML.
25. **Demais usos de imagem:** tamanho fixo (12.7).
26. **Pixelado:** só nas imagens marcadas e na biblioteca.
27. **Aviso de resolução baixa:** sem bloquear o envio.
28. **Recorte quadrado:** backlog.
29. **Ícone de ficha:** 128 px em pixel art, exibido em 32 × 32.
30. **Pacote inicial de pixel art:** enviado pelo mestre.
31. **Link para conteúdo não liberado:** mostra "conteúdo não liberado".
32. **"Referenciado por":** só nós que o usuário pode ver.
33. **Linha do tempo no MVP:** com ano do mundo e posição dentro do ano.
34. **Calendário do mundo:** só ano inteiro.
35. **Pixel art de jogador:** vai para a biblioteca compartilhada e fica disponível a todos.
36. **Eventos sem ano:** lista "sem data", entram na linha quando o mestre preenche o ano.
37. **Conexões na linha do tempo:** links e "referenciado por" dentro do evento. Filtro por conexão e busca de falas no backlog.
38. **Pasta com data:** não aparece na linha. Era no backlog.
39. **Apagar pasta com documentos:** pede destino ou confirmação. Para excluir tudo, o mestre digita o nome da pasta.
40. **Comando `/` para links:** com busca por nome e caminho.
41. **Links para PC:** o nome aparece, a ficha abre para o dono, o mestre e quem recebeu liberação (5.10).
42. **Links nas anotações do jogador:** só itens da própria ficha.
43. **Editor de textos:** visual, com acesso ao código markdown.
44. **Etiquetas de imagem:** obrigatórias no envio, pelo menos uma por imagem.
45. **Versões da ficha:** 5 por ficha, só com texto. O mestre restaura qualquer uma; o jogador, as da própria ficha.
46. **Nível de ameaça:** calculado a partir dos oito atributos base, comparando duas fichas, em sete níveis (5.8). O mestre decide, NPC a NPC, se o jogador vê o nível.
47. **Ícones:** exibidos em 32 × 32, com arquivo de 128 px.
48. **Avisos de transferência e de afinidade:** privados (mestre e envolvidos), fora do chat da mesa.
49. **Conhecimento liberado:** referência viva ao nó da lore.
50. **Imagens fora de uso:** continuam na biblioteca, para o backup e a lore ficarem completos.
51. **Biblioteca única:** todas as imagens ficam no mesmo armazenamento e entram no backup. Quem vê cada uma segue a visibilidade do conteúdo que a usa.
52. **Poder total:** cada ficha tem o seu. Só o mestre e o dono da ficha veem o número.
53. **Comparação entre fichas:** o nível de ameaça de uma ficha é sempre em relação a outra ficha (PC ou NPC), tanto PC↔PC quanto PC↔NPC.
54. **Restaurar versão:** antes de restaurar, o app salva o estado atual como versão.
55. **Cor contínua:** degradê com decimais. A paleta tem dez pontos de referência, quatro tons de cada lado do verde, e o resto é interpolado (5.8).
56. **PC ativo:** um por jogador. Quando o mestre marca a morte, o personagem é arquivado e o jogador cria outro.
57. **Cor de PC:** visível a todos os jogadores, sem número.
58. **Biblioteca única:** todas as imagens ficam no mesmo armazenamento e entram no backup. Apagar é manual, pelo mestre.
59. **Efeito do nível de ameaça:** aceito pelo grupo. Como cada jogador vê o próprio número, o nível permite estimar o poder das outras fichas.
60. **Escala da cor:** 3 vezes de diferença é o extremo, em escala logarítmica. Um terço de poder é o outro extremo.
61. **PC arquivado:** continua visível aos jogadores, como os demais PCs, porque pode estar citado na lore ou nos conhecimentos.
62. **Atributos:** números inteiros. As casas decimais aparecem só no cálculo da cor.
63. **Extremo fraco:** azul claro, confirmado.
64. **Relação com NPC não liberado:** o jogador não vê a relação (5.4).
65. **Relações de NPC:** só o mestre vê, incluindo as relações com PCs.
66. **Conhecimento liberado como referência viva:** se o mestre editar o nó, o jogador vê a versão nova. Se o nó for apagado, o link mostra "conteúdo removido" (7.5 e 7.8).
67. **Atributos base:** oito fixos (FOR, CON, DES, AGI, INT, VON, PER, CAR), todos em toda ficha, com valor inteiro que pode ser zero ou negativo, e dado escolhido entre D4 e D100. Poder total = soma dos valores (5.8). Substitui a versão anterior, que tinha nove e dado livre (ver decisões 101 e 102).
68. **Atributos de NPC:** só o mestre vê, a não ser que ele libere os atributos.
69. **Bônus e multiplicador:** calculados pelo dado, na seção 5.11 (substitui a versão anterior, que os deixava para o backlog).
70. **Versões com atributos:** guardam os atributos, porque são dados da ficha, e não imagens.
71. **Interpolação de cor:** o degradê é calculado em LAB (ou LCH), para as cores intermediárias ficarem limpas. A diferença entre 1,3 e 1,6 continua visível, com a tabela de exemplos na seção 5.8.
72. **Casos sem nível de ameaça:** sem PC ativo, ou com referência de poder igual ou abaixo de zero, o nível não aparece. Ficha com poder igual ou abaixo de zero, comparada a uma referência positiva, é Inofensivo (5.8).
73. **Paleta com tons iguais:** vermelho e azul têm quatro tons cada. Em +0,239 (razão 1,3), o vermelho bem claro vira verde escuro (5.8).
74. **Morte de personagem:** só o mestre marca. Ele arquiva a ficha, e o jogador cria outro. O jogador não arquiva a própria ficha.
75. **Mestre administrador:** tem acesso total, como administrador do sistema (seção 3).
76. **Pixel art de jogador:** qualquer usuário autenticado envia pixel art para a biblioteca compartilhada. As imagens de jogador que não são pixel art vão para a biblioteca e ficam visíveis só onde forem usadas (12.7).
77. **Sistema de jogo:** aba fixa, com PDF e links de referência, geridos pelo mestre (5.5).
78. **Dado:** escolha entre D4, D6, D8, D10, D12, D20 e D100, podendo ficar vazio (5.8). Substitui o dado em texto livre.
79. **Liberação por allowlist:** cada nó da lore guarda a lista de IDs das fichas de PC liberadas (7.4).
80. **Cor calculada no banco:** a razão entre duas fichas é calculada no banco, sob demanda, para cada par. Nada é guardado. O navegador recebe só o valor da cor, e a paleta fica no front (5.8).
81. **Banco de dados:** Postgres pelo Supabase. MongoDB não entra no projeto.
82. **PC novo:** começa zerado. Os atributos começam em zero, e a ficha não herda liberações, relações, conhecimentos nem anotações do PC anterior.
83. **PDF do sistema de jogo:** fica no Storage, em pasta própria, separada da biblioteca de pixel art.
84. **Itens de PC morto:** ficam na ficha arquivada. O mestre recebe um aviso pendente para retirá-los ou deixá-los com o personagem (6.9).
85. **Itens de PC arquivado:** os jogadores não os transferem nem reivindicam. Só o mestre os retira.
86. **Apagar PC:** o mestre pode apagar, mas o certo é arquivar. O jogador não apaga fichas de PC. **Complemento (F17.1):** só dá para apagar a partir dos arquivados, e os itens da ficha voltam ao armazém.
87. **Maestrias:** listas estruturadas (5.9). Substituída a decisão do texto em markdown. O atributo Principal é marcado à mão (5.8).
88. **Efeito mecânico das maestrias no MVP:** só as ações extras por turno. Não altera dado, bônus efetivo nem poder total. Os demais efeitos ficam no backlog (5.9).
89. **Ficha arquivada:** só leitura para o jogador. Itens e relações ficam como estão.
90. **Efeito da maestria:** texto em markdown dentro de cada maestria, com links e sem imagens no MVP (5.9).
91. **Documentação:** README no repositório, escrito depois que a spec fechar (seção 11).
92. **Armazém de maestrias:** fica no backlog (seção 14).
93. **Apagar PC com itens:** bloqueado. O mestre retira ou transfere os itens antes de apagar. Confirmado.
94. **Perícias:** lista estruturada, sem efeito mecânico no MVP (5.9).
95. **Abas:** o jogador não vê o armazém de itens. Sistema de jogo e ajuda são uma aba só, para jogador e mestre (5.5).
96. **Regras do produto:** só o mestre marca a morte e altera a situação (ativo) de um PC. Allowlist de lore segue a decisão 79. Confirmado.
97. **Liberação de ficha de PC:** o dono escolhe os jogadores e as partes, por ficha, como nos NPCs. Não é para todos (5.10).
98. **Ficha arquivada:** visível a todos os jogadores, inteira e somente para leitura, sem as notas do mestre (5.10). Confirmado.
100. **Bilhete do mestre:** fica fora do MVP (seção 14). A informação ao jogador segue pela liberação de conhecimento da lore. Confirmado.
99. **Busca e paginação:** NPCs, fichas, itens, lore, guias e biblioteca têm barra de pesquisa e paginação (seção 13).
101. **Atributos:** oito. O ENE sai, de acordo com o Códice. Os valores de ENE existentes são apagados na migração.
102. **Dado:** escolha entre D4 e D100. Alimenta bônus efetivo, multiplicador e ações por turno.
103. **Cálculos no navegador:** recursos máximos, passivos, bônus efetivo e multiplicador são calculados no navegador, a partir de atributos que o usuário já pode ler. Nada calculado é guardado.
104. **Bônus manuais:** todo campo calculado aceita bônus por linha, com valor e nota de origem.
105. **Bônus de reset:** +1.000 de HP e +500 de Estamina por reset, somados automaticamente. O botão "Registrar reset" leva o ganho por nível para as bases (5.11). Os +100 pontos de atributo de cada reset são distribuídos à mão.
106. **Nível, resets e classe:** campos próprios. Os resets aparecem como estrelas.
107. **Custos de Estamina (revista na v1.40):** 100, 140, 90 e 0, mais 50 para defesa ou esquiva, pelo Códice de 26/12/2026. Os valores 50, 70 e 45 não valem mais.
108. **Estamina (revista na v1.40):** base da classe (600 ou 300) + 8 × os pontos de CON + 500 por reset, sem nível. A base continua sendo um campo por ficha. Na Trafal, o máximo é 5.340.
117. **HP dos ciclos anteriores (revista na v1.40):** o personagem mantém o HP dos ciclos anteriores, guardado na HP base, e o app não o soma sozinho. Na Trafal, a HP base é 32.000 e o máximo continua 60.700.
118. **Familiares (F17.3):** familiar é um NPC ou PC com um vínculo, sem tipo novo. Um familiar pode ter familiares; só o círculo é proibido. Só o mestre liga, passa, desfaz e muda a afinidade. O jogador lê a ficha inteira do familiar do próprio PC e ajusta só Vida, Estamina e PM (5.14).
109. **Maestrias e perícias:** estruturadas. No máximo 5 maestrias por atributo. Em NPC, visibilidade por linha.
110. **Itens e equipamentos:** mesma tabela e mesmas regras, com campo de categoria. Equipamento tem dado da arma e bônus.
111. **Visibilidade dos blocos novos:** recursos, passivos, energia, caminhos e bônus seguem a parte atributos e poder total. Maestrias e perícias seguem a parte maestrias e perícias. Não há parte de liberação nova.
112. **Teto de PM e excedente (revista na v1.40):** calculados pela tabela do Códice (5.12).
113. **Passivos:** bloco da aba Ficha. As abas da seção 5.3 não mudam.
114. **Ações extras:** campo da maestria. É o único efeito mecânico de maestria no MVP.
115. **Cola de mesa (revista na F17.7):** gaveta aberta pelo botão "Cálculos", só para o mestre, com as regras, a conta da ficha e as tabelas do Códice (5.13).
116. **Mãos Relâmpago:** na ficha nova é perícia comum, e não maestria. Aceito.
119. **Contas pelo Códice (mestre, 26/12/2026):** na dúvida entre uma resposta resumida e o texto do Códice, vale o Códice.
120. **Centenas fechadas:** nenhum passivo conta de forma proporcional, menos a carga.
121. **Reduções:** 0,5% por centena, com teto de 60% (física, na classe Física) e de 40% (mágica, na classe Mágica).
122. **PM:** piso de 300 na classe Física; base de 600, editável, na Mágica.
123. **CON de equipamento:** fora do HP e da Estamina, salvo efeito marcado (6.10). O equipamento que já existia começa sem a marca.
124. **Fichas que já existiam:** conversão única das bases, com backup antes. O HP não muda, salvo onde o ciclo anterior contava duas vezes; a Estamina passa a ser a do Códice para todos.
125. **Fora das contas do app:** o bônus de sacrifício de maestria.
126. **Facções (mestre, 29/12/2026):** aparecem sozinhas conforme o conteúdo é liberado, e o mestre pode deixar uma ligação secreta. O campo Solar ou Lunar da ficha passa a se chamar "Ascensão".
127. **Mensagem do chat com o app fechado (dono, 29/12/2026):** o servidor guarda cada mensagem por 12 horas, só para entregá-la a quem estava fora. O histórico de 2 dias continua no aparelho (9.2).
128. **Atualização do app (dono, 30/12/2026):** automática, com aviso só quando houver texto não salvo (13).

### 16.2 Pontos a confirmar


Pontos a conferir antes do plano técnico:

- **Tela inicial do jogador:** botão para criar a ficha, e entrada direta na ficha se já houver PC ativo (5.5). Desenho visual, decidido fora da spec.
- **Schema:** o schema v1.26 traz todas as pendências anteriores (pixel art de jogador, PDF do sistema, pendência de itens, textos de anotações, maestrias e perícias, destaque de atributo, Realtime, Storage, ciclo na lore e `apagar_pasta`). Os 62 testes de permissão passaram em Postgres 16 com stubs do Supabase. Falta rodar no Supabase real.
- **Documentação (seção 11):** o README ainda não foi escrito. Será escrito depois que a spec estiver fechada.
- **Diagrama:** atualizado para o schema v1.26.
- **Plano técnico e tarefas:** existem. A reforma da ficha da v1.39 segue `plano/plano-reforma-ficha.md` e a fase F2R de `plano/tarefas.md`.
