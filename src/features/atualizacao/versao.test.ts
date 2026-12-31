import { describe, expect, it } from 'vitest';
import { dataDaVersao, VERSAO_APP } from './versao';

describe('versão do app', () => {
  it('mostra a data e a hora no fuso de quem lê', () => {
    expect(dataDaVersao('2026-12-30T17:05:00.000Z', 'America/Sao_Paulo')).toBe('30/12/2026, 14h05');
    expect(dataDaVersao('2027-01-01T02:00:00.000Z', 'America/Sao_Paulo')).toBe('31/12/2026, 23h00');
  });

  it('é gravada ao montar o app', () => {
    expect(Number.isNaN(Date.parse(VERSAO_APP.data))).toBe(false);
    expect(VERSAO_APP.codigo).toMatch(/^([0-9a-f]{7}|local)$/);
  });
});
