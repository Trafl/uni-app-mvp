import { supabase } from '../../shared/supabase';
import { horaCurta, quandoDaSessao } from '../../../supabase/functions/_shared/textosPush';

// A sessão marcada, no horário de Brasília (F18.1).

export type Sessao = {
  titulo: string;
  /** AAAA-MM-DD */
  data: string;
  /** HH:MM */
  hora: string;
};

const FUSO = 'America/Sao_Paulo';

/** O dia de hoje em Brasília, AAAA-MM-DD. */
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

/** Brasília é UTC-3 o ano todo: não há horário de verão desde 2019. */
export function instanteDaSessao(data: string, hora: string): number {
  return Date.parse(`${data}T${hora}:00-03:00`);
}

/** "24/12, às 18h30", para dizer quando os jogadores foram avisados. */
export function carimbo(iso: string): string {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${parte('day')}/${parte('month')}, às ${horaCurta(`${parte('hour')}:${parte('minute')}`)}`;
}

/** O texto do cartão; nulo quando o dia da sessão já acabou. */
export function textoDoCartao(sessao: Sessao, agora = new Date()): { quando: string; hoje: boolean } | null {
  const dia = hojeEmBrasilia(agora);
  if (sessao.data < dia) return null;
  const hoje = sessao.data === dia;
  return {
    hoje,
    quando: hoje ? `Hoje, às ${horaCurta(sessao.hora)}` : quandoDaSessao(sessao.data, sessao.hora),
  };
}

/** Por GET, para o cartão abrir também sem rede (src/sw.js guarda só leituras). */
export async function buscarProximaSessao(): Promise<Sessao | null> {
  const { data, error } = await supabase.rpc('proxima_sessao', undefined, { get: true });
  if (error) throw error;
  const sessao = data?.[0];
  return sessao ? { ...sessao, hora: sessao.hora.slice(0, 5) } : null;
}
