import { supabase } from '../../shared/supabase';

// Avisos em tempo real das seções 5.4 e 6.4 da spec: canais privados
// `afinidade:<id>` e `transferencia:<origem>:<destino>`, sem gravação.
// O RLS de realtime.messages (migration 20261212100400) decide quem pode
// assinar e enviar em cada tópico.

export const EVENTO_AVISO = 'aviso';

export type AvisoPayload = {
  mensagem: string;
};

// Envia um aviso em um canal privado via realtime.send() (RPC
// enviar_aviso_realtime). O jogador não pode assinar o canal para fazer
// broadcast — a leitura é restrita — então o envio é server-side; a RLS de
// realtime.messages continua decidindo quem pode publicar em cada tópico.
export async function enviarAviso(topico: string, mensagem: string): Promise<void> {
  const { error } = await supabase.rpc('enviar_aviso_realtime', {
    p_topico: topico,
    p_evento: EVENTO_AVISO,
    p_payload: { mensagem } satisfies AvisoPayload,
  });
  if (error) throw error;
}

// Canal único dos avisos destinados ao mestre (spec 5.4 e 6.4). Assinar
// um canal por par de PCs estouraria o limite de canais do Realtime; o
// tópico 'avisos:mestre' leva origem/destino no payload para a RLS
// conferir que quem publica é dono de um dos PCs.
export const TOPICO_AVISOS_MESTRE = 'avisos:mestre';

export async function enviarAvisoMestre(
  origemId: string,
  destinoId: string,
  mensagem: string,
): Promise<void> {
  const { error } = await supabase.rpc('enviar_aviso_realtime', {
    p_topico: TOPICO_AVISOS_MESTRE,
    p_evento: EVENTO_AVISO,
    p_payload: { mensagem, origem: origemId, destino: destinoId },
  });
  if (error) throw error;
}

// Assina os tópicos e chama `aoReceber` para cada aviso. Devolve a função
// de cancelamento (chamar no cleanup do efeito).
export function ouvirAvisos(
  topicos: string[],
  aoReceber: (topico: string, aviso: AvisoPayload) => void,
): () => void {
  const canais = topicos.map((topico) => {
    const canal = supabase.channel(topico, { config: { private: true } });
    canal.on('broadcast', { event: EVENTO_AVISO }, (mensagem) => {
      const payload = mensagem.payload as AvisoPayload | undefined;
      if (payload?.mensagem) aoReceber(topico, payload);
    });
    canal.subscribe();
    return canal;
  });
  return () => {
    for (const canal of canais) void supabase.removeChannel(canal);
  };
}

export function pluralCoracoes(quantidade: number): string {
  return quantidade === 1 ? 'coração' : 'corações';
}

// Frase da spec 5.4: "Luca aumentou em 1 coração com Icarus."
export function fraseAvisoAfinidade(
  nomeDono: string,
  nomeAlvo: string,
  diferenca: number,
): string {
  const direcao = diferenca > 0 ? 'aumentou' : 'diminuiu';
  const quantidade = Math.abs(diferenca);
  return `${nomeDono} ${direcao} em ${quantidade} ${pluralCoracoes(quantidade)} com ${nomeAlvo}.`;
}

// Canal de transferência (spec 6.4): `transferencia:<origem>:<destino>`.
export function topicoTransferencia(origemId: string, destinoId: string): string {
  return `transferencia:${origemId}:${destinoId}`;
}

// Frase da spec 6.4: "Luca mandou algo para Icarus." — sem nomear o item.
export function fraseAvisoTransferencia(nomeOrigem: string, nomeDestino: string): string {
  return `${nomeOrigem} mandou algo para ${nomeDestino}.`;
}
