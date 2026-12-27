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

/** O `autor` das mensagens do mestre, que não tem personagem. */
export const AUTOR_MESTRE = 'mestre';
export const NOME_MESTRE = 'Mestre';

/** Quem fala (F18.3): nunca o e-mail, que iria para a mesa inteira. */
export type AutorChat = {
  /** Id do personagem, ou AUTOR_MESTRE. */
  autor: string;
  nome: string;
  /** O jogador está sem personagem vivo e fala com o nome do último. */
  morto: boolean;
};

export type MensagemChat = AutorChat & {
  id: string;
  texto: string;
  em: string; // ISO 8601
};

export type ConexaoChat = {
  desconectar: () => void;
};

type Ouvinte = {
  aoReceber: (mensagem: MensagemChat) => void;
  aoPronto?: () => void;
  aoCair?: () => void;
};

let canal: RealtimeChannel | null = null;
let ouvintes = new Set<Ouvinte>();
let pronto = false;

/**
 * Confere o que chegou pelo canal. Mensagem sem autor ou sem nome vem do app
 * antigo, que mandava o e-mail: fica de fora.
 */
export function lerMensagemRecebida(bruto: unknown, agora = new Date()): MensagemChat | null {
  if (typeof bruto !== 'object' || bruto === null) return null;
  const { id, autor, nome, morto, texto, em } = bruto as Record<string, unknown>;
  if (typeof id !== 'string' || !id || typeof autor !== 'string' || !autor) return null;
  if (typeof nome !== 'string' || !nome.trim() || typeof texto !== 'string' || !texto.trim()) return null;

  // Relógio adiantado de quem enviou não pode esticar os 2 dias do histórico.
  const enviada = typeof em === 'string' ? Date.parse(em) : Number.NaN;
  const quando = Number.isNaN(enviada) ? agora.getTime() : Math.min(enviada, agora.getTime());
  return {
    id,
    autor,
    nome: autor === AUTOR_MESTRE ? NOME_MESTRE : nome.trim(),
    morto: morto === true,
    texto,
    em: new Date(quando).toISOString(),
  };
}

function garantirCanal() {
  if (canal) return;
  canal = supabase.channel(TOPICO_CHAT, {
    config: {
      private: true,
      broadcast: { self: true },
    },
  });
  canal.on('broadcast', { event: EVENTO_MENSAGEM_CHAT }, (bruto) => {
    const mensagem = lerMensagemRecebida(bruto.payload);
    if (mensagem) {
      for (const ouvinte of ouvintes) ouvinte.aoReceber(mensagem);
    }
  });
  canal.subscribe((estado) => {
    if (estado === 'SUBSCRIBED') {
      pronto = true;
      for (const ouvinte of ouvintes) ouvinte.aoPronto?.();
    } else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') {
      // Queda da conexão: a tela precisa saber para não parecer conectada.
      pronto = false;
      for (const ouvinte of ouvintes) ouvinte.aoCair?.();
    }
  });
}

// Envio pelo canal do módulo: não depende de a aba ter guardado a conexão.
export async function enviarMensagemChat(quem: AutorChat, texto: string): Promise<MensagemChat> {
  const conteudo = texto.trim();
  if (!conteudo) throw new Error('Escreva uma mensagem antes de enviar.');
  if (!canal || !pronto) throw new Error('Chat desconectado. Aguarde a reconexão e tente de novo.');
  const mensagem: MensagemChat = {
    id: crypto.randomUUID(),
    autor: quem.autor,
    nome: quem.nome,
    morto: quem.morto,
    texto: conteudo,
    em: new Date().toISOString(),
  };
  const resultado = await canal.send({
    type: 'broadcast',
    event: EVENTO_MENSAGEM_CHAT,
    payload: mensagem,
  });
  // `send` não lança erro: devolve 'ok', 'timed out' ou 'error'.
  if (resultado !== 'ok') {
    throw new Error('Mensagem não enviada: a conexão com o chat falhou.');
  }
  return mensagem;
}

// `broadcast.self` faz o remetente receber o próprio eco — sem isso a
// mensagem enviada não aparece para quem enviou.
export function conectarChat(
  aoReceber: (mensagem: MensagemChat) => void,
  aoPronto?: () => void,
  aoCair?: () => void,
): ConexaoChat {
  const ouvinte: Ouvinte = { aoReceber, aoPronto, aoCair };
  ouvintes.add(ouvinte);
  garantirCanal();
  // Se o canal já estava inscrito, avisa na hora.
  if (pronto) aoPronto?.();

  return {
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
