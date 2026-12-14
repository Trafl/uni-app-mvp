import { describe, expect, it } from 'vitest';
import { gerarIdItem } from './itens';

describe('gerarIdItem', () => {
  it('gera IDs de 10 caracteres alfanuméricos, todos diferentes', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const id = gerarIdItem();
      expect(id).toMatch(/^[A-Za-z0-9]{10}$/);
      ids.add(id);
    }
    expect(ids.size).toBe(200);
  });
});
