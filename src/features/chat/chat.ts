import { supabase } from '../../shared/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

// F9.1 — chat da mesa: canal único 'mesa-chat' com Realtime broadcast,
// sem gravação no servidor (a tabela de mensagens fica vazia). As
// políticas rt_chat_* (migration 20261212100400) liberam leitura e
// envio para todo usuário autorizado.

export const TOPICO_CHAT = 'mesa-chat';
export const EVENTO_MENSAGEM_CHAT = 'mensagem';

export type MensagemChat = {
  id: string;
  de: string;
  texto: string;
  em: string; // ISO 8601
};

export type ConexaoChat = {
  enviar: (de: string, texto: string) => Promise<void>;
  desconectar: () => void;
};

// Abre o canal, passa a entregar cada mensagem a `aoReceber`, avisa
// `aoPronto` quando o join termina e devolve envio/desconexão.
// `broadcast.self` faz o remetente receber o próprio eco — sem isso a
// mensagem enviada não aparece para quem enviou.
export function conectarChat(
  aoReceber: (mensagem: MensagemChat) => void,
  aoPronto?: () => void,
): ConexaoChat {
  const canal: RealtimeChannel = supabase.channel(TOPICO_CHAT, {
    config: {
      private: true,
      broadcast: { self: true },
    },
  });
  canal.on('broadcast', { event: EVENTO_MENSAGEM_CHAT }, (bruto) => {
    const payload = bruto.payload as MensagemChat | undefined;
    if (payload?.texto && payload.de) aoReceber(payload);
  });
  canal.subscribe((estado) => {
    if (estado === 'SUBSCRIBED') aoPronto?.();
  });

  return {
    async enviar(de: string, texto: string) {
      const conteudo = texto.trim();
      if (!conteudo) return;
      const mensagem: MensagemChat = {
        id: crypto.randomUUID(),
        de,
        texto: conteudo,
        em: new Date().toISOString(),
      };
      await canal.send({
        type: 'broadcast',
        event: EVENTO_MENSAGEM_CHAT,
        payload: mensagem,
      });
    },
    desconectar() {
      void supabase.removeChannel(canal);
    },
  };
}
