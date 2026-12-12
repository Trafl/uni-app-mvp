import { describe, expect, it } from 'vitest';
import { lerCamposEntrada, validarCamposEntrada } from './camposEntrada';

describe('campos de entrada', () => {
  it('lê e valida campos opcionais de chave e valor', () => {
    const campos = lerCamposEntrada([{ chave: 'Origem', valor: 'Aldeia' }]);

    expect(campos).toEqual([{ chave: 'Origem', valor: 'Aldeia' }]);
    expect(validarCamposEntrada(campos)).toEqual(campos);
  });

  it('recusa estrutura JSON inválida e chave vazia', () => {
    expect(() => lerCamposEntrada({ chave: 'Origem' })).toThrow('precisam ser uma lista');
    expect(() => validarCamposEntrada([{ chave: ' ', valor: 'Aldeia' }])).toThrow('Informe a chave');
  });
});
