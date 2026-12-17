import Dexie, { type Table } from 'dexie';
import type { MensagemChat } from './chat';

// F9.2 — histórico do chat por aparelho (IndexedDB via Dexie). Nada
// disso vai ao servidor: a tabela `mensagens` do banco é só local.
// O flag `lida` prepara o contador de não lidas da F9.3.

export type MensagemChatLocal = MensagemChat & { lida: boolean };

class BancoChat extends Dexie {
  mensagens!: Table<MensagemChatLocal, string>;

  constructor() {
    super('chat-mesa');
    this.version(1).stores({
      mensagens: 'id, em, lida',
    });
  }
}

const banco = new BancoChat();

const ULTIMAS_CARREGADAS = 200;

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

// F9.3 — avisa quem exibe o contador de não lidas que o número mudou
// (mensagem nova gravada ou tudo marcado como lido).
type OuvinteContador = () => void;
const ouvintesContador = new Set<OuvinteContador>();

export function ouvirMudancaNaoLidas(ouvinte: OuvinteContador): () => void {
  ouvintesContador.add(ouvinte);
  return () => ouvintesContador.delete(ouvinte);
}

function avisarContador(): void {
  for (const ouvinte of ouvintesContador) ouvinte();
}

// Ouvintes locais avisados a cada mensagem gravada (a UI aberta no chat
// acompanha em tempo real sem abrir outro canal).
type OuvinteMensagem = (mensagem: MensagemChatLocal) => void;
const ouvintes = new Set<OuvinteMensagem>();

export function ouvirMensagensChat(ouvinte: OuvinteMensagem): () => void {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

function avisar(mensagem: MensagemChatLocal): void {
  for (const ouvinte of ouvintes) ouvinte(mensagem);
}

// Grava (ou atualiza) a mensagem. O id é único por mensagem, então um
// eco repetido do broadcast não duplica.
export async function salvarMensagemChat(
  mensagem: MensagemChat,
  meuEmail: string,
): Promise<void> {
  // Se o chat estiver aberto, a mensagem já é lida na hora.
  const lida = mensagem.de === meuEmail || chatsAbertos > 0;
  const local: MensagemChatLocal = { ...mensagem, lida };
  await banco.mensagens.put(local);
  avisar(local);
  avisarContador();
}

export async function carregarHistoricoChat(): Promise<MensagemChatLocal[]> {
  const todas = await banco.mensagens.orderBy('em').toArray();
  return todas.slice(-ULTIMAS_CARREGADAS);
}

// F9.3 — conta mensagens recebidas enquanto o chat estava fechado.
// Filtra em memória: booleano não é chave válida de índice no Dexie.
export async function contarNaoLidas(meuEmail: string): Promise<number> {
  const todas = await banco.mensagens.toArray();
  return todas.filter((m) => !m.lida && m.de !== meuEmail).length;
}

export async function marcarTudoLido(meuEmail: string): Promise<void> {
  const naoLidas = (await banco.mensagens.toArray()).filter(
    (m) => !m.lida && m.de !== meuEmail,
  );
  await banco.mensagens.bulkPut(naoLidas.map((m) => ({ ...m, lida: true })));
  avisarContador();
}
