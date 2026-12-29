-- F17.3: familiares (spec 5.14). Familiar é um PC ou NPC ligado a outro
-- personagem, sem tipo novo: o que muda é a coluna vinculado_a_id.
--
-- Quem lê uma linha de personagens não lê a coluna do vínculo: um NPC liberado
-- pode estar ligado a um que ainda é segredo (spec 12.5). O vínculo sai só pela
-- função vinculos_visiveis.
-- ATENÇÃO: coluna nova em personagens precisa do próprio "grant select (coluna)",
-- e quem usa a API precisa dizer as colunas (select=...), em vez de tudo.

-- ---------- vínculo ----------
alter table personagens
  add column vinculado_a_id uuid references personagens(id) on delete set null,
  add constraint vinculo_nao_e_proprio check (vinculado_a_id <> id);
create index personagens_vinculado_idx on personagens (vinculado_a_id);

revoke select on personagens from anon, authenticated;
grant select (id, tipo, nome, dono_email, liberado_ao_jogador, nivel_ameaca_liberado,
              atributos_liberados_ao_jogador, ativo, criado_em)
  on personagens to anon, authenticated;

-- Só o mestre mexe no vínculo, só entre vivos, e sem fechar um círculo. Sem
-- e-mail na sessão é o próprio banco (manutenção), que a RLS já não deixa a API ser.
create or replace function validar_vinculo() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_ativo boolean;
begin
  if tg_op = 'UPDATE' then
    if new.vinculado_a_id is not distinct from old.vinculado_a_id then
      return new;
    end if;
  elsif new.vinculado_a_id is null then
    return new;
  end if;

  if email_atual() is not null and not eh_mestre() then
    raise exception 'Só o mestre liga, passa ou desfaz um vínculo';
  end if;
  if new.vinculado_a_id is null then
    return new;
  end if;
  if new.vinculado_a_id = new.id then
    raise exception 'Um personagem não pode ser ligado a ele mesmo';
  end if;

  -- Um vínculo por vez: dois ao mesmo tempo poderiam fechar um círculo juntos.
  perform pg_advisory_xact_lock(hashtext('validar_vinculo'));
  select ativo into v_ativo from personagens where id = new.vinculado_a_id;
  if not found then
    raise exception 'Personagem não encontrado';
  end if;
  if not (new.ativo and v_ativo) then
    raise exception 'Só personagens vivos entram num vínculo novo';
  end if;
  if exists (
    with recursive acima as (
      select p.id, p.vinculado_a_id from personagens p where p.id = new.vinculado_a_id
      union
      select p.id, p.vinculado_a_id from personagens p join acima a on p.id = a.vinculado_a_id
    )
    select 1 from acima where id = new.id
  ) then
    raise exception 'Este vínculo fecharia um círculo: o personagem escolhido já está ligado a este, direto ou por outro familiar';
  end if;
  return new;
end $$;

create trigger validar_vinculo_trg
  before insert or update of vinculado_a_id on personagens
  for each row execute function validar_vinculo();

-- Familiar ligado direto a um PC de quem olha, vivo ou morto. O familiar de um
-- familiar não entra.
create or replace function eh_familiar_meu(p_personagem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personagens f
    join personagens d on d.id = f.vinculado_a_id
    where f.id = p_personagem and d.tipo = 'PC' and d.dono_email = email_atual())
$$;

-- Os vínculos que cada um pode conhecer. Mestre: todos. Jogador: quem está
-- ligado aos PCs dele, e a quem o próprio PC está ligado, se já pode ver esse
-- personagem.
create or replace function vinculos_visiveis()
returns table (personagem_id uuid, vinculado_a_id uuid)
language sql stable security definer set search_path = public as $$
  select f.id, f.vinculado_a_id
  from personagens f
  join personagens d on d.id = f.vinculado_a_id
  where eh_mestre()
     or (d.tipo = 'PC' and d.dono_email = email_atual())
     or (f.tipo = 'PC' and f.dono_email = email_atual()
         and (d.tipo = 'PC' or d.liberado_ao_jogador or eh_familiar_meu(d.id)))
$$;

-- ---------- operações do mestre ----------

-- Liga, ou passa o vínculo de quem já está ligado. A nota e a afinidade ficam
-- na relação entre os dois; a relação com o anterior continua como estava.
create or replace function ligar_familiar(
  p_personagem uuid, p_vinculado_a uuid, p_afinidade integer, p_nota text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Só o mestre liga um familiar';
  end if;
  if p_vinculado_a is null then
    raise exception 'Escolha a quem ligar';
  end if;
  if p_afinidade is null or p_afinidade not between 1 and 10 then
    raise exception 'A afinidade vai de 1 a 10';
  end if;
  update personagens set vinculado_a_id = p_vinculado_a where id = p_personagem;
  if not found then
    raise exception 'Personagem não encontrado';
  end if;
  insert into relacoes (personagem_id, alvo_id, afinidade, nota_curta)
  values (p_vinculado_a, p_personagem, p_afinidade, nullif(btrim(p_nota), ''))
  on conflict (personagem_id, alvo_id)
    do update set afinidade = excluded.afinidade, nota_curta = excluded.nota_curta;
end $$;

-- Cria o NPC já ligado, de uma vez: se o vínculo falhar, não sobra NPC solto.
create or replace function criar_familiar(
  p_nome text, p_vinculado_a uuid, p_afinidade integer, p_nota text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not eh_mestre() then
    raise exception 'Só o mestre cria um familiar';
  end if;
  if coalesce(btrim(p_nome), '') = '' then
    raise exception 'Escreva o nome do familiar';
  end if;
  insert into personagens (tipo, nome) values ('NPC', btrim(p_nome)) returning id into v_id;
  perform ligar_familiar(v_id, p_vinculado_a, p_afinidade, p_nota);
  return v_id;
end $$;

-- A relação entre os dois continua, agora como uma relação comum.
create or replace function desfazer_vinculo(p_personagem uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Só o mestre desfaz um vínculo';
  end if;
  update personagens set vinculado_a_id = null
    where id = p_personagem and vinculado_a_id is not null;
  if not found then
    raise exception 'Este personagem não está ligado a ninguém';
  end if;
end $$;

-- ---------- atalho ----------

-- A única escrita do jogador na ficha de um familiar: o valor atual de Vida,
-- Estamina ou PM. O máximo é calculado no app, e o teto é conferido lá.
create or replace function ajustar_recurso_familiar(p_familiar uuid, p_recurso text, p_valor integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from personagens f
    join personagens d on d.id = f.vinculado_a_id
    where f.id = p_familiar
      and (eh_mestre()
           or (d.tipo = 'PC' and d.ativo and d.dono_email = email_atual() and f.ativo))
  ) then
    raise exception 'Você não pode ajustar a Vida, a Estamina e o PM deste personagem';
  end if;
  if p_valor is null then
    raise exception 'Informe o valor';
  end if;

  if p_recurso = 'hp' then
    update ficha_sistema set hp_atual = greatest(p_valor, 0) where personagem_id = p_familiar;
  elsif p_recurso = 'estamina' then
    update ficha_sistema set estamina_atual = p_valor where personagem_id = p_familiar;
  elsif p_recurso = 'pm' then
    update ficha_sistema set pm_atual = greatest(p_valor, 0) where personagem_id = p_familiar;
  else
    raise exception 'Recurso inválido';
  end if;
end $$;

-- ---------- leitura: "or eh_familiar_meu(...)" nas regras de antes ----------
alter policy personagens_ler on personagens
  using (eh_mestre() or tipo = 'PC' or (tipo = 'NPC' and liberado_ao_jogador)
         or eh_familiar_meu(id));

alter policy atributos_ler on atributos_personagem
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = atributos_personagem.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador)
         or eh_familiar_meu(personagem_id));
alter policy sistema_ler on ficha_sistema
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = ficha_sistema.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador)
         or eh_familiar_meu(personagem_id));
alter policy bonus_ler on bonus_ficha
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = bonus_ficha.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador)
         or eh_familiar_meu(personagem_id));
alter policy caminhos_ler on caminhos_personagem
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'atributos')
         or exists (select 1 from personagens p
                    where p.id = caminhos_personagem.personagem_id
                      and p.tipo = 'NPC' and p.liberado_ao_jogador
                      and p.atributos_liberados_ao_jogador)
         or eh_familiar_meu(personagem_id));
alter policy maestrias_ler on maestrias_personagem
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'maestrias')
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or eh_familiar_meu(personagem_id));
alter policy pericias_ler on pericias_personagem
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or pc_liberado(personagem_id, 'pericias')
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or eh_familiar_meu(personagem_id));
alter policy textos_ler on textos_personagem
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or (tipo = 'anotacoes' and pc_liberado(personagem_id, 'anotacoes'))
         or eh_familiar_meu(personagem_id));
alter policy imagens_ler on imagens_personagem
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'imagens')
         or eh_familiar_meu(personagem_id));
alter policy cabecalho_ler on campos_cabecalho
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'cabecalho')
         or eh_familiar_meu(personagem_id));
alter policy secoes_ler on secoes
  using (eh_mestre() or eh_dono(personagem_id)
         or pc_arquivado(personagem_id)
         or (npc_liberado(personagem_id) and visivel_ao_jogador)
         or pc_liberado(personagem_id, 'secoes')
         or eh_familiar_meu(personagem_id));
alter policy itens_ler on itens
  using (eh_mestre() or (personagem_id is not null and (
           eh_dono(personagem_id)
        or pc_arquivado(personagem_id)
        or pc_liberado(personagem_id, 'itens')
        or (npc_liberado(personagem_id) and visivel_ao_jogador)
        or eh_familiar_meu(personagem_id))));

create or replace function poder_total(p_personagem uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
begin
  if not (eh_mestre() or eh_dono(p_personagem)
          or pc_arquivado(p_personagem)
          or pc_liberado(p_personagem, 'atributos')
          or eh_familiar_meu(p_personagem)) then
    return null;
  end if;
  return (
    select coalesce(sum(a.valor), 0)::integer
    from atributos_personagem a
    where a.personagem_id = p_personagem);
end $$;

-- ---------- relação com o familiar ----------

-- A linha em que p_alvo é familiar de p_personagem: afinidade e exclusão são só
-- do mestre enquanto o vínculo existir.
create or replace function relacao_de_vinculo(p_personagem uuid, p_alvo uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personagens f where f.id = p_alvo and f.vinculado_a_id = p_personagem)
$$;

-- As regras olham o alvo pela função, e não pela tabela: as mesmas de personagens_ler.
create or replace function alvo_visivel(p_alvo uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personagens a
    where a.id = p_alvo and (a.tipo = 'PC' or a.liberado_ao_jogador))
    or eh_familiar_meu(p_alvo)
$$;

alter policy relacoes_ler on relacoes
  using (eh_mestre() or (eh_dono(personagem_id) and alvo_visivel(alvo_id)));
alter policy relacoes_inserir on relacoes
  with check (eh_mestre() or (pode_editar_ficha(personagem_id) and alvo_visivel(alvo_id)
                              and not relacao_de_vinculo(personagem_id, alvo_id)));
alter policy relacoes_editar on relacoes
  using (eh_mestre() or pode_editar_ficha(personagem_id))
  with check (eh_mestre() or (pode_editar_ficha(personagem_id) and alvo_visivel(alvo_id)));
alter policy relacoes_apagar on relacoes
  using (eh_mestre() or (pode_editar_ficha(personagem_id)
                         and not relacao_de_vinculo(personagem_id, alvo_id)));

-- Na linha do familiar, o jogador só muda a nota.
create or replace function proteger_relacao_de_vinculo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if email_atual() is not null and not eh_mestre()
     and (new.afinidade <> old.afinidade
          or new.personagem_id <> old.personagem_id
          or new.alvo_id <> old.alvo_id)
     and (relacao_de_vinculo(old.personagem_id, old.alvo_id)
          or relacao_de_vinculo(new.personagem_id, new.alvo_id)) then
    raise exception 'Só o mestre muda a afinidade com um familiar';
  end if;
  return new;
end $$;

create trigger proteger_relacao_de_vinculo_trg
  before update on relacoes
  for each row execute function proteger_relacao_de_vinculo();

-- ---------- links ----------
-- O jogador lê o nome do familiar do PC dele, e dos itens que ele carrega, mesmo
-- sem o NPC liberado.
create or replace function resolver_link(p_tipo text, p_id text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_nome text;
  v_visivel boolean;
begin
  if p_tipo = 'no' then
    select n.titulo into v_nome from nos_lore n where n.id = p_id::uuid;
    if not found then
      return jsonb_build_object('status', 'removido');
    end if;
    v_visivel := eh_mestre() or no_liberado_para_mim(p_id::uuid);
    return jsonb_build_object(
      'status', case when v_visivel then 'visivel' else 'oculto' end,
      'nome', case when v_visivel then v_nome else null end);

  elsif p_tipo = 'personagem' then
    select p.nome,
           (p.tipo = 'PC' or p.liberado_ao_jogador or eh_familiar_meu(p.id))
      into v_nome, v_visivel
      from personagens p where p.id = p_id::uuid;
    if not found then
      return jsonb_build_object('status', 'removido');
    end if;
    v_visivel := eh_mestre() or v_visivel;
    return jsonb_build_object(
      'status', case when v_visivel then 'visivel' else 'oculto' end,
      'nome', case when v_visivel then v_nome else null end);

  elsif p_tipo = 'item' then
    select i.nome,
           (i.personagem_id is not null and (
              eh_dono(i.personagem_id)
           or pc_arquivado(i.personagem_id)
           or pc_liberado(i.personagem_id, 'itens')
           or (npc_liberado(i.personagem_id) and i.visivel_ao_jogador)
           or eh_familiar_meu(i.personagem_id)))
      into v_nome, v_visivel
      from itens i where i.id = p_id;
    if not found then
      return jsonb_build_object('status', 'removido');
    end if;
    v_visivel := eh_mestre() or v_visivel;
    return jsonb_build_object(
      'status', case when v_visivel then 'visivel' else 'oculto' end,
      'nome', case when v_visivel then v_nome else null end);
  end if;

  return jsonb_build_object('status', 'removido');
end $$;

-- ---------- permissões dos papéis da API ----------
-- Funções de regra (eh_familiar_meu e as outras) ficam com a permissão padrão: a
-- RLS as chama com o papel de quem consulta.
revoke all on function vinculos_visiveis() from public, anon;
revoke all on function ligar_familiar(uuid, uuid, integer, text) from public, anon;
revoke all on function criar_familiar(text, uuid, integer, text) from public, anon;
revoke all on function desfazer_vinculo(uuid) from public, anon;
revoke all on function ajustar_recurso_familiar(uuid, text, integer) from public, anon;
grant execute on function vinculos_visiveis() to authenticated, service_role;
grant execute on function ligar_familiar(uuid, uuid, integer, text) to authenticated, service_role;
grant execute on function criar_familiar(text, uuid, integer, text) to authenticated, service_role;
grant execute on function desfazer_vinculo(uuid) to authenticated, service_role;
grant execute on function ajustar_recurso_familiar(uuid, text, integer) to authenticated, service_role;
