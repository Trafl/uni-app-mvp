import { supabase } from '../../shared/supabase';
import { hojeEmBrasilia, horaCurta, quandoDaSessao } from '../../../supabase/functions/_shared/textosPush';

// A sessão marcada, no horário de Brasília (F18.1).

export type Sessao = {
  titulo: string;
  /** AAAA-MM-DD */
  data: string;
  /** HH:MM */
  hora: string;
};

const FUSO = 'America/Sao_Paulo';

/** "24/12, às 18h30", para dizer quando os jogadores foram avisados. */
export function carimbo(iso: string): string {
  return diaEHora(iso).replace(/^[^,]*, /, '');
}

/** "sábado, 26/12, às 14h", no meio da frase: quando o lembrete sai ou saiu (F18.2). */
export function diaEHora(iso: string): string {
  const quando = new Date(iso);
  const hora = new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(quando);
  const texto = quandoDaSessao(hojeEmBrasilia(quando), hora);
  return texto.charAt(0).toLowerCase() + texto.slice(1);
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
