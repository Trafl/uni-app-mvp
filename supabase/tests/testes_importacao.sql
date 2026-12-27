-- Suíte da importação de ficha por JSON (importar_ficha).
-- Rodar como postgres no Supabase local. Reexecutável: fixtures com o prefixo
-- "imp." e limpeza no início e no fim. Casos: NPC completo; PC do mestre
-- exige jogador cadastrado e sem PC ativo; jogador importa só o próprio PC
-- (nunca NPC, PC alheio ou notas do mestre); formato e valores
-- inválidos desfazem tudo (nada fica gravado).
create or replace function as_(p_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('email', p_email)::text, false);
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, false);
  execute 'set role authenticated';
end $$;

create or replace function como_postgres() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', false);
end $$;

create or replace function check_(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS: %', p_msg;
  else raise exception 'FAIL: %', p_msg; end if;
end $$;

create or replace function t_erro(p_sql text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  raise notice '  (erro: %)', sqlerrm;
  return true;
end $$;

create or replace function limpar_imp() returns void language plpgsql as $$
begin
  delete from itens where personagem_id in (select id from personagens where nome like 'IMP %');
  delete from personagens where nome like 'IMP %';
  delete from usuarios_autorizados where email like 'imp.%';
end $$;

-- ---------- cenário ----------
select como_postgres();
select limpar_imp();
insert into usuarios_autorizados (email, papel) values
  ('imp.mestre@exemplo.com', 'mestre'),
  ('imp.livre@exemplo.com', 'jogador'),
  ('imp.ocupado@exemplo.com', 'jogador'),
  ('imp.novo@exemplo.com', 'jogador'),
  ('imp.morto@exemplo.com', 'jogador');
insert into personagens (tipo, nome, dono_email, ativo)
  values ('PC', 'IMP PC Atual', 'imp.ocupado@exemplo.com', true),
         ('PC', 'IMP PC Morto', 'imp.morto@exemplo.com', false);

-- ---------- NPC completo ----------
select as_('imp.mestre@exemplo.com');
select importar_ficha($j${
  "formato": "unipolaris-ficha", "versao": 1, "tipo": "NPC", "nome": "IMP Vigia do Farol",
  "sistema": {"classe_tipo": "magico", "faccao": "lunar", "raca": "Humano", "nivel": 12, "resets": 1, "hp_base": 300,
              "estamina_base": 100, "bonus_sorte": 4, "nivel_energetico": 2, "categoria_energia": "C",
              "teto_pm": 900, "polaridade": "Lunar"},
  "atributos": {"FOR": {"valor": 120, "dado": "D6"}, "INT": {"valor": 340, "dado": "D10", "principal": true},
                "VON": {"valor": 280, "dado": "D8", "principal": true, "sacrificio_percentual": 5}},
  "bonus": [{"campo": "pm", "valor": 50, "nota": "Lente do Farol"}],
  "maestrias": [{"nome": "Olhar Prismático", "tipo": "aprendizado", "raridade": "rara", "nivel": 2,
                 "atributo": "INT", "pontos": 150, "acoes_extras": 1, "efeito_md": "Vê através da névoa."}],
  "pericias": [{"nome": "Navegação", "nivel": 3, "atributo": "PER", "custo": "1 ação"}],
  "caminhos": [{"caminho": "vibracao", "nivel_dominio": 2, "anotacoes": "Sintoniza a luz."}],
  "cabecalho": [{"chave": "Raça", "valor": "Humano", "visivel_ao_jogador": true}, {"chave": "Idade", "valor": "54"}],
  "secoes": [{"nome": "Selos", "entradas": [
               {"titulo": "Selo da Maré", "campos": [{"chave": "Grau", "valor": "II"}], "descricao_md": "Acalma as ondas."},
               {"titulo": "Selo do Eco"}]}],
  "anotacoes": {"texto_md": "Desconfia de forasteiros."},
  "notas_mestre": "Sabe onde está o mapa.",
  "itens": [{"nome": "Lanterna Antiga", "categoria": "item"},
            {"nome": "Arpão", "categoria": "equipamento", "dado_arma": "D8", "bonus": "+10%", "visivel_ao_jogador": true,
             "atributo_dano": "DES",
             "efeitos": [{"alvo": "CON", "tipo": "fixo", "valor": 300}, {"alvo": "hp", "tipo": "percentual", "valor": 10}]}]
}$j$::jsonb);
select como_postgres();

select check_((select tipo::text = 'NPC' and dono_email is null and not liberado_ao_jogador
               from personagens where nome = 'IMP Vigia do Farol'), 'NPC criado, sem dono e não liberado');
select check_((select classe_tipo = 'magico' and faccao = 'lunar' and raca = 'Humano' and nivel = 12 and resets = 1 and hp_base = 300
                      and bonus_sorte = 4 and categoria_energia = 'C' and teto_pm = 900 and excedente_pm is null
               from ficha_sistema join personagens p on p.id = personagem_id where p.nome = 'IMP Vigia do Farol'),
  'sistema importado; chaves ausentes ficam no padrão');
select check_((select count(*) = 8 from atributos_personagem a join personagens p on p.id = a.personagem_id
               where p.nome = 'IMP Vigia do Farol'), 'os oito atributos existem');
select check_((select valor = 340 and dado = 'D10' and principal from atributos_personagem a
               join personagens p on p.id = a.personagem_id where p.nome = 'IMP Vigia do Farol' and codigo = 'INT'),
  'atributo INT importado');
select check_((select valor = 0 and dado = '' from atributos_personagem a
               join personagens p on p.id = a.personagem_id where p.nome = 'IMP Vigia do Farol' and codigo = 'CAR'),
  'atributo ausente fica zerado');
select check_((select count(*) = 1 from bonus_ficha b join personagens p on p.id = b.personagem_id
               where p.nome = 'IMP Vigia do Farol' and campo = 'pm' and valor = 50), 'bônus importado');
select check_((select acoes_extras = 1 and raridade = 'rara' and not visivel_ao_jogador from maestrias_personagem m
               join personagens p on p.id = m.personagem_id where p.nome = 'IMP Vigia do Farol'),
  'maestria importada, oculta ao jogador por padrão');
select check_((select count(*) = 1 from pericias_personagem x join personagens p on p.id = x.personagem_id
               where p.nome = 'IMP Vigia do Farol' and x.atributo = 'PER'), 'perícia importada');
select check_((select count(*) = 1 from caminhos_personagem c join personagens p on p.id = c.personagem_id
               where p.nome = 'IMP Vigia do Farol' and caminho = 'vibracao'), 'caminho importado');
select check_((select count(*) = 2 from campos_cabecalho c join personagens p on p.id = c.personagem_id
               where p.nome = 'IMP Vigia do Farol'), 'cabeçalho importado');
select check_((select count(*) = 2 from entradas e join secoes s on s.id = e.secao_id
               join personagens p on p.id = s.personagem_id where p.nome = 'IMP Vigia do Farol'),
  'seção com duas entradas');
select check_((select campos = '[{"chave": "Grau", "valor": "II"}]'::jsonb from entradas e join secoes s on s.id = e.secao_id
               join personagens p on p.id = s.personagem_id where e.titulo = 'Selo da Maré' and p.nome = 'IMP Vigia do Farol'),
  'campos da entrada importados');
select check_((select texto_md = 'Desconfia de forasteiros.' from textos_personagem t join personagens p on p.id = t.personagem_id
               where p.nome = 'IMP Vigia do Farol' and t.tipo = 'anotacoes'), 'anotações importadas');
select check_((select texto_md = 'Sabe onde está o mapa.' from notas_mestre n join personagens p on p.id = n.personagem_id
               where p.nome = 'IMP Vigia do Farol'), 'notas do mestre importadas');
select check_((select count(*) = 2 and bool_and(i.id ~ '^[A-Za-z0-9]{10}$') from itens i join personagens p on p.id = i.personagem_id
               where p.nome = 'IMP Vigia do Farol'), 'dois itens com ID de 10 caracteres');
select check_((select dado_arma = 'D8' and bonus = '+10%' and visivel_ao_jogador from itens i
               join personagens p on p.id = i.personagem_id where i.nome = 'Arpão' and p.nome = 'IMP Vigia do Farol'),
  'equipamento com dado e bônus');
select check_((select i.atributo_dano = 'DES' from itens i
               join personagens p on p.id = i.personagem_id where i.nome = 'Arpão' and p.nome = 'IMP Vigia do Farol'),
  'equipamento com atributo do dano (F15.4)');
select check_((select string_agg(e.alvo || ':' || e.tipo || ':' || e.valor::text, ',' order by e.ordem) = 'CON:fixo:300.00,hp:percentual:10.00'
               from efeitos_item e join itens i on i.id = e.item_id join personagens p on p.id = i.personagem_id
               where i.nome = 'Arpão' and p.nome = 'IMP Vigia do Farol'),
  'efeitos do equipamento gravados na ordem (F15.4)');

-- ---------- PC ----------
select as_('imp.mestre@exemplo.com');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Sem Dono"}')$q$),
  'PC sem e-mail do dono é recusado');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Estranho","dono_email":"imp.ninguem@exemplo.com"}')$q$),
  'PC para e-mail não cadastrado é recusado');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Segundo","dono_email":"imp.ocupado@exemplo.com"}')$q$),
  'PC para jogador com PC ativo é recusado (não substitui)');
select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Novo PC","dono_email":"IMP.Livre@exemplo.com","sistema":{"nivel":3}}');
select como_postgres();
select check_((select ativo and dono_email = 'imp.livre@exemplo.com' from personagens where nome = 'IMP Novo PC'),
  'PC criado ativo para o jogador (e-mail em minúsculas)');
select check_((select nome from personagens where tipo = 'PC' and ativo and dono_email = 'imp.ocupado@exemplo.com') = 'IMP PC Atual',
  'PC atual do outro jogador continua igual');

-- ---------- jogador importa o próprio PC ----------
select as_('imp.novo@exemplo.com');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"IMP Intruso"}')$q$),
  'jogador não importa NPC');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Alheio","dono_email":"imp.livre@exemplo.com"}')$q$),
  'jogador não importa PC de outro e-mail');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Com Notas","notas_mestre":"segredo"}')$q$),
  'jogador não importa notas do mestre');
select importar_ficha($j${"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Meu PC",
  "sistema":{"nivel":2,"classe_tipo":"magico"},"atributos":{"INT":{"valor":30,"dado":"D8"}},
  "maestrias":[{"nome":"Foco","atributo":"INT"}],
  "itens":[{"nome":"IMP Cajado","categoria":"equipamento","dado_arma":"D6","efeitos":[{"alvo":"INT","tipo":"fixo","valor":5}]}]}$j$);
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Segundo Meu"}')$q$),
  'jogador com PC ativo não importa outro');
select como_postgres();
select check_((select ativo and dono_email = 'imp.novo@exemplo.com' from personagens where nome = 'IMP Meu PC'),
  'PC do jogador criado ativo no e-mail dele');
select check_((select a.valor = 30 and a.dado = 'D8' from atributos_personagem a
               join personagens p on p.id = a.personagem_id where p.nome = 'IMP Meu PC' and a.codigo = 'INT')
          and exists (select 1 from itens i join personagens p on p.id = i.personagem_id
                      where p.nome = 'IMP Meu PC' and i.nome = 'IMP Cajado')
          and exists (select 1 from maestrias_personagem m join personagens p on p.id = m.personagem_id
                      where p.nome = 'IMP Meu PC'),
  'atributos, maestria e item do PC do jogador gravados');
select check_(not exists (select 1 from personagens where nome in ('IMP Intruso', 'IMP Alheio', 'IMP Com Notas', 'IMP Segundo Meu')),
  'nada gravado nas importações recusadas do jogador');
select as_('imp.ocupado@exemplo.com');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Outro Ocupado"}')$q$),
  'jogador que já tem PC ativo não importa');
select como_postgres();

-- ---------- PC ignora "visivel_ao_jogador" (dono, 20/12/2026) ----------
-- Caso real: o PC do jogador morreu, e o JSON da IA marcou partes do PC novo
-- como visíveis. Em PC a chave não vale: a importação passa e grava tudo oculto.
select as_('imp.morto@exemplo.com');
select check_(not t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"PC","nome":"IMP Renascido",
  "maestrias":[{"nome":"Foco","atributo":"INT","visivel_ao_jogador":true}],
  "pericias":[{"nome":"Furtividade","visivel_ao_jogador":true}],
  "cabecalho":[{"chave":"Raça","valor":"Elfa","visivel_ao_jogador":true}],
  "secoes":[{"nome":"Diário","visivel_ao_jogador":true,"entradas":[{"titulo":"Dia 1"}]}],
  "anotacoes":{"texto_md":"História","visivel_ao_jogador":true},
  "itens":[{"nome":"IMP Capa","categoria":"item","visivel_ao_jogador":true}]}')$q$),
  'PC com visivel_ao_jogador true é importado depois da morte do PC anterior');
select como_postgres();
select check_(
  (select ativo from personagens where nome = 'IMP Renascido')
  and not exists (select 1 from maestrias_personagem m join personagens p on p.id = m.personagem_id where p.nome = 'IMP Renascido' and m.visivel_ao_jogador)
  and not exists (select 1 from pericias_personagem x join personagens p on p.id = x.personagem_id where p.nome = 'IMP Renascido' and x.visivel_ao_jogador)
  and not exists (select 1 from campos_cabecalho x join personagens p on p.id = x.personagem_id where p.nome = 'IMP Renascido' and x.visivel_ao_jogador)
  and not exists (select 1 from secoes x join personagens p on p.id = x.personagem_id where p.nome = 'IMP Renascido' and x.visivel_ao_jogador)
  and not exists (select 1 from textos_personagem x join personagens p on p.id = x.personagem_id where p.nome = 'IMP Renascido' and x.visivel_ao_jogador)
  and not exists (select 1 from itens x join personagens p on p.id = x.personagem_id where p.nome = 'IMP Renascido' and x.visivel_ao_jogador)
  and exists (select 1 from textos_personagem x join personagens p on p.id = x.personagem_id where p.nome = 'IMP Renascido' and x.texto_md = 'História'),
  'PC importado fica com tudo oculto e o texto gravado');

-- ---------- inválidos desfazem tudo ----------
select as_('imp.mestre@exemplo.com');
select check_(t_erro($q$select importar_ficha('{"tipo":"NPC","nome":"IMP Sem Formato"}')$q$), 'sem formato é recusado');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"  "}')$q$), 'sem nome é recusado');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"IMP Atributo Ruim","atributos":{"SOR":{"valor":1}}}')$q$),
  'atributo desconhecido é recusado');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"IMP Caminho Ruim","caminhos":[{"caminho":"fogo"}]}')$q$),
  'caminho fora da lista é recusado');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"IMP Seis Maestrias","maestrias":[
  {"nome":"a","atributo":"FOR"},{"nome":"b","atributo":"FOR"},{"nome":"c","atributo":"FOR"},
  {"nome":"d","atributo":"FOR"},{"nome":"e","atributo":"FOR"},{"nome":"f","atributo":"FOR"}]}')$q$),
  'seis maestrias no mesmo atributo são recusadas');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"IMP Item Ruim","itens":[{"nome":"Pedra","categoria":"item","dado_arma":"D6"}]}')$q$),
  'item comum com dado de arma é recusado');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"IMP Efeito Ruim","itens":[{"nome":"Pedra","categoria":"item","efeitos":[{"alvo":"CON","tipo":"fixo","valor":1}]}]}')$q$),
  'item comum com efeito é recusado (F15.4)');
select check_(t_erro($q$select importar_ficha('{"formato":"unipolaris-ficha","versao":1,"tipo":"NPC","nome":"IMP Alvo Ruim","itens":[{"nome":"Anel","categoria":"equipamento","efeitos":[{"alvo":"sorte","tipo":"fixo","valor":1}]}]}')$q$),
  'efeito com alvo desconhecido é recusado (F15.4)');
select como_postgres();
select check_(not exists (select 1 from personagens where nome in
  ('IMP Sem Formato', 'IMP Atributo Ruim', 'IMP Caminho Ruim', 'IMP Seis Maestrias', 'IMP Item Ruim',
   'IMP Efeito Ruim', 'IMP Alvo Ruim')),
  'nenhuma importação inválida deixou ficha pela metade');

-- ---------- limpeza ----------
select limpar_imp();
select check_(not exists (select 1 from personagens where nome like 'IMP %'), 'limpeza feita');
