import { describe, expect, it } from 'vitest';
import { formatarEspacoUsado, LIMITE_STORAGE_BYTES } from './espacoStorage';

describe('formatarEspacoUsado', () => {
  it('mostra usado de 1 GB com percentual', () => {
    const texto = formatarEspacoUsado(512 * 1024 * 1024);
    expect(texto).toContain('512,0 MB');
    expect(texto).toContain('1 GB');
    expect(texto).toContain('50%');
  });

  it('limita o percentual em 100', () => {
    expect(formatarEspacoUsado(LIMITE_STORAGE_BYTES * 2)).toContain('100%');
  });
});
