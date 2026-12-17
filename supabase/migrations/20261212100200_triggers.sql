-- Triggers (seção 3 do schema v1.26).
-- Gerado a partir de supabase/referencia/schema-rpg-mvp-v1.26.sql (spec v1.37).
-- Ordem: as migrações rodam em ordem de nome. Não editar: mudanças entram em migração nova.

-- =====================================================================
-- 3. TRIGGERS
-- =====================================================================

-- Atributos base: cria os nove em toda ficha nova.
create or replace function criar_atributos_base() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into atributos_personagem (personagem_id, codigo)
  select new.id, c from unnest(enum_range(null::codigo_atributo)) as c;
  return new;
end $$;

create trigger criar_atributos_base_trg
  after insert on personagens
  for each row execute function criar_atributos_base();

-- Login só para e-mail cadastrado pelo mestre (seção 4).
-- Atenção: testar o fluxo de login Google; esta trigger impede a criação do usuário.
create or replace function recusar_email_nao_autorizado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from usuarios_autorizados where email = lower(new.email)) then
    raise exception 'E-mail não autorizado para esta campanha';
  end if;
  return new;
end $$;

create trigger recusar_nao_autorizado
  before insert on auth.users
  for each row execute function recusar_email_nao_autorizado();

-- Documento não pode ter filhos.
create or replace function validar_no_lore() returns trigger
language plpgsql as $$
begin
  if new.pai_id is not null and exists (
    select 1 from nos_lore where id = new.pai_id and tipo = 'documento') then
    raise exception 'Documento não pode conter outros nós';
  end if;
  return new;
end $$;

create trigger validar_no_lore_trg
  before insert or update on nos_lore
  for each row execute function validar_no_lore();

-- Ciclo na lore: uma pasta não pode ser movida para dentro dela mesma ou de um descendente.
create or replace function validar_ciclo_lore() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.pai_id is not null and (tg_op = 'INSERT' or new.pai_id is distinct from old.pai_id) then
    if new.pai_id = new.id or new.pai_id in (select nos_da_subarvore(new.id)) then
      raise exception 'Uma pasta não pode ser movida para dentro dela mesma';
    end if;
  end if;
  return new;
end $$;

create trigger validar_ciclo_lore_trg
  before insert or update on nos_lore
  for each row execute function validar_ciclo_lore();

-- Liberação só para fichas de PC (NPC não recebe lore).
create or replace function validar_liberacao() returns trigger
language plpgsql as $$
begin
  if not exists (select 1 from personagens where id = new.personagem_id and tipo = 'PC') then
    raise exception 'Liberação só para fichas de PC';
  end if;
  return new;
end $$;

create trigger validar_liberacao_trg
  before insert or update on liberacoes_lore
  for each row execute function validar_liberacao();

-- Textos (anotações, maestrias e perícias): visível ao jogador só em NPC (o PC é sempre visível ao dono e ao mestre).
create or replace function validar_texto_personagem() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.visivel_ao_jogador and not exists (
    select 1 from personagens where id = new.personagem_id and tipo = 'NPC') then
    raise exception 'Só texto de NPC pode ser marcado como visível ao jogador';
  end if;
  return new;
end $$;

create trigger validar_texto_personagem_trg
  before insert or update on textos_personagem
  for each row execute function validar_texto_personagem();

-- Campos protegidos de PC: só o mestre muda tipo, dono ou situação (ativo).
-- Assim o jogador não arquiva a própria ficha nem passa a ficha para outro dono (decisão 74).
create or replace function proteger_campos_pc() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not eh_mestre() then
    if new.tipo <> old.tipo
       or new.dono_email is distinct from old.dono_email
       or new.ativo <> old.ativo then
      raise exception 'Só o mestre altera tipo, dono ou situação (ativo) de uma ficha';
    end if;
  end if;
  return new;
end $$;

create trigger proteger_campos_pc_trg
  before update on personagens
  for each row execute function proteger_campos_pc();

-- Máximo de 5 versões por ficha: ao salvar a sexta, apaga a mais antiga.
create or replace function limitar_versoes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from fichas_versoes
  where id in (
    select id from fichas_versoes
    where personagem_id = new.personagem_id
    order by criado_em desc
    offset 5);
  return null;
end $$;

create trigger limitar_versoes_trg
  after insert on fichas_versoes
  for each row execute function limitar_versoes();
