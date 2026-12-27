import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VinculoFicha } from './VinculoFicha';

describe('VinculoFicha (spec 5.14)', () => {
  it('mostra a quem está ligado, os corações e a nota', () => {
    const html = renderToStaticMarkup(<VinculoFicha dono="Trafal" afinidade={8} nota="Pacto de fogo" />);
    expect(html).toContain('Ligado a <strong>Trafal</strong>');
    expect(html).toContain('aria-label="Afinidade 8 de 10"');
    expect(html).toContain('Pacto de fogo');
    expect(html).toContain('<strong>+6%</strong> de dano em habilidade conjunta');
    expect(html).toContain('<strong>+8%</strong> nos multiplicadores');
  });

  it('vindo da ficha do dono, o nome é o caminho de volta', () => {
    const html = renderToStaticMarkup(<VinculoFicha dono="Trafal" afinidade={8} nota={null} onVoltar={() => {}} />);
    expect(html).toMatch(/<button[^>]*>Trafal<\/button>/);
  });

  it('com a afinidade 1, diz quando vem o primeiro bônus', () => {
    const html = renderToStaticMarkup(<VinculoFicha dono="Trafal" afinidade={1} nota={null} />);
    expect(html).toContain('ainda nenhum. O primeiro vem com a afinidade 2.');
  });

  it('sem nota nem afinidade, fica só o nome', () => {
    const html = renderToStaticMarkup(<VinculoFicha dono="Mirela" afinidade={null} nota={null} />);
    expect(html).not.toMatch(/afinidade/i);
  });
});
