import { describe, expect, it } from 'vitest';
import { interpretarPapel } from './papel';

describe('interpretarPapel', () => {
  it('aceita mestre e jogador', () => {
    expect(interpretarPapel('mestre')).toBe('mestre');
    expect(interpretarPapel('jogador')).toBe('jogador');
  });

  it('recusa qualquer outro valor', () => {
    expect(interpretarPapel('admin')).toBeNull();
    expect(interpretarPapel(undefined)).toBeNull();
    expect(interpretarPapel(null)).toBeNull();
  });
});
