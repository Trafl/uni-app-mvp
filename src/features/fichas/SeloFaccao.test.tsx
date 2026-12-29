import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SeloFaccao } from './SeloFaccao';

describe('SeloFaccao', () => {
  it('não mostra selo quando a ficha não tem ascensão', () => {
    expect(renderToStaticMarkup(<SeloFaccao faccao={null} />)).toBe('');
  });

  it('não mostra selo para valor fora da lista fechada', () => {
    expect(renderToStaticMarkup(<SeloFaccao faccao="neutro" />)).toBe('');
    expect(renderToStaticMarkup(<SeloFaccao faccao="" />)).toBe('');
  });

  it('mostra o selo Solar no tom do Sol', () => {
    const html = renderToStaticMarkup(<SeloFaccao faccao="solar" />);
    expect(html).toContain('cabecalho-ficha__faccao--solar');
    expect(html).toContain('Solar');
    expect(html).toContain('icone-pixel--sol');
    expect(html).not.toContain('Lunar');
  });

  it('mostra o selo Lunar no tom da Lua', () => {
    const html = renderToStaticMarkup(<SeloFaccao faccao="lunar" />);
    expect(html).toContain('cabecalho-ficha__faccao--lunar');
    expect(html).toContain('Lunar');
    expect(html).toContain('icone-pixel--lua');
  });

  it('dá nome acessível com a palavra Ascensão', () => {
    const html = renderToStaticMarkup(<SeloFaccao faccao="lunar" />);
    expect(html).toContain('visually-hidden">Ascensão </span>');
  });
});
