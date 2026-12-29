// Textos das notificações (F18.1 a F18.3, F17.10) e a conta da hora em Brasília. Um lugar só:
// as funções do servidor mandam estes textos, e o Guia do mestre mostra os mesmos.
// Sem importações, para servir ao Deno e ao app.

export type AssuntoPush = 'chat' | 'sessao' | 'lembrete' | 'familiar';

/** O que o service worker (public/push-sw.js) lê. */
export type AvisoPush = {
  titulo: string;
  corpo: string;
  /** Avisos do mesmo assunto se juntam: o novo toma o lugar do anterior. */
  assunto: AssuntoPush;
  /** Aba que o toque abre. */
  destino: 'chat' | 'ficha' | 'familiares';
};

/** O dia de hoje em Brasília, AAAA-MM-DD. */
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

/** Brasília é UTC-3 o ano todo: não há horário de verão desde 2019. */
export function instanteDaSessao(data: string, hora: string): number {
  return Date.parse(`${data}T${hora.slice(0, 5)}:00-03:00`);
}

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

type SessaoMarcada = { titulo: string; data: string; hora: string };

const UM_DIA = 24 * 3_600_000;

function ehAmanha(data: string, agora: Date): boolean {
  return data === hojeEmBrasilia(new Date(agora.getTime() + UM_DIA));
}

/** "Hoje às 20h", "Amanhã às 20h" ou o dia por extenso, com o título do guia embaixo (F18.2). */
export function avisoDeLembrete(sessao: SessaoMarcada, agora = new Date()): AvisoPush {
  let quando = quandoDaSessao(sessao.data, sessao.hora);
  if (sessao.data === hojeEmBrasilia(agora)) quando = `Hoje às ${horaCurta(sessao.hora)}`;
  else if (ehAmanha(sessao.data, agora)) quando = `Amanhã às ${horaCurta(sessao.hora)}`;
  return { titulo: quando, corpo: sessao.titulo, assunto: 'lembrete', destino: 'ficha' };
}

/**
 * Por quantos segundos o lembrete ainda serve a um aparelho desligado: até a sessão
 * começar. O que diz "Amanhã" vale só até a meia-noite, quando passaria a mentir.
 */
export function validadeDoLembrete(sessao: SessaoMarcada, agora = new Date()): number {
  const limite = instanteDaSessao(sessao.data, ehAmanha(sessao.data, agora) ? '00:00' : sessao.hora);
  return Math.max(0, Math.floor((limite - agora.getTime()) / 1000));
}

/** Para o dono do PC. A frase é a que o mestre lê no app ao ligar (F17.10). */
export function avisoDeFamiliar(vinculo: { familiar: string; personagem: string }): AvisoPush {
  return {
    titulo: 'Novo familiar',
    corpo: `${vinculo.familiar} agora é familiar de ${vinculo.personagem}.`,
    assunto: 'familiar',
    destino: 'familiares',
  };
}

export function avisoDeChat(autor: { mestre: boolean; nome: string | null }): AvisoPush {
  let corpo = 'Nova mensagem no chat';
  if (autor.mestre) corpo = 'Nova mensagem do Mestre';
  else if (autor.nome) corpo = `Nova mensagem de ${autor.nome}`;
  return { titulo: 'Chat da mesa', corpo, assunto: 'chat', destino: 'chat' };
}
