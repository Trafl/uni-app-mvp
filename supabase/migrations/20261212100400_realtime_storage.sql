-- Realtime e Storage (seções 5 e 6 do schema v1.26).
-- Gerado a partir de supabase/referencia/schema-rpg-mvp-v1.26.sql (spec v1.37).
-- Ordem: as migrações rodam em ordem de nome. Não editar: mudanças entram em migração nova.

-- =====================================================================
-- 5. REALTIME (canais privados, 9.1 e 5.4)
-- =====================================================================
-- Os canais devem ser criados no app como privados: config { private: true }.
-- realtime.topic() devolve o nome do canal.
--   'mesa-chat'                          chat da mesa: todos os autorizados leem e enviam.
--   'afinidade:<personagem_id>'          aviso de afinidade: lê só o mestre; envia o dono do PC.
--   'transferencia:<origem>:<destino>'   aviso de transferência: mestre e donos dos dois PCs.

-- RLS de realtime.messages já vem ligado no Supabase. Não usar ALTER TABLE aqui: a tabela é do
-- supabase_realtime_admin, e o postgres não pode alterá-la (erro "must be owner of table messages").
-- Só as políticas são criadas, e o Supabase permite isso.

create policy rt_chat_ler on realtime.messages for select to authenticated
  using (realtime.topic() = 'mesa-chat'
         and exists (select 1 from usuarios_autorizados u where u.email = email_atual()));
create policy rt_chat_enviar on realtime.messages for insert to authenticated
  with check (realtime.topic() = 'mesa-chat'
         and exists (select 1 from usuarios_autorizados u where u.email = email_atual()));

create policy rt_afinidade_ler on realtime.messages for select to authenticated
  using (realtime.topic() like 'afinidade:%' and eh_mestre());
create policy rt_afinidade_enviar on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'afinidade:%'
         and eh_dono(nullif(split_part(realtime.topic(), ':', 2), '')::uuid));

create policy rt_transferencia_ler on realtime.messages for select to authenticated
  using (realtime.topic() like 'transferencia:%' and (
           eh_mestre()
        or eh_dono(nullif(split_part(realtime.topic(), ':', 2), '')::uuid)
        or eh_dono(nullif(split_part(realtime.topic(), ':', 3), '')::uuid)));
create policy rt_transferencia_enviar on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'transferencia:%' and (
           eh_mestre()
        or eh_dono(nullif(split_part(realtime.topic(), ':', 2), '')::uuid)
        or eh_dono(nullif(split_part(realtime.topic(), ':', 3), '')::uuid)));


-- =====================================================================
-- 6. STORAGE (bucket privado 'campanha')
-- =====================================================================
-- Pastas dentro do bucket:
--   midias/   imagens (fichas, itens, lore, textos e pixel art). Visibilidade pela tabela midias.
--   sistema/  PDFs do sistema de jogo (5.5). Separados da biblioteca de pixel art (decisão 83).
-- Limite do bucket: 15 MB por arquivo (decisão 19). Formatos: JPEG, PNG, WebP e PDF.
-- GIF, SVG e vídeo ficam de fora, como manda a seção 12.7.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campanha', 'campanha', false, 15728640,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy storage_ler on storage.objects for select to authenticated
  using (bucket_id = 'campanha' and (
           (name like 'sistema/%')
        or (name like 'midias/%' and exists (
              select 1 from midias m where m.caminho_storage = name))));

create policy storage_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'campanha' and (
           (name like 'midias/%')
        or (name like 'sistema/%' and eh_mestre())));
-- TODO: o envio de midias/ aceita qualquer usuário autenticado antes de existir a linha em
-- midias. Ponto em aberto (seção 6, item e): validar o vínculo por Edge Function com service_role.

create policy storage_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'campanha' and eh_mestre());
