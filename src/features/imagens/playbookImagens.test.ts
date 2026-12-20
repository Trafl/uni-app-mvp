import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// O playbook de imagens cita as cores do app: se um token mudar, o playbook
// precisa mudar junto.
describe('playbook de imagens', () => {
  const playbook = readFileSync('public/playbook-imagens.md', 'utf8');
  const tokens = readFileSync('src/ui/tokens.css', 'utf8').toUpperCase() + readFileSync('src/features/fichas/CabecalhoFicha.css', 'utf8').toUpperCase();

  it('a tabela de cores usa as cores do app', () => {
    const tabela = playbook.slice(playbook.indexOf('| Papel | Cor |'), playbook.indexOf('## 3.'));
    const cores = [...tabela.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0].toUpperCase());
    expect(cores.length).toBeGreaterThanOrEqual(12);
    expect(cores.filter((c) => !tokens.includes(c))).toEqual([]);
  });

  it('tem os modelos de pedido dos ícones e os tamanhos do app', () => {
    for (const trecho of ['### 6.1 Ícone de item', '### 6.2 Ícone do personagem', '128 × 128', '32 × 32', '### 3.1 O quadro do ícone'])
      expect(playbook).toContain(trecho);
  });

  it('não tem mais modelo de retrato', () => {
    expect(playbook).not.toMatch(/Pixel art portrait|retrato 1024/);
  });
});
