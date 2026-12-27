import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PilulaRaca } from './PilulaRaca';
import { LIMITE_RACA, normalizarRaca, semRacaRepetida } from './raca';

describe('PilulaRaca', () => {
  it('some quando a ficha não tem raça', () => {
    expect(renderToStaticMarkup(<PilulaRaca raca={null} />)).toBe('');
    expect(renderToStaticMarkup(<PilulaRaca raca="" />)).toBe('');
  });

  it('mostra o texto, com nome acessível', () => {
    const html = renderToStaticMarkup(<PilulaRaca raca="Meio-elfa" />);
    expect(html).toContain('visually-hidden">Raça </span>Meio-elfa');
  });
});

describe('normalizarRaca', () => {
  it('junta espaços e trata texto em branco como sem raça', () => {
    expect(normalizarRaca('  Povo   do\n Mar ')).toBe('Povo do Mar');
    expect(normalizarRaca('   ')).toBeNull();
    expect(normalizarRaca('')).toBeNull();
  });
});

describe('semRacaRepetida', () => {
  const idade = { chave: 'Idade', valor: '24' };

  it('sem raça no campo próprio, mantém o cabeçalho livre', () => {
    const campos = [{ chave: 'Raça', valor: 'Elfa' }, idade];
    expect(semRacaRepetida(campos, null)).toEqual(campos);
    expect(semRacaRepetida(campos, undefined)).toEqual(campos);
  });

  it.each(['Raça', 'raca', ' RAÇA: ', 'Raças', 'Raça'.normalize('NFD')])('tira o campo "%s" repetido', (chave) => {
    expect(semRacaRepetida([{ chave, valor: 'Elfa' }, idade], 'Meio-elfa')).toEqual([idade]);
  });

  it('mantém o texto longo e os campos que só lembram raça', () => {
    const campos = [
      { chave: 'Raça', valor: 'a'.repeat(LIMITE_RACA + 1) },
      { chave: 'Raça do pai', valor: 'Humano' },
    ];
    expect(semRacaRepetida(campos, 'Elfa')).toEqual(campos);
  });
});
