import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VinculoFicha } from './VinculoFicha';

describe('VinculoFicha (spec 5.14)', () => {
  it('mostra a quem está ligado, os corações e a nota', () => {
    const html = renderToStaticMarkup(<VinculoFicha dono="Trafal" afinidade={8} nota="Pacto de fogo" />);
    expect(html).toContain('Ligado a <strong>Trafal</strong>');
    expect(html).toContain('aria-label="Afinidade 8 de 10"');
    expect(html).toContain('Pacto de fogo');
  });

  it('vindo da ficha do dono, o nome é o caminho de volta', () => {
    const html = renderToStaticMarkup(<VinculoFicha dono="Trafal" afinidade={8} nota={null} onVoltar={() => {}} />);
    expect(html).toMatch(/<button[^>]*>Trafal<\/button>/);
  });

  it('sem nota nem afinidade, fica só o nome', () => {
    const html = renderToStaticMarkup(<VinculoFicha dono="Mirela" afinidade={null} nota={null} />);
    expect(html).not.toContain('Afinidade');
  });
});
