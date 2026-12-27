-- F17.10: divisão de status entre o familiar e quem ele acompanha (spec 5.14).
--
-- A divisão é do vínculo, então mora na linha do familiar, ao lado de
-- vinculado_a_id. Nenhuma coluna daqui se lê nem se escreve pela tabela:
-- - quem conhece o vínculo lê a divisão por vinculos_visiveis;
-- - quem lê os atributos de uma ficha lê o que ela recebe por divisao_recebida,
--   sem ler a ficha de quem dá;
-- - só o mestre muda a divisão, por salvar_divisao.
-- O banco calcula os atributos recebidos. O máximo de Vida, Estamina e PM é
-- conta do app: ele grava aqui o máximo próprio de cada lado (sem o que veio de
-- outra divisão), por gravar_maximos_divisao, e o banco tira a porcentagem.

alter table personagens
  add column divisao_ligada boolean not null default false,
  -- 0 é o começo: a divisão ligada não passa nada até o mestre escolher de 1 a 100.
  add column divisao_porcentagem integer not null default 0,
  -- Do lado do familiar: recebe, dá ou os dois.
  add column divisao_sentido text not null default 'recebe',
  add column divisao_alvos text[] not null
    default array['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR'],
  -- Máximos próprios; nulo = o app ainda não gravou.
  add column divisao_familiar_hp integer,
  add column divisao_familiar_estamina integer,
  add column divisao_familiar_pm integer,
  add column divisao_dono_hp integer,
  add column divisao_dono_estamina integer,
  add column divisao_dono_pm integer,
  add constraint divisao_so_com_vinculo check (not divisao_ligada or vinculado_a_id is not null),
  add constraint divisao_porcentagem_valida check (divisao_porcentagem between 0 and 100),
  add constraint divisao_sentido_valido check (divisao_sentido in ('recebe', 'da', 'dois')),
  add constraint divisao_alvos_validos check (
    divisao_alvos <@ array['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR', 'hp', 'estamina', 'pm']);

-- As colunas de antes continuam editáveis (a RLS e as triggers decidem por
-- quem); as da divisão só mudam pelas funções.
revoke update on personagens from anon, authenticated;
grant update (id, tipo, nome, dono_email, liberado_ao_jogador, nivel_ameaca_liberado,
              atributos_liberados_ao_jogador, ativo, criado_em, vinculado_a_id)
  on personagens to anon, authenticated;

-- Vínculo novo começa com a divisão desligada, como de fábrica. Vale para
-- passar, desfazer e para quando quem ele acompanha é apagado.
create or replace function desligar_divisao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.divisao_ligada := false;
  new.divisao_porcentagem := 0;
  new.divisao_sentido := 'recebe';
  new.divisao_alvos := array['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR'];
  new.divisao_familiar_hp := null;
  new.divisao_familiar_estamina := null;
  new.divisao_familiar_pm := null;
  new.divisao_dono_hp := null;
  new.divisao_dono_estamina := null;
  new.divisao_dono_pm := null;
  return new;
end $$;

create trigger desligar_divisao_trg
  before update of vinculado_a_id on personagens
  for each row when (new.vinculado_a_id is distinct from old.vinculado_a_id)
  execute function desligar_divisao();

-- ---------- leitura ----------

-- Quem conhece o vínculo conhece a divisão dele.
drop function vinculos_visiveis();
create function vinculos_visiveis()
returns table (personagem_id uuid, vinculado_a_id uuid, divisao_ligada boolean,
               divisao_porcentagem integer, divisao_sentido text, divisao_alvos text[])
language sql stable security definer set search_path = public as $$
  select f.id, f.vinculado_a_id, f.divisao_ligada, f.divisao_porcentagem, f.divisao_sentido, f.divisao_alvos
  from personagens f
  join personagens d on d.id = f.vinculado_a_id
  where eh_mestre()
     or (d.tipo = 'PC' and d.dono_email = email_atual())
     or (f.tipo = 'PC' and f.dono_email = email_atual()
         and (d.tipo = 'PC' or d.liberado_ao_jogador or eh_familiar_meu(d.id)))
$$;

-- As mesmas regras de atributos_ler.
create or replace function pode_ler_atributos(p_personagem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_mestre() or eh_dono(p_personagem)
      or pc_arquivado(p_personagem)
      or pc_liberado(p_personagem, 'atributos')
      or exists (select 1 from personagens p
                 where p.id = p_personagem and p.tipo = 'NPC'
                   and p.liberado_ao_jogador and p.atributos_liberados_ao_jogador)
      or eh_familiar_meu(p_personagem)
$$;

-- O que a ficha recebe de cada vínculo: a porcentagem do valor base de cada
-- atributo marcado e do máximo próprio de Vida, Estamina e PM, de meio para
-- cima. Como sai sempre do valor próprio, o recebido não é repassado. Quem não
-- conhece o vínculo recebe o valor sem o nome de quem deu.
create or replace function divisao_recebida(p_personagem uuid)
returns table (de_id uuid, de_nome text, alvo text, valor integer)
language sql stable security definer set search_path = public as $$
  with doadores as (
    -- A ficha é a do familiar.
    select f.id as familiar, d.id as doador, d.nome, f.divisao_porcentagem as pct, f.divisao_alvos as alvos,
           f.divisao_dono_hp as hp, f.divisao_dono_estamina as estamina, f.divisao_dono_pm as pm
    from personagens f
    join personagens d on d.id = f.vinculado_a_id
    where f.id = p_personagem and f.divisao_ligada and f.divisao_sentido in ('recebe', 'dois')
    union all
    -- A ficha é a de quem ele acompanha.
    select f.id, f.id, f.nome, f.divisao_porcentagem, f.divisao_alvos,
           f.divisao_familiar_hp, f.divisao_familiar_estamina, f.divisao_familiar_pm
    from personagens f
    where f.vinculado_a_id = p_personagem and f.divisao_ligada and f.divisao_sentido in ('da', 'dois')
  ),
  valores as (
    select o.*, a.codigo::text as alvo, a.valor as base
    from doadores o
    join atributos_personagem a on a.personagem_id = o.doador
    union all
    select o.*, r.alvo, r.base
    from doadores o
    cross join lateral (values ('hp', o.hp), ('estamina', o.estamina), ('pm', o.pm)) as r(alvo, base)
  ),
  partes as (
    -- round() em numeric arredonda meio para longe do zero, como os efeitos de item.
    select v.familiar, v.doador, v.nome, v.alvo, round(v.base::numeric * v.pct / 100)::integer as valor
    from valores v
    where v.alvo = any (v.alvos) and v.base is not null
  )
  select case when c.conhece then p.doador end,
         case when c.conhece then p.nome end,
         p.alvo, p.valor
  from partes p
  cross join lateral (
    select exists (select 1 from vinculos_visiveis() v where v.personagem_id = p.familiar) as conhece) c
  where p.valor <> 0 and pode_ler_atributos(p_personagem)
  order by p.nome, p.doador, p.alvo
$$;

-- ---------- escrita ----------

create or replace function salvar_divisao(
  p_familiar uuid, p_ligada boolean, p_porcentagem integer, p_sentido text, p_alvos text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    raise exception 'Só o mestre muda a divisão de status';
  end if;
  if p_porcentagem is null or p_porcentagem not between 0 and 100 then
    raise exception 'A porcentagem vai de 0 a 100';
  end if;
  update personagens
    set divisao_ligada = coalesce(p_ligada, false),
        divisao_porcentagem = p_porcentagem,
        divisao_sentido = p_sentido,
        divisao_alvos = coalesce(p_alvos, '{}')
    where id = p_familiar and vinculado_a_id is not null;
  if not found then
    raise exception 'Este personagem não está ligado a ninguém';
  end if;
end $$;

-- O máximo próprio de Vida, Estamina e PM de um personagem, em cada vínculo
-- dele. Quem edita a ficha grava, porque é ela que muda o número. Diz se mudou.
create or replace function gravar_maximos_divisao(
  p_personagem uuid, p_hp integer, p_estamina integer, p_pm integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_mudou boolean;
begin
  if not pode_editar_ficha(p_personagem) then
    raise exception 'Você não pode editar este personagem';
  end if;
  if p_hp is null or p_estamina is null or p_pm is null then
    raise exception 'Informe os três máximos';
  end if;
  update personagens
    set divisao_familiar_hp = p_hp, divisao_familiar_estamina = p_estamina, divisao_familiar_pm = p_pm
    where id = p_personagem and vinculado_a_id is not null
      and (divisao_familiar_hp, divisao_familiar_estamina, divisao_familiar_pm)
          is distinct from (p_hp, p_estamina, p_pm);
  v_mudou := found;
  update personagens
    set divisao_dono_hp = p_hp, divisao_dono_estamina = p_estamina, divisao_dono_pm = p_pm
    where vinculado_a_id = p_personagem
      and (divisao_dono_hp, divisao_dono_estamina, divisao_dono_pm)
          is distinct from (p_hp, p_estamina, p_pm);
  return v_mudou or found;
end $$;

-- ---------- permissões dos papéis da API ----------
revoke all on function vinculos_visiveis() from public, anon;
revoke all on function divisao_recebida(uuid) from public, anon;
revoke all on function salvar_divisao(uuid, boolean, integer, text, text[]) from public, anon;
revoke all on function gravar_maximos_divisao(uuid, integer, integer, integer) from public, anon;
grant execute on function vinculos_visiveis() to authenticated, service_role;
grant execute on function divisao_recebida(uuid) to authenticated, service_role;
grant execute on function salvar_divisao(uuid, boolean, integer, text, text[]) to authenticated, service_role;
grant execute on function gravar_maximos_divisao(uuid, integer, integer, integer) to authenticated, service_role;
