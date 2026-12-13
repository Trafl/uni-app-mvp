alter table public.midias
  add column caminho_miniatura text unique
    check (caminho_miniatura is null or caminho_miniatura like 'midias/%');

drop policy if exists storage_ler on storage.objects;
create policy storage_ler on storage.objects for select to authenticated
  using (
       (bucket_id in ('campanha', 'sistema') and name like 'sistema/%')
    or (bucket_id in ('campanha', 'midias') and name like 'midias/%' and exists (
          select 1 from public.midias m
          where m.bucket_id = storage.objects.bucket_id
            and (m.caminho_storage = storage.objects.name
              or m.caminho_miniatura = storage.objects.name)
        ))
  );
