-- Avisos ao mestre em canal único (ajuste da F5.4): assinar um canal
-- `transferencia:<origem>:<destino>` por par de PCs estoura o limite de
-- canais do Realtime conforme a campanha cresce (N² canais). O tópico
-- 'avisos:mestre' resolve com um canal só: a leitura é exclusiva do mestre
-- e a escrita exige ser dono de um dos PCs citados no payload
-- (origem/destino), mantendo a mesma garantia do canal por par.

create policy rt_avisos_mestre_ler on realtime.messages for select to authenticated
  using (realtime.topic() = 'avisos:mestre' and eh_mestre());

create policy rt_avisos_mestre_enviar on realtime.messages for insert to authenticated
  with check (realtime.topic() = 'avisos:mestre' and (
           eh_mestre()
        or eh_dono(nullif(payload ->> 'origem', '')::uuid)
        or eh_dono(nullif(payload ->> 'destino', '')::uuid)));
