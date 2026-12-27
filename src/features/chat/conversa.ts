import type { MensagemChat } from './chat';

// Arrumação da conversa (F18.3): o fio dos dias e as mensagens seguidas.

const JUNTAR_MS = 5 * 60 * 1000;
const TAMANHO_AVISO = 90;

export type ItemConversa<M extends MensagemChat> =
  | { tipo: 'dia'; chave: string; rotulo: string }
  | {
      tipo: 'mensagem';
      chave: string;
      mensagem: M;
      propria: boolean;
      /** Mesma pessoa, até 5 minutos depois da anterior: sem repetir o nome e o ícone. */
      segue: boolean;
    };

const inicioDoDia = (data: Date) => new Date(data.getFullYear(), data.getMonth(), data.getDate());

export function rotuloDoDia(data: Date, agora: Date): string {
  // Arredonda por causa do horário de verão, que faz dias de 23 e 25 horas.
  const dias = Math.round((inicioDoDia(agora).getTime() - inicioDoDia(data).getTime()) / 86_400_000);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
  const dia = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)}, ${dia}`;
}

export function horaDaMensagem(em: string): string {
  return new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

/** Espera as mensagens em ordem de envio. */
export function montarConversa<M extends MensagemChat>(
  mensagens: M[],
  meus: ReadonlySet<string>,
  agora = new Date(),
): ItemConversa<M>[] {
  const itens: ItemConversa<M>[] = [];
  let anterior: M | null = null;
  let diaAnterior: number | null = null;
  for (const mensagem of mensagens) {
    const data = new Date(mensagem.em);
    const dia = inicioDoDia(data).getTime();
    const mudouDia = dia !== diaAnterior;
    if (mudouDia) itens.push({ tipo: 'dia', chave: `dia-${dia}`, rotulo: rotuloDoDia(data, agora) });
    itens.push({
      tipo: 'mensagem',
      chave: mensagem.id,
      mensagem,
      propria: meus.has(mensagem.autor),
      segue:
        !mudouDia &&
        anterior !== null &&
        anterior.autor === mensagem.autor &&
        anterior.morto === mensagem.morto &&
        data.getTime() - Date.parse(anterior.em) <= JUNTAR_MS,
    });
    anterior = mensagem;
    diaAnterior = dia;
  }
  return itens;
}

/** O começo da mensagem, para o aviso na tela. */
export function comecoDaMensagem(texto: string): string {
  return texto.length > TAMANHO_AVISO ? `${texto.slice(0, TAMANHO_AVISO).trim()}…` : texto;
}
