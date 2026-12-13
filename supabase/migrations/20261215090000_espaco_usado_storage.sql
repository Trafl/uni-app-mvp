-- Espaço usado do Storage pela campanha (imagens + PDFs do sistema), restrito ao mestre.
create or replace function espaco_usado_storage() returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_total bigint;
begin
  if not eh_mestre() then
    raise exception 'Sem permissão para consultar o espaço usado';
  end if;

  select coalesce(sum(m.bytes), 0) + coalesce((select sum(p.bytes) from pdfs_sistema p), 0)
  into v_total
  from midias m;

  return v_total;
end $$;
