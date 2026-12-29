import Dexie, { type Table } from 'dexie';
import type { MensagemChat } from './chat';

// F9.2 — histórico do chat por aparelho (IndexedDB via Dexie). F18.3: cada
// mensagem é apagada 2 dias depois de enviada. O servidor guarda só as últimas
// 12 horas, para o aparelho buscar o que perdeu (F21.2).

export type MensagemChatLocal = MensagemChat & { lida: boolean };

class BancoChat extends Dexie {
  mensagens!: Table<MensagemChatLocal, string>;

  constructor() {
    super('chat-mesa');
    this.version(1).stores({
      mensagens: 'id, em, lida',
    });
    // F18.3: as mensagens antigas só têm o e-mail de quem enviou. Saem todas
    // na atualização; venceriam em 2 dias de qualquer jeito.
    this.version(2)
      .stores({ mensagens: 'id, em' })
      .upgrade((transacao) => transacao.table('mensagens').clear());
  }
}

const banco = new BancoChat();

export const VALIDADE_MS = 2 * 24 * 60 * 60 * 1000;
const ULTIMAS_CARREGADAS = 200;

/** Mensagem enviada neste instante, ou antes dele, já venceu. */
export function limiteDoHistorico(agora = Date.now()): string {
  return new Date(agora - VALIDADE_MS).toISOString();
}

const validas = () => banco.mensagens.where('em').above(limiteDoHistorico());

// Quantas telas de chat estão abertas agora — mensagem recebida com o
// chat aberto já nasce lida.
let chatsAbertos = 0;

export function registrarChatAberto(): () => void {
  chatsAbertos += 1;
  return () => {
    chatsAbertos = Math.max(0, chatsAbertos - 1);
  };
}

export function chatEstaAberto(): boolean {
  return chatsAbertos > 0;
}

// Avisa a conversa e o contador de não lidas de que o histórico mudou.
type OuvinteHistorico = () => void;
const ouvintes = new Set<OuvinteHistorico>();

export function ouvirHistoricoChat(ouvinte: OuvinteHistorico): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

function avisar(): void {
  for (const ouvinte of ouvintes) ouvinte();
}

/** Tira do aparelho o que passou dos 2 dias, lido ou não. */
export async function apagarVencidas(): Promise<void> {
  const apagadas = await banco.mensagens.where('em').belowOrEqual(limiteDoHistorico()).delete();
  if (apagadas > 0) avisar();
}

// Grava a mensagem. O id é único, então o eco do broadcast não duplica; e o que
// já estava lido continua lido.
export async function salvarMensagemChat(mensagem: MensagemChat, propria: boolean): Promise<void> {
  const lida = propria || chatEstaAberto();
  await banco.transaction('rw', banco.mensagens, async () => {
    const guardada = await banco.mensagens.get(mensagem.id);
    await banco.mensagens.put({ ...mensagem, lida: lida || guardada?.lida === true });
  });
  avisar();
}

/** Põe no aparelho o que ele perdeu. O que já estava aqui não muda. */
export async function guardarPerdidas(
  mensagens: MensagemChat[],
  ehPropria: (mensagem: MensagemChat) => boolean,
): Promise<void> {
  const limite = limiteDoHistorico();
  const novas = await banco.transaction('rw', banco.mensagens, async () => {
    const guardadas = await banco.mensagens.bulkGet(mensagens.map(({ id }) => id));
    const faltam = mensagens.filter((mensagem, i) => !guardadas[i] && mensagem.em > limite);
    const lida = chatEstaAberto();
    await banco.mensagens.bulkPut(
      faltam.map((mensagem) => ({ ...mensagem, lida: lida || ehPropria(mensagem) })),
    );
    return faltam.length;
  });
  if (novas > 0) avisar();
}

export async function carregarHistoricoChat(): Promise<MensagemChatLocal[]> {
  const ultimas = await validas().reverse().limit(ULTIMAS_CARREGADAS).toArray();
  return ultimas.reverse();
}

// F9.3 — conta mensagens recebidas enquanto o chat estava fechado.
// Filtra em memória: booleano não é chave válida de índice no Dexie.
export async function contarNaoLidas(): Promise<number> {
  return validas()
    .filter((mensagem) => !mensagem.lida)
    .count();
}

export async function marcarTudoLido(): Promise<void> {
  const mudadas = await banco.mensagens.filter((mensagem) => !mensagem.lida).modify({ lida: true });
  if (mudadas > 0) avisar();
}
