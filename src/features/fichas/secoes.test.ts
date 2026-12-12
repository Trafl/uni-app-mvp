import { describe, expect, it } from 'vitest';
import { mensagemConfirmacaoApagarSecao } from './secoes';

describe('seções da ficha', () => {
  it('monta confirmação de exclusão com a contagem correta de entradas', () => {
    expect(mensagemConfirmacaoApagarSecao('Tatuagens', 0)).toBe('Apagar a seção Tatuagens e suas 0 entradas?');
    expect(mensagemConfirmacaoApagarSecao('Livros', 1)).toBe('Apagar a seção Livros e suas 1 entrada?');
    expect(mensagemConfirmacaoApagarSecao('Selos', 5)).toBe('Apagar a seção Selos e suas 5 entradas?');
  });
});
