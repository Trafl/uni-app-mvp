-- Somente a Edge Function pode validar e gravar novas mídias e seus arquivos.
drop policy if exists midias_enviar on public.midias;
drop policy if exists midias_editar on public.midias;

-- Mantém o envio de PDFs do sistema pelo mestre; imagens passam pela Edge Function.
drop policy if exists storage_enviar on storage.objects;
create policy storage_enviar on storage.objects for insert to authenticated
  with check (
    bucket_id in ('campanha', 'sistema')
    and name like 'sistema/%'
    and eh_mestre()
  );
