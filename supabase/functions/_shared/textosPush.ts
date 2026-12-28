// Textos das notificações (F18.1 e F18.3). Um lugar só: as funções do servidor
// mandam estes textos, e o Guia do mestre mostra os mesmos na confirmação.
// Sem importações, para servir ao Deno e ao app.

export type AssuntoPush = 'chat' | 'sessao';

/** O que o service worker (public/push-sw.js) lê. */
export type AvisoPush = {
  titulo: string;
  corpo: string;
  /** Avisos do mesmo assunto se juntam: o novo toma o lugar do anterior. */
  assunto: AssuntoPush;
  /** Aba que o toque abre. */
  destino: 'chat' | 'ficha';
};

const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** "20:00" vira "20h"; "19:30:00", "19h30". */
export function horaCurta(hora: string): string {
  const [horas, minutos] = hora.split(':');
  return `${Number(horas)}h${Number(minutos) ? minutos : ''}`;
}

/** "Sábado, 26/12, às 20h". A data é AAAA-MM-DD, sem fuso: o dia não escorrega. */
export function quandoDaSessao(data: string, hora: string): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  const semana = DIAS_SEMANA[new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()];
  return `${semana}, ${data.slice(8, 10)}/${data.slice(5, 7)}, às ${horaCurta(hora)}`;
}

export function avisoDeSessao(
  sessao: { titulo: string; data: string; hora: string },
  mudanca: boolean,
): AvisoPush {
  const quando = quandoDaSessao(sessao.data, sessao.hora);
  return {
    titulo: sessao.titulo,
    corpo: mudanca ? `Nova data: ${quando.charAt(0).toLowerCase()}${quando.slice(1)}` : quando,
    assunto: 'sessao',
    destino: 'ficha',
  };
}

export function avisoDeChat(autor: { mestre: boolean; nome: string | null }): AvisoPush {
  let corpo = 'Nova mensagem no chat';
  if (autor.mestre) corpo = 'Nova mensagem do Mestre';
  else if (autor.nome) corpo = `Nova mensagem de ${autor.nome}`;
  return { titulo: 'Chat da mesa', corpo, assunto: 'chat', destino: 'chat' };
}
