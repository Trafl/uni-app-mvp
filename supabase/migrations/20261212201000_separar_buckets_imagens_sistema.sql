-- Mantém o bucket legado para objetos existentes e separa os novos uploads.
-- Imagens têm limite de 2 MB; PDFs do sistema continuam com limite de 15 MB.

alter table public.midias
  add column bucket_id text not null default 'campanha'
    check (bucket_id in ('campanha', 'midias'));
alter table public.midias alter column bucket_id set default 'midias';

alter table public.midias drop constraint if exists midias_bytes_check;
alter table public.midias
  add constraint midias_bytes_check check (bytes between 1 and 2097152);

alter table public.pdfs_sistema
  add column bucket_id text not null default 'campanha'
    check (bucket_id in ('campanha', 'sistema'));
alter table public.pdfs_sistema alter column bucket_id set default 'sistema';

do $$
begin
  update storage.buckets
  set file_size_limit = 15728640,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  where id = 'campanha';
  if not found then
    raise exception 'O bucket legado campanha não existe.';
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('midias', 'midias', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sistema', 'sistema', false, 15728640, array['application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists storage_ler on storage.objects;
create policy storage_ler on storage.objects for select to authenticated
  using (
       (bucket_id in ('campanha', 'sistema') and name like 'sistema/%')
    or (bucket_id in ('campanha', 'midias') and name like 'midias/%' and exists (
          select 1 from public.midias m
          where m.bucket_id = storage.objects.bucket_id
            and m.caminho_storage = storage.objects.name
        ))
  );

drop policy if exists storage_enviar on storage.objects;
create policy storage_enviar on storage.objects for insert to authenticated
  with check (
       (bucket_id in ('campanha', 'midias') and name like 'midias/%')
    or (bucket_id in ('campanha', 'sistema') and name like 'sistema/%' and eh_mestre())
  );

drop policy if exists storage_apagar on storage.objects;
create policy storage_apagar on storage.objects for delete to authenticated
  using (bucket_id in ('campanha', 'midias', 'sistema') and eh_mestre());
