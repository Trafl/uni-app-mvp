drop policy if exists midias_ler on public.midias;
create policy midias_ler on public.midias for select
  using (
    eh_mestre()
    or enviado_por = email_atual()
    or (pixel_art_compartilhada and auth.uid() is not null)
    or midia_visivel(id)
  );
