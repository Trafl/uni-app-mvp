import { supabase } from '../../shared/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

// F9.1 — chat da mesa: canal único 'mesa-chat' com Realtime broadcast. As
// políticas rt_chat_* (migration 20261212100400) liberam leitura e
// envio para todo usuário autorizado.
//
// F21.2 — o servidor guarda cada mensagem por 12 horas (mensagens_chat), só para
// quem estava com o app fechado ou sem conexão buscá-la ao voltar. O histórico
// continua no aparelho (historico.ts).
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

// O realtime-js reabre a conexão caída, mas ao fazer isso cancela a volta dos
// canais: o Chat ficaria desconectado até recarregar o app. Por isso o canal é
// refeito aqui, só com a conexão já de pé (antes disso ele seria cancelado também).
const ESPERAS_MS = [1000, 2000, 5000, 10_000];
let tentativas = 0;
let relogio: ReturnType<typeof setTimeout> | null = null;
let trocando = false;

function agendarVolta() {
  if (relogio || ouvintes.size === 0) return;
  const espera = ESPERAS_MS[Math.min(tentativas, ESPERAS_MS.length - 1)];
  relogio = setTimeout(() => {
    relogio = null;
    void refazerCanal();
  }, espera);
}

async function refazerCanal() {
  const caido = canal;
  if (caido) {
    canal = null;
    trocando = true;
    // Esperar: a saída tira da lista qualquer canal com o mesmo nome.
    await supabase.removeChannel(caido).catch(() => undefined);
    trocando = false;
  }
  if (ouvintes.size === 0 || canal) return;
  // Sem nenhum canal, a conexão foi fechada, e o novo a reabre.
  if (supabase.realtime.isConnected() || supabase.getChannels().length === 0) {
    tentativas += 1;
    garantirCanal();
  } else {
    agendarVolta();
  }
}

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
  if (canal || trocando) return;
  const novo = supabase.channel(TOPICO_CHAT, {
    config: {
      private: true,
      broadcast: { self: true },
    },
  });
  canal = novo;
  novo.on('broadcast', { event: EVENTO_MENSAGEM_CHAT }, (bruto) => {
    const mensagem = lerMensagemRecebida(bruto.payload);
    if (mensagem) {
      for (const ouvinte of ouvintes) ouvinte.aoReceber(mensagem);
    }
  });
  novo.subscribe((estado) => {
    // Um canal já trocado ainda avisa que fechou.
    if (canal !== novo) return;
    if (estado === 'SUBSCRIBED') {
      pronto = true;
      tentativas = 0;
      for (const ouvinte of ouvintes) ouvinte.aoPronto?.();
    } else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') {
      // Queda da conexão: a tela precisa saber para não parecer conectada.
      pronto = false;
      for (const ouvinte of ouvintes) ouvinte.aoCair?.();
      agendarVolta();
    }
  });
}

const FALHA_NO_ENVIO = 'Mensagem não enviada. Confira a conexão e tente de novo.';

/**
 * Guarda a mensagem no servidor, que põe o nome de quem fala pelo login, e a manda
 * a quem está com o app aberto.
 */
export async function enviarMensagemChat(texto: string): Promise<MensagemChat> {
  const conteudo = texto.trim();
  if (!conteudo) throw new Error('Escreva uma mensagem antes de enviar.');
  if (!canal || !pronto) throw new Error('Chat desconectado. Aguarde a reconexão e tente de novo.');
  const { data, error } = await supabase.rpc('enviar_mensagem_chat', {
    p_id: crypto.randomUUID(),
    p_texto: conteudo,
  });
  // P0001: recusa com explicação escrita na função.
  if (error) throw new Error(error.code === 'P0001' ? error.message : FALHA_NO_ENVIO);
  const mensagem = lerMensagemRecebida(data);
  if (!mensagem) throw new Error(FALHA_NO_ENVIO);
  // Já está guardada: se o canal cair agora, os outros a buscam ao reconectar.
  await canal?.send({ type: 'broadcast', event: EVENTO_MENSAGEM_CHAT, payload: mensagem });
  return mensagem;
}

const MAXIMO_BUSCADO = 200;

/** O que o servidor ainda guarda, da mais antiga à mais nova. */
export async function buscarMensagensGuardadas(): Promise<MensagemChat[]> {
  const { data, error } = await supabase
    .from('mensagens_chat')
    .select('id, autor, nome, morto, texto, em')
    .order('em', { ascending: false })
    .limit(MAXIMO_BUSCADO);
  if (error) throw error;
  return data
    .map((linha) => lerMensagemRecebida(linha))
    .filter((mensagem) => mensagem !== null)
    .reverse();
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
      if (ouvintes.size > 0) return;
      if (relogio) clearTimeout(relogio);
      relogio = null;
      tentativas = 0;
      pronto = false;
      if (canal) void supabase.removeChannel(canal);
      canal = null;
    },
  };
}
