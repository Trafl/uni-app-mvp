// Versão no ar: a data e o código do commit, gravados na hora de montar o app (vite.config.ts).
declare const __VERSAO_APP__: { data: string; codigo: string };

export const VERSAO_APP = __VERSAO_APP__;

/** "30/12/2026, 14h05", no horário de quem lê. */
export function dataDaVersao(iso: string, fuso?: string): string {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: fuso,
  }).formatToParts(new Date(iso));
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${parte('day')}/${parte('month')}/${parte('year')}, ${parte('hour')}h${parte('minute')}`;
}
