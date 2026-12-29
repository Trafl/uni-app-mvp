# Publicação final do UniPolaris

Roteiro único para levar o `develop` à produção. Escrito em 28/12/2026 e ensaiado num banco descartável. **Nada aqui foi executado em produção.** Só comece quando o projeto local estiver validado por você.

- **Ordem decidida por você (27/12/2026):** app e funções primeiro, banco real por último.
- **Nomes de chave aparecem; valores, nunca.** Backup e relatório têm dado real: guarde fora desta pasta, porque o repositório é público.
- **Quem faz:** "Você" é passo de painel, senha ou aparelho. "Claude, com seu ok" é comando que posso rodar quando você mandar, um a um.
- **Comandos:** todos no PowerShell, na pasta do projeto. A CLI é a `npx supabase@3.8.0`, já vinculada ao projeto real (conferido nos arquivos locais).

## O que você precisa saber antes

**1. Entre o app novo e a migração, a ficha fica sem números.** O app novo pede ao banco colunas e funções que só a migração cria. Conferido no ensaio, contra o banco no estado da `main`, e no navegador, para a ficha do jogador, a lista de NPCs, o Guia e o Chat:

| Parte | No intervalo (app novo, banco antigo) |
|---|---|
| Fichas de PC, NPC e familiar | Abrem, mas Recursos, Atributos, Passivos e Energia mostram só um erro (`[object Object]`) |
| Lista de NPCs do mestre, Familiares e Relações | Dão erro |
| Nível de ameaça | A insígnia some das listas e das fichas, e o Poder total some do alto da ficha |
| Guia da aventura | Dá erro |
| Cartão "Próxima sessão" e chaves de notificação em Sistema | Dão erro |
| Marcar como morto, desarquivar, apagar PC, "Apagar" item | Dão erro |
| Backup do app | Sai sem os personagens |
| Biblioteca (mestre e jogador) | Dá erro ao ler o banco de dados e as imagens |
| Facções (mestre e jogador), e o bloco Facções na Lore e na ficha | Dão erro |
| Aviso do chat no celular | Não sai |
| Chat, com o app aberto | Funciona |

Por isso os passos 6 a 10 são feitos **numa sentada só, com a mesa avisada para não usar o app**.

**2. O merge na `main` pode aplicar as migrações sozinho.** O repositório tem a integração do Supabase com o GitHub. No último merge na `main` (20/12/2026), a verificação "Supabase Preview" rodou com sucesso; nas outras branches ela é pulada. Se a opção **Deploy to production** estiver ligada, o merge aplica as migrações e publica as funções na hora, e a sua ordem deixa de valer. Só dá para ver isso no painel: é o passo 1.

**3. As chaves antigas do Supabase (`anon` e `service_role`) saem de uso no começo de 2027**, sem dia marcado na documentação. O código novo já lê as novas.

**4. Sobre a ordem.** Ela é viável, com a janela acima. Dois trechos antigos do `plano/tarefas.md` dizem outra coisa, de antes da sua decisão: F17.4 ("a migração antes do app") e F17.9 ("migração, conversão e app, nessa ordem"). Este roteiro segue a decisão mais nova. Para comparar: com o banco primeiro, o app antigo seguiria abrindo as fichas, e o que quebra com certeza é o backup dele. A escolha é sua.

## Antes do dia

### Passo 1. Ver a integração do GitHub no painel
- **Quem:** você.
- **Onde:** Supabase > Project Settings > Integrations > GitHub Integration.
- **Faça:** anote se **Deploy to production** está ligada. Para manter a sua ordem, desligue.
- **Conferir:** a opção aparece desligada depois de recarregar a página.
- **Voltar atrás:** ligar de novo.

### Passo 2. Chaves, segredos e endereço do projeto
Nada disto muda o app que está no ar.

| O quê | Onde | Conferir |
|---|---|---|
| Chaves novas do Supabase (publicável e secreta) | Supabase > Settings > API Keys | As duas aparecem na lista; as antigas continuam ativas |
| `VITE_SUPABASE_URL` | Vercel > Settings > Environment Variables, Production | É o endereço do projeto real |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Vercel, Production | Começa com `sb_publishable_` |
| `VITE_VAPID_PUBLICA` | Vercel, Production | Igual a `VAPID_PUBLIC_KEY` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Supabase > Edge Functions > Secrets | Os três nomes aparecem no comando abaixo |
| `url_do_projeto` | Vault do banco (SQL abaixo) | A consulta devolve uma linha |

- **Quem:** você (são segredos e painel).
- **Atenção:** o plano se contradiz sobre os segredos `VAPID_`. A F12.2 diz que já estão no projeto real; a F9.4 diz que faltam. Confira antes de cadastrar. Se já existirem, **não gere um par novo**: os aparelhos inscritos com o antigo parariam de receber.
- **Nunca** use `--env-file .env.local`: ele tem outros segredos.

Lista só os nomes e um resumo de cada segredo, sem o valor:

```powershell
npx supabase@3.8.0 secrets list
```

No SQL Editor, uma vez. Troque o endereço pelo seu:

```sql
select vault.create_secret('https://SEU-PROJETO.supabase.co', 'url_do_projeto')
where not exists (select 1 from vault.secrets where name = 'url_do_projeto');

select name from vault.secrets where name = 'url_do_projeto';
```

- **Voltar atrás:** o valor anterior na Vercel vale no deploy seguinte. No Vault, `delete from vault.secrets where name = 'url_do_projeto';`.

### Passo 3. Backup de tudo
O plano gratuito não tem backup automático do Supabase. Este é o único caminho de volta dos dados. Repita no dia, logo antes do passo 6.

- **Quem:** você (pede a senha do banco). O Docker precisa estar aberto.
1. **Pelo app que está no ar hoje**, como mestre: Sistema > Backup. O ZIP traz fichas, lore e **as imagens**, que o backup do banco não inclui. Tem de ser antes do deploy: o app novo, com o banco antigo, faz o backup sem os personagens.
2. **Pelo banco**, três arquivos numa pasta fora do projeto:

```powershell
New-Item -ItemType Directory -Force "$HOME\backup-unipolaris"
```

```powershell
npx supabase@3.8.0 db dump --remote --role-only -f "$HOME\backup-unipolaris\papeis.sql"
```

```powershell
npx supabase@3.8.0 db dump --remote -f "$HOME\backup-unipolaris\estrutura.sql"
```

```powershell
npx supabase@3.8.0 db dump --remote --data-only --use-copy -f "$HOME\backup-unipolaris\dados.sql"
```

- **Conferir:** os três arquivos têm tamanho maior que zero; `dados.sql` contém `personagens` e `ficha_sistema`; o ZIP abre e tem a pasta de imagens.
- **Voltar atrás:** não se aplica, só lê.

### Passo 4. O antes e o depois das fichas, para o mestre
- **Quem:** Claude gera, só lendo o banco real. O mestre confere e responde.
- **Trava (dono, 28/12/2026):** nada vai para a `main` antes de o mestre aprovar. **Cumprida em 29/12/2026.**
- **Situação:** o mestre respondeu em 29/12/2026 (`fichas-revisao-respondida.pdf`, fora do repositório), e esse documento é a fonte da verdade. A conversão traz as respostas na lista `ajustes`: Icarus, Daberu, Black, a energia de Trafal, Black e Lykaon, o PM do Salazar, e a Vida e a Estamina mantidas dos vilões, com um "Bônus de vilão" do que falta. A defesa da Armadura negra vira efeito nas duas reduções.
- **Aprovado:** o mestre aprovou os valores de depois; o dono confirmou em 29/12/2026. As caixas do documento tinham vindo vazias.
- **Até o dia:** a conversão usa a **Vida atual gravada** de Salazar, Glacies, Varg e Lykaon, e a **Estamina atual** dos mesmos, menos o Varg. Se um deles gastar algo antes disso, encha de novo primeiro. E não cadastre à mão os efeitos da Armadura negra: a conversão para, para não somar duas vezes.
- **Se alguma ficha mudar até o dia,** gere o comparativo de novo antes do passo 6.
- **Voltar atrás:** não se aplica, só lê.

### Passo 5. Conferir o que já está no banco real
- **Quem:** Claude, com seu ok, ou você. Só leitura.

```powershell
npx supabase@3.8.0 migration list --remote
```

- **Esperado:** no lado remoto, tudo até `20261230000000`, e as quinze do passo 9 vazias.
- **Se `20261229000000` ou `20261230000000` estiverem vazias:** o plano diz que foram aplicadas, mas o registro não sabe. Não é problema: o passo 9 aplica as duas de novo, antes das quinze, e o resultado é o mesmo.
- **Se alguma das quinze já aparecer:** pare. A integração do GitHub pode ter agido (passo 1).

Confira também pelos objetos, no SQL Editor. As duas respostas devem ser verdadeiras:

```sql
select has_table_privilege('authenticated', 'public.itens', 'select') as migracao_20261229,
       pg_get_functiondef('public.importar_ficha(jsonb)'::regprocedure) like '%v_tipo = ''NPC'' and%' as migracao_20261230;
```

## No dia, sem interromper

Avise a mesa, confirme que o projeto do Supabase não está pausado e refaça o passo 3.

### Passo 6. Publicar o app
- **Quem:** você manda; Claude pode abrir o PR.

```powershell
gh pr create --base main --head develop --title "Publicação final" --body "Roteiro em plano/publicacao-final.md"
```

- O ensaio do merge não deu conflito, e o resultado é idêntico ao `develop`.
- O merge na `main` dispara o deploy da Vercel. O anterior levou menos de um minuto.
- **Conferir:** Vercel > Deployments mostra o deploy da `main` como Ready; a tela de login abre no endereço de produção com o ícone novo na aba. **Daqui até o passo 9, as fichas ficam sem números.**
- **Voltar atrás:** Vercel > Deployments > deploy anterior > Instant Rollback. Depois disso, confira se os próximos deploys voltam a ir para produção sozinhos.

### Passo 7. Publicar as funções
- **Quem:** Claude, com seu ok.

| Função | Situação | Confere o login (JWT)? |
|---|---|---|
| `validar-upload-imagem` | Mudou: lê as chaves novas | **Não** (já era assim) |
| `notify-chat` | Refeita: nome de quem fala e preferências | Sim |
| `notify-sessao` | Nova | Sim |
| `notify-lembrete` | Nova: quem chama é o banco, com chave própria | **Não** |
| `notify-familiar` | Nova | Sim |

```powershell
git switch main; git pull
```

```powershell
npx supabase@3.8.0 functions deploy validar-upload-imagem notify-lembrete --no-verify-jwt
```

```powershell
npx supabase@3.8.0 functions deploy notify-chat notify-sessao notify-familiar
```

- **Conferir:** `npx supabase@3.8.0 functions list` mostra as cinco. No painel, só `validar-upload-imagem` e `notify-lembrete` com a conferência de JWT desligada. Enviar uma imagem já funciona. Os avisos ainda não: dependem do passo 9.
- **Voltar atrás:** `git switch --detach d0aca68`, publicar de novo `validar-upload-imagem` (com `--no-verify-jwt`) e `notify-chat`, e voltar com `git switch main`. As três novas podem ficar: sem o app novo, ninguém as chama.

### Passo 8. Guardar uma cópia do que a conversão muda
- **Quem:** você, no SQL Editor. Fica no próprio banco, fora do alcance do app.

```sql
create schema copia_f17_9;
create table copia_f17_9.ficha_sistema  as select * from public.ficha_sistema;
create table copia_f17_9.bonus_ficha    as select * from public.bonus_ficha;
create table copia_f17_9.fichas_versoes as select * from public.fichas_versoes;

select (select count(*) from public.ficha_sistema) as fichas,
       (select count(*) from copia_f17_9.ficha_sistema) as copiadas;
```

- **Conferir:** os dois números são iguais.
- **Voltar atrás:** `drop schema copia_f17_9 cascade;`.

### Passo 9. Migrar o banco real
- **Quem:** você, ou Claude com seu ok expresso. Pede a senha do banco.

Primeiro, só mostrar o que seria aplicado:

```powershell
npx supabase@3.8.0 db push --remote --dry-run
```

**Só siga se a lista for exatamente esta, nesta ordem** (mais as duas do passo 5, se estavam vazias):

1. `20261231000000_apagar_itens`
2. `20270101000000_arquivados`
3. `20270102000000_raca_ficha`
4. `20270103000000_familiares`
5. `20270104000000_contas_codice`
6. `20270105000000_divisao_status`
7. `20270106000000_notificacoes_sessao`
8. `20270107000000_lembrete_sessao`
9. `20270108000000_cores_energia`
10. `20270109000000_aviso_familiar`
11. `20270110000000_biblioteca`
12. `20270111000000_imagens_texto_lore`
13. `20270112000000_espaco_para_jogador`
14. `20270113000000_niveis_ameaca`
15. `20270114000000_faccoes`

```powershell
npx supabase@3.8.0 db push --remote
```

- **Conferir**, no SQL Editor. O esperado é `12`, `lembrete-sessao` e `chave_do_lembrete`:

```sql
select count(to_regprocedure(f)) as funcoes from unnest(array[
  'public.devolver_item(text)', 'public.apagar_pc(uuid)', 'public.vinculos_visiveis()',
  'public.divisao_recebida(uuid)', 'public.registrar_aviso_sessao(uuid,boolean,text,date,time)',
  'public.reservar_lembretes(text)', 'public.aviso_de_familiar(uuid)',
  'public.destinatarios_push(text,text,uuid)', 'public.espaco_usado_banco()',
  'public.usos_das_imagens()', 'public.nivel_ameaca(uuid,uuid)',
  'public.no_liberado_para_ficha_ativa(uuid)']) f;
select jobname from cron.job;
select name from vault.secrets where name = 'chave_do_lembrete';
```

- **Se falhar no meio:** pare, não repita às cegas. Guarde a mensagem e rode o `migration list` do passo 5 para ver até onde foi.
- **Voltar atrás:** não há desfazer automático, e **não tente** apagar o schema `public` e restaurar o backup por cima. No ensaio, isso perdeu as regras de Storage e de Realtime e a trava que recusa e-mail não autorizado. As migrações só acrescentam, menos a dos níveis de ameaça, que troca a função `cor_ameaca`: no app antigo, o brasão de ameaça some. O caminho é corrigir para a frente ou voltar o app (passos 6 e 7): as leituras de personagens do app antigo cabem no banco novo, conferido no código, e o que quebra é o backup dele.

### Passo 10. Converter as fichas pelo Códice, logo em seguida
- **Quem:** você, no SQL Editor.
- **Faça:** cole o arquivo `supabase/conversoes/f17_9_bases_codice.sql` inteiro, já com as respostas do mestre, e rode.
- **Por que sem intervalo:** com o app novo e sem a conversão, a Vida de quem tem reset aparece menor (a da Trafal cairia de 60.700 para 30.900). **Ninguém usa "Registrar reset" antes disto.**
- **Conferir:** a tabela final bate com o relatório do passo 4, também nas colunas `bonus_de_vida` e `bonus_de_estamina`. Rodar de novo devolve zero linhas.
- **Voltar atrás:** o bloco abaixo, ensaiado, devolve as bases, a energia, os bônus, os efeitos da armadura e as versões guardadas. Só serve logo depois da conversão, porque apaga mudanças de base feitas desde então. **Se voltar o app antigo, rode também isto:** ele soma os ciclos anteriores por conta própria, e a Vida sairia dobrada.

```sql
begin;
update ficha_sistema s
  set hp_base = c.hp_base, estamina_base = c.estamina_base, pm_base = c.pm_base, bases_codice = false,
      nivel_energetico = c.nivel_energetico, categoria_energia = c.categoria_energia
  from copia_f17_9.ficha_sistema c where c.personagem_id = s.personagem_id;
delete from bonus_ficha b where nota = 'Bônus de vilão'
  and not exists (select 1 from copia_f17_9.bonus_ficha c where c.id = b.id);
delete from efeitos_item e using itens i join personagens p on p.id = i.personagem_id
  where i.id = e.item_id and p.nome ilike 'Black%' and i.nome ilike 'Armadura negra%'
    and e.alvo in ('reducao_fisica', 'reducao_magica') and e.tipo = 'fixo' and e.valor = 15;
insert into bonus_ficha (id, personagem_id, campo, valor, nota, ordem, criado_em)
  select c.id, c.personagem_id, c.campo, c.valor, c.nota, c.ordem, c.criado_em
  from copia_f17_9.bonus_ficha c join personagens p on p.id = c.personagem_id
  where c.campo = 'pm' and c.valor = 600 and c.nota ilike 'Diferença da ficha original%'
  on conflict (id) do nothing;
update fichas_versoes v set conteudo = c.conteudo
  from copia_f17_9.fichas_versoes c where c.id = v.id;
commit;
```

### Passo 11. Conferir e liberar a mesa
- **Quem:** você. Feche todas as abas do app e abra de novo.
1. Entrar com o Google como mestre e como jogador. Um e-mail não cadastrado é recusado.
2. Abrir a ficha da Trafal, do Thorne e do Icarus e comparar com o relatório.
3. Enviar uma imagem.
4. Abrir Guia, Familiares, Relações, Armazém, Biblioteca (os dois medidores mostram números) e Sistema.
5. Mandar mensagem no chat entre duas contas.
6. Fazer um backup pelo app novo.
7. Listar quem ficou sem a raça copiada do cabeçalho e preencher à mão:

```sql
select p.nome, c.chave, c.valor
from campos_cabecalho c
join personagens p on p.id = c.personagem_id
join ficha_sistema s on s.personagem_id = p.id
where s.raca is null and btrim(coalesce(c.valor, '')) <> ''
  and lower(regexp_replace(translate(normalize(c.chave, NFC), 'ÇçÁáÃãÂâÀà', 'ccaaaaaaaa'), '[^A-Za-z]', '', 'g'))
      in ('raca', 'racas');
```

8. Preencher o nível energético e a categoria das fichas que não têm: sem eles, o teto de PM é 100.

Depois disto, avise a mesa que pode usar.

## Depois: aparelhos reais

A entrega de notificação em celular **nunca foi testada**: localmente foi usado um serviço de push falso.

### Passo 12. Android e iPhone, com o app fechado
- **Quem:** você, com uma conta de jogador no celular e a de mestre em outro aparelho.
- **Preparar:** desinstalar e instalar de novo, para ver o ícone. No iPhone, iOS 16.4 ou mais novo e app na Tela de Início. Ligar Sistema > Notificações > "Receber notificações neste aparelho" e **fechar o app**.

| Teste | Como | Esperado | Android | iPhone |
|---|---|---|---|---|
| Ícone (F16.3) | Tela inicial, aba e notificação | Sol e Lua, sem corte | ☐ | ☐ |
| Chat (F18.3) | Outra conta escreve | "Nova mensagem de" e o nome, sem o texto | ☐ | ☐ |
| Sessão (F18.1) | Mestre avisa um guia com data e hora | Título, data e hora; o toque abre o cartão | ☐ | ☐ |
| Mudança de data (F18.1) | Mudar a hora e "Avisar a mudança" | Chega o aviso novo | ☐ | ☐ |
| Lembrete (F18.2) | Sessão daqui a 1h20, lembrete de 1 hora | Chega uma vez, em até 35 minutos | ☐ | ☐ |
| Familiar (F17.10) | Mestre liga um familiar ao PC | "Novo familiar"; o toque abre Familiares | ☐ | ☐ |
| Assunto desligado | Desligar "Chat" e repetir | Não chega | ☐ | ☐ |

Se o lembrete não chegar, no SQL Editor:

```sql
select start_time, status, return_message from cron.job_run_details order by start_time desc limit 10;
select created, status_code, content, error_msg from net._http_response order by created desc limit 10;
```

- **Voltar atrás, só o lembrete:** `select cron.unschedule('lembrete-sessao');`. O resto continua.

Aproveite para a F12.4: abrir o app no Firefox do Android e no Safari do macOS, se tiver acesso.

### Passo 13. Alguns dias depois
- **Quem:** você.
1. Desativar as chaves antigas em Supabase > Settings > API Keys, quando os aparelhos já estiverem no app novo. Testar login, imagem e avisos. **Voltar atrás:** reativar no mesmo lugar.
2. Apagar a cópia do passo 8, com os números confirmados pelo mestre: `drop schema copia_f17_9 cascade;`. Não tem volta.
3. Marcar no `plano/tarefas.md` o que foi conferido.

O projeto gratuito do Supabase pausa depois de cerca de 7 dias sem uso; pausado, o lembrete não sai.

## O que foi ensaiado e o que não foi

**Ensaiado (28/12/2026),** num contêiner descartável com a mesma imagem do Postgres local e fichas inventadas:
- as 38 migrações antigas e as duas de 29 e 30/12, e então as dez novas em ordem, sem erro;
- a conversão, duas vezes (a segunda não muda nada), e o desfazer do passo 10, sem diferença nenhuma;
- as 52 migrações num banco limpo, já com as duas últimas (Biblioteca e imagens da lore), e os testes delas em seguida. A última foi aplicada com um documento antigo já gravado, e registrou a imagem do texto dele. As duas não foram ensaiadas sobre as fichas inventadas: nenhuma mexe em ficha.
- depois desse ensaio entrou `20270112000000_espaco_para_jogador` (29/12/2026), que só troca a permissão de duas funções de leitura. Ela foi aplicada e testada no banco local, fora do ensaio.
- `20270114000000_faccoes` (29/12/2026) também entrou depois: cria duas tabelas e refaz `midia_visivel` e `usos_das_imagens`. Aplicada e testada só no banco local.

**Não ensaiado:** os comandos da CLI contra o projeto real, o deploy, a conversão com as fichas de verdade, a publicação das funções com as chaves novas e a notificação em aparelho.
