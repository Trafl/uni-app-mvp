import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AnelRecurso } from './AnelRecurso';

const anel = (atual: number, maximo: number, de?: string) =>
  renderToStaticMarkup(<AnelRecurso recurso="estamina" rotulo="Estamina" de={de} atual={atual} maximo={maximo} />);

describe('AnelRecurso: frasco com líquido (F16.6)', () => {
  it.each([
    [0, 1050, 0],
    [525, 1050, 50],
    [1050, 1050, 100],
    [2000, 1050, 100],
    [0, 0, 0],
  ])('%i de %i enche até %i%%', (atual, maximo, nivel) => {
    const html = anel(atual, maximo);
    expect(html).toContain(`--nivel:${nivel}"`);
    expect(html).toContain(`>${nivel}%</span>`);
    expect(html).not.toContain('anel-recurso--alerta');
  });

  it('Estamina negativa: vazio e em alerta', () => {
    const html = anel(-120, 1050);
    expect(html).toContain('--nivel:0"');
    expect(html).toContain('anel-recurso--alerta');
  });

  it('o leitor de tela lê o mesmo de antes', () => {
    const html = anel(-120, 1050, 'Brasa');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="-120"');
    expect(html).toContain('aria-valuemin="-120"');
    expect(html).toContain('aria-valuemax="1050"');
    expect(html).toContain('aria-valuetext="-120 de 1.050 (0%)"');
    expect(html).toContain('aria-label="Estamina atual de Brasa"');
    expect(anel(420, 1050)).toContain('aria-label="Estamina atual"');
  });

  it('cada frasco usa o próprio recorte', () => {
    const html = renderToStaticMarkup(
      <>
        <AnelRecurso recurso="hp" rotulo="Vida" atual={1} maximo={2} />
        <AnelRecurso recurso="pm" rotulo="PM" atual={1} maximo={2} />
      </>,
    );
    const ids = Array.from(html.matchAll(/<clipPath id="([^"]+)"/g), (m) => m[1]);
    const usos = Array.from(html.matchAll(/clip-path="url\(#([^)]+)\)"/g), (m) => m[1]);
    expect(new Set(ids).size).toBe(2);
    expect(usos).toEqual(ids);
  });
});
