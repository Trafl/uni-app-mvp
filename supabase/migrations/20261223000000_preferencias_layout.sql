-- UI.6: layout da grade da Ficha por usuário, personagem e sub-aba
-- (spec de interface v1.0, seção 6; migração aprovada pelo dono em 16/12/2026).
-- Guarda só preferência de interface: id do painel, ordem, tamanho e
-- recolhido. Nunca dado da ficha.
--
-- Nome: a spec sugeria 20261217090000, mas esse prefixo já existe e as
-- migrações rodam em ordem de nome; por isso a data nova.

create table preferencias_layout (
  usuario_email  text not null references usuarios_autorizados(email) on delete cascade,
  personagem_id  uuid not null references personagens(id) on delete cascade,
  aba            text not null check (aba in ('resumo', 'habilidades', 'itens', 'anotacoes', 'versoes')),
  layout         jsonb not null default '[]'
                 check (jsonb_typeof(layout) = 'array' and jsonb_array_length(layout) <= 30),
  atualizado_em  timestamptz not null default now(),
  primary key (usuario_email, personagem_id, aba)
);

alter table preferencias_layout enable row level security;

-- Preferência pessoal: cada um só vê e mexe na própria linha, inclusive o
-- mestre. Gravar exige enxergar a ficha: a RLS de `personagens` roda para
-- quem consulta, então NPC não liberado não aceita layout do jogador.
create policy layout_ler on preferencias_layout for select
  using (usuario_email = email_atual());
create policy layout_criar on preferencias_layout for insert
  with check (
    usuario_email = email_atual()
    and exists (select 1 from personagens p where p.id = personagem_id)
  );
create policy layout_editar on preferencias_layout for update
  using (usuario_email = email_atual())
  with check (
    usuario_email = email_atual()
    and exists (select 1 from personagens p where p.id = personagem_id)
  );
create policy layout_apagar on preferencias_layout for delete
  using (usuario_email = email_atual());

-- atualizado_em acompanha cada gravação.
create or replace function tocar_preferencias_layout() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger preferencias_layout_tocar
  before update on preferencias_layout
  for each row execute function tocar_preferencias_layout();
