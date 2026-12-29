# Publicação final do UniPolaris

**Publicado em 29/12/2026.** Os passos 1 a 10 estão feitos: o dono testou o app no ar e confirmou. Faltam os passos 11 (celulares) e 12 (alguns dias depois).

- **O que aconteceu:** o merge na `main` (PR 193, 14:57) publicou o app. A integração do Supabase terminou com sucesso, mas não aplicou as migrações nem as funções; as duas coisas foram feitas pela CLI, pelo plano B do passo 8. A conversão terminou às 15:01.
- **Conferido:** quinze migrações, cinco funções, as mesmas quantidades de registros e as onze fichas com a Vida, a Estamina e a energia aprovadas pelo mestre.
- **Lembrete da sessão:** o agendador rodou de 15 em 15 minutos, sem erro. O envio em aparelho ainda não foi testado.
- **Chaves antigas:** falta desativar `anon` e `service_role`, no painel. O app no ar usa a publicável nova, e as funções preferem as novas.
- **Para o próximo merge na `main`:** se "Deploy to production" continuar desligada, as migrações e as funções vão pela CLI.
- **Backup do dia:** pasta `backup-unipolaris`, fora do projeto. A cópia das fichas no banco (`copia_f17_9`) foi apagada no mesmo dia, com o ok do dono, depois de conferida contra ele.

O resto deste documento é o roteiro, escrito em 28/12/2026 e refeito em 29/12/2026, antes da publicação.

- **Ordem decidida por você (29/12/2026):** o merge na `main` publica o app, as migrações e as funções, e é o último gatilho. Substitui a de 27/12/2026, que deixava o banco por último.
- **Nomes de chave aparecem; valores, nunca.** Backup e relatório têm dado real: guarde fora desta pasta, porque o repositório é público.
- **Quem faz:** "Você" é passo de painel, senha, merge ou aparelho. "Claude, com seu ok" roda pela CLI, `npx supabase@3.8.0`, que já entra no projeto real sem pedir a senha do banco.
- **Um comando de banco por vez:** cada um cria uma senha temporária, e dois ao mesmo tempo derrubam um ao outro.

## O que você precisa saber antes

**1. O merge publica três coisas, em separado.** A Vercel publica o app. A integração do Supabase com o GitHub aplica as migrações e, só se elas passarem, publica as funções declaradas em `supabase/config.jsonc`. As cinco estão declaradas desde 29/12/2026.

**2. Entre o app novo e o fim da conversão, as fichas não valem.** Enquanto a migração não termina, o app novo pede ao banco o que ainda não existe. Se ela falhar, fica assim:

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

Depois da migração e antes da conversão (passo 9), a Vida de quem tem reset aparece menor. Por isso os passos 6 a 10 são feitos **numa sentada só, com a mesa avisada para não usar o app**.

**3. As chaves antigas do Supabase (`anon` e `service_role`) saem de uso no começo de 2027**, sem dia marcado na documentação. O código novo já lê as novas, e o app que está no ar já usa a publicável nova.

## Antes do dia

### Passo 1. Ver a integração do GitHub no painel
- **Quem:** você.
- **Onde:** Supabase > Project Settings > Integrations > GitHub Integration.
- **Faça:** confira se **Deploy to production** está **ligada** e se a branch de produção é a `main`.
- **Indício de que está:** no merge de 20/12/2026, as duas funções foram publicadas no mesmo segundo em que a verificação "Supabase Preview" terminou.
- **Se estiver desligada:** ligue, ou use o plano B do passo 8 logo depois do merge.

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
- **Não gere** um par `VAPID_` novo: os aparelhos inscritos com o atual parariam de receber.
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

- **Conferido em 29/12/2026:** os três segredos `VAPID_` estão no Supabase e são iguais aos do `.env.local`. O app no ar já traz o endereço do projeto, a chave publicável nova e a chave pública de push. O `url_do_projeto` foi guardado no Vault. Nada falta neste passo.

### Passo 3. Backup
O plano gratuito não tem backup automático do Supabase. Este é o único caminho de volta dos dados.

1. **Pelo app que está no ar hoje (você, como mestre):** Sistema > Backup. O ZIP traz fichas, lore e **as imagens**, que o backup do banco não inclui. Tem de ser antes do merge.
2. **Pelo banco (Claude, com seu ok):** três arquivos numa pasta fora do projeto, com o Docker aberto. Feito em 29/12/2026; repita no passo 6.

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

- **Conferir:** `estrutura.sql` e `dados.sql` têm mais de 100 KB; `dados.sql` contém `personagens` e `ficha_sistema`; o ZIP abre e tem a pasta de imagens.

### Passo 4. O antes e o depois das fichas
- **Aprovado:** o mestre respondeu e aprovou os valores de depois; o dono confirmou em 29/12/2026. A trava de 28/12/2026, de não levar nada à `main` antes disso, está cumprida.
- **Até o dia:** a conversão usa a **Vida atual gravada** de Salazar, Glacies, Varg e Lykaon, e a **Estamina atual** dos mesmos, menos o Varg. Se um deles gastar algo antes disso, encha de novo primeiro. E não cadastre à mão os efeitos da Armadura negra: a conversão para, para não somar duas vezes.
- **Se alguma ficha mudar até o dia,** gere o comparativo de novo antes do passo 6.

### Passo 5. Conferir o que já está no banco real
- **Quem:** Claude, com seu ok. Só leitura.

```powershell
npx supabase@3.8.0 migration list --remote
```

```powershell
npx supabase@3.8.0 db push --remote --dry-run
```

- **Conferido em 29/12/2026:** o banco real tem tudo até `20261230000000`, e a simulação lista exatamente estas quinze:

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

- **Se alguma das quinze já aparecer como aplicada antes do dia:** pare e veja o que a aplicou.

## No dia, sem interromper

Avise a mesa e confirme que o projeto do Supabase não está pausado.

### Passo 6. Repetir o backup e copiar o que a conversão muda
- **Quem:** você faz o backup do app; Claude, com seu ok, o do banco e a cópia.
- **Tem de ser antes do merge.** A cópia fica no próprio banco, fora do alcance do app.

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

### Passo 7. O merge na `main`
- **Quem:** Claude abre o PR; o merge é seu.

```powershell
gh pr create --base main --head develop --title "Publicação final" --body "Roteiro em plano/publicacao-final.md"
```

- O merge dispara o deploy da Vercel e a integração do Supabase.
- **Voltar atrás:** veja o passo 8.

### Passo 8. Conferir o que o merge publicou
- **Quem:** Claude, com seu ok.
1. **App:** a Vercel mostra o deploy da `main` como Ready, e a tela de login abre com o ícone novo.
2. **Banco:** `migration list --remote` mostra as quinze aplicadas.
3. **Funções:** `functions list` mostra as cinco, com data de hoje, e só `validar-upload-imagem` e `notify-lembrete` sem a conferência de JWT.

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

- **Plano B, se a integração não agir:** aplicar à mão, nesta ordem.

```powershell
npx supabase@3.8.0 db push --remote
```

```powershell
npx supabase@3.8.0 functions deploy validar-upload-imagem notify-lembrete --no-verify-jwt
```

```powershell
npx supabase@3.8.0 functions deploy notify-chat notify-sessao notify-familiar
```

- **Se uma migração falhar no meio:** pare, não repita às cegas. As funções novas não são publicadas, e o app novo fica com o banco antigo. Guarde a mensagem, volte o app em Vercel > Deployments > deploy anterior > Instant Rollback e veja no `migration list` até onde foi.
- **Voltar atrás:** não há desfazer automático do banco, e **não tente** apagar o schema `public` e restaurar o backup por cima. No ensaio, isso perdeu as regras de Storage e de Realtime e a trava que recusa e-mail não autorizado. As migrações só acrescentam, menos a dos níveis de ameaça, que troca a função `cor_ameaca`: no app antigo, o brasão de ameaça some. O caminho é corrigir para a frente ou voltar o app: as leituras de personagens do app antigo cabem no banco novo, conferido no código, e o que quebra é o backup dele. Para voltar as funções: `git switch --detach d0aca68`, publicar de novo `validar-upload-imagem` (com `--no-verify-jwt`) e `notify-chat`, e voltar com `git switch main`. Depois de um Instant Rollback, confira se os próximos deploys voltam a ir para produção sozinhos.

### Passo 9. Converter as fichas pelo Códice, logo em seguida
- **Quem:** Claude, com seu ok, ou você, colando o arquivo inteiro no SQL Editor. O merge **não** faz isto.

```powershell
npx supabase@3.8.0 db query --remote -f supabase/conversoes/f17_9_bases_codice.sql
```

- **Por que sem intervalo:** com o app novo e sem a conversão, a Vida de quem tem reset aparece menor (a da Trafal cairia de 60.700 para 30.900). **Ninguém usa "Registrar reset" antes disto.**
- **Conferir:** onze fichas na tabela final, e a Vida, a Estamina e o PM batem com o documento aprovado pelo mestre. Rodar de novo devolve zero linhas.
- **Voltar atrás:** o bloco abaixo, ensaiado com as fichas reais, devolve as bases, a energia, os bônus, os efeitos da armadura e as versões guardadas. Só serve logo depois da conversão, porque apaga mudanças de base feitas desde então. **Se voltar o app antigo, rode também isto:** ele soma os ciclos anteriores por conta própria, e a Vida sairia dobrada.

```sql
begin;
update ficha_sistema s
  set hp_base = c.hp_base, estamina_base = c.estamina_base, pm_base = default, bases_codice = false,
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

### Passo 10. Conferir e liberar a mesa
- **Quem:** você. Feche todas as abas do app e abra de novo.
1. Entrar com o Google como mestre e como jogador. Um e-mail não cadastrado é recusado.
2. Abrir a ficha da Trafal, do Thorne e do Icarus e comparar com o documento aprovado pelo mestre.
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

### Passo 11. Android e iPhone, com o app fechado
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

### Passo 12. Alguns dias depois
- **Quem:** você.
1. Desativar as chaves antigas em Supabase > Settings > API Keys, quando os aparelhos já estiverem no app novo. Testar login, imagem e avisos. **Voltar atrás:** reativar no mesmo lugar.
2. Apagar a cópia do passo 6, com os números confirmados pelo mestre: `drop schema copia_f17_9 cascade;`. Não tem volta.
3. Marcar no `plano/tarefas.md` o que foi conferido.

O projeto gratuito do Supabase pausa depois de cerca de 7 dias sem uso; pausado, o lembrete não sai.

## O que foi ensaiado e o que não foi

**Ensaiado com os dados reais (29/12/2026),** num contêiner descartável e sem rede, a partir do backup do banco real:
- a cópia do passo 6, as quinze migrações em ordem e a conversão, sem erro;
- Vida e Estamina máximas iguais às aprovadas pelo mestre nas onze fichas;
- a conversão outra vez, que não muda nada;
- o desfazer do passo 9, sem diferença nenhuma. O ensaio pegou um erro nele, já corrigido: com a cópia feita antes da migração, a coluna `pm_base` não existe nela.

**Ensaiado antes (28/12/2026),** com fichas inventadas: as migrações num banco limpo, com os testes delas em seguida.

**Não ensaiado:** a integração do GitHub aplicando tantas migrações de uma vez, a publicação das funções com as chaves novas e a notificação em aparelho.
