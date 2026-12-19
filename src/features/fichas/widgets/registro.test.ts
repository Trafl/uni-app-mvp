import { describe, expect, it } from 'vitest';
import { PIXEL_ARTE } from '../../../ui/pixelArte';
import { layoutPadraoSubAba, REGISTRO_PAINEIS, SUB_ABAS } from './registro';

// Spec de interface 5.2: doze painéis, com id estável, sub-aba e tamanho padrão.
const PAINEIS_SPEC = {
  recursos: ['resumo', 'M'],
  atributos: ['resumo', 'L'],
  passivos: ['resumo', 'M'],
  bonus: ['resumo', 'S'],
  energia: ['resumo', 'S'],
  caminhos: ['habilidades', 'M'],
  maestrias: ['habilidades', 'L'],
  pericias: ['habilidades', 'M'],
  itens: ['itens', 'L'],
  equipamentos: ['itens', 'L'],
  anotacoes: ['anotacoes', 'M'],
  versoes: ['versoes', 'M'],
} as const;

describe('registro de painéis', () => {
  it('tem os doze painéis da spec, com sub-aba e tamanho padrão', () => {
    const registro = Object.fromEntries(REGISTRO_PAINEIS.map((p) => [p.id, [p.subAba, p.tamanhoPadrao]]));
    expect(registro).toEqual(PAINEIS_SPEC);
  });

  it('Habilidades começa por maestrias', () => {
    expect(layoutPadraoSubAba('habilidades').map((p) => p.id)[0]).toBe('maestrias');
  });

  it('sub-abas usam ícone pixel existente, sem emoji', () => {
    for (const sub of SUB_ABAS) {
      expect(PIXEL_ARTE).toHaveProperty(sub.icone);
      expect(sub.icone).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});
