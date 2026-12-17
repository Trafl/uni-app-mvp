import { supabase } from '../../shared/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

// F9.1 — chat da mesa: canal único 'mesa-chat' com Realtime broadcast,
// sem gravação no servidor (a tabela de mensagens fica vazia). As
// políticas rt_chat_* (migration 20261212100400) liberam leitura e
// envio para todo usuário autorizado.
//
// F9.2 — o canal é compartilhado por todos os consumidores da página
// (OuvinteChat global + AbaChat): abrir um segundo canal no mesmo
// tópico faz o join falhar, então cada conectarChat só registra um
// ouvinte no canal único. O último desconectar fecha o canal.

export const TOPICO_CHAT = 'mesa-chat';
export const EVENTO_MENSAGEM_CHAT = 'mensagem';

export type MensagemChat = {
  id: string;
  de: string;
  texto: string;
  em: string; // ISO 8601
};

export type ConexaoChat = {
  enviar: (de: string, texto: string) => Promise<MensagemChat>;
  desconectar: () => void;
};

type Ouvinte = {
  aoReceber: (mensagem: MensagemChat) => void;
  aoPronto?: () => void;
};

let canal: RealtimeChannel | null = null;
let ouvintes = new Set<Ouvinte>();
let pronto = false;

function garantirCanal() {
  if (canal) return;
  canal = supabase.channel(TOPICO_CHAT, {
    config: {
      private: true,
      broadcast: { self: true },
    },
  });
  canal.on('broadcast', { event: EVENTO_MENSAGEM_CHAT }, (bruto) => {
    const payload = bruto.payload as MensagemChat | undefined;
    if (payload?.texto && payload.de) {
      for (const ouvinte of ouvintes) ouvinte.aoReceber(payload);
    }
  });
  canal.subscribe((estado) => {
    if (estado === 'SUBSCRIBED') {
      pronto = true;
      for (const ouvinte of ouvintes) ouvinte.aoPronto?.();
    }
  });
}

// `broadcast.self` faz o remetente receber o próprio eco — sem isso a
// mensagem enviada não aparece para quem enviou.
export function conectarChat(
  aoReceber: (mensagem: MensagemChat) => void,
  aoPronto?: () => void,
): ConexaoChat {
  const ouvinte: Ouvinte = { aoReceber, aoPronto };
  ouvintes.add(ouvinte);
  garantirCanal();
  // Se o canal já estava inscrito, avisa na hora.
  if (pronto) aoPronto?.();

  return {
    async enviar(de: string, texto: string): Promise<MensagemChat> {
      const conteudo = texto.trim();
      if (!conteudo || !canal) throw new Error('Chat ainda não conectado.');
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
      return mensagem;
    },
    desconectar() {
      ouvintes.delete(ouvinte);
      if (ouvintes.size === 0 && canal) {
        void supabase.removeChannel(canal);
        canal = null;
        pronto = false;
      }
    },
  };
}
