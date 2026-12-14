-- Envio de avisos em tempo real (spec 5.4 e 6.4): o jogador não pode assinar
-- o canal privado para fazer broadcast (a leitura é só do mestre/donos),
-- então o envio passa por realtime.send() via RPC. A função é security
-- invoker: o INSERT em realtime.messages é avaliado com a RLS do chamador
-- (rt_afinidade_enviar / rt_transferencia_enviar), que já limita quem envia.

create or replace function public.enviar_aviso_realtime(
  p_topico text,
  p_evento text,
  p_payload jsonb
) returns void
language plpgsql
security invoker
set search_path = public, realtime
as $$
begin
  perform realtime.send(p_payload, p_evento, p_topico, true);
end;
$$;

grant execute on function public.enviar_aviso_realtime(text, text, jsonb) to authenticated;
