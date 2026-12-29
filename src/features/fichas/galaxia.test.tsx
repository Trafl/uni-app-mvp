import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { estagioGalaxia, planetaNovo, polaridadeGalaxia } from './galaxia';
import { OrbitasEnergia } from './OrbitasEnergia';

describe('estagioGalaxia', () => {
  it('D a S viram 0 a 4', () => {
    expect(['D', 'C', 'B', 'A', 'S'].map(estagioGalaxia)).toEqual([0, 1, 2, 3, 4]);
  });

  it('valor fora da lista vira 0', () => {
    expect(estagioGalaxia('E')).toBe(0);
    expect(estagioGalaxia('')).toBe(0);
    expect(estagioGalaxia('s')).toBe(0);
    expect(estagioGalaxia(null)).toBe(0);
  });
});

describe('polaridadeGalaxia', () => {
  it('lê o texto livre do campo', () => {
    expect(polaridadeGalaxia('Positiva')).toBe('positiva');
    expect(polaridadeGalaxia(' positivo ')).toBe('positiva');
    expect(polaridadeGalaxia('+')).toBe('positiva');
    expect(polaridadeGalaxia('NEGATIVA')).toBe('negativa');
    expect(polaridadeGalaxia('-')).toBe('negativa');
    expect(polaridadeGalaxia('\u2212')).toBe('negativa');
  });

  it('vazio ou outro texto fica sem polaridade', () => {
    expect(polaridadeGalaxia('')).toBe('neutra');
    expect(polaridadeGalaxia('neutra')).toBe('neutra');
    expect(polaridadeGalaxia(undefined)).toBe('neutra');
  });
});

describe('planetaNovo', () => {
  const novos = (antes: number, agora: number) => [0, 1, 2, 3, 4].filter((i) => planetaNovo(i, antes, agora));

  it('subir o nível marca só os planetas que entraram', () => {
    expect(novos(2, 3)).toEqual([2]);
    expect(novos(0, 2)).toEqual([0, 1]);
    expect(novos(2, 5)).toEqual([2, 3, 4]);
  });

  it('nível igual ou menor não marca nenhum', () => {
    expect(novos(3, 3)).toEqual([]);
    expect(novos(4, 1)).toEqual([]);
  });
});

const ENERGIA = { teto: 300, excedente: 60, bonus: 4 };

describe('OrbitasEnergia', () => {
  const html = (categoria: string, nivel = 3, polaridade = '') =>
    renderToStaticMarkup(<OrbitasEnergia nivel={nivel} categoria={categoria} energia={ENERGIA} polaridade={polaridade} />);

  it('categoria D não desenha galáxia', () => {
    const h = html('D');
    expect(h).toContain('data-estagio="0"');
    expect(h).not.toContain('orbitas-energia__galaxia');
  });

  it('categoria S desenha halo, braços e faíscas, tudo escondido do leitor de tela', () => {
    const h = html('S');
    expect(h).toContain('data-estagio="4"');
    expect(h).toContain('galaxia__halo');
    expect(h).toContain('galaxia__braco--pleno');
    expect(h).toContain('galaxia__faisca');
    expect(h).toMatch(/class="orbitas-energia__galaxia" aria-hidden="true"/);
  });

  it('o texto acessível não muda com a categoria nem com a polaridade', () => {
    expect(html('S', 3, 'Positiva')).toContain('aria-label="Nível energético 3 de 5, categoria S"');
    expect(html('D')).toContain('aria-label="Nível energético 3 de 5, categoria D"');
  });

  it('os planetas seguem o nível', () => {
    expect(html('S', 0).match(/orbitas-energia__planeta/g) ?? []).toHaveLength(0);
    expect(html('S', 5).match(/orbitas-energia__planeta/g) ?? []).toHaveLength(5);
  });

  it('cada planeta parte do ângulo de sempre, com o ritmo da sua órbita', () => {
    const h = html('D', 5);
    const planetas = [...h.matchAll(/orbitas-energia__volta orbitas-energia__ritmo--(\d)"><circle[^>]*cx="([^"]+)" cy="([^"]+)"/g)];
    expect(planetas.map((m) => m[1])).toEqual(['1', '2', '3', '4', '5']);
    const angulos = planetas.map((m) => Math.round((Math.atan2(+m[3] - 85, +m[2] - 85) * 180) / Math.PI + 360) % 360);
    expect(angulos).toEqual([200, 270, 0, 135, 315]);
  });

  it('só a órbita acesa tem o traço de luz', () => {
    expect(html('S', 0)).not.toContain('orbitas-energia__rastro');
    expect(html('S', 2).match(/orbitas-energia__rastro/g)).toHaveLength(2);
  });

  it('ao abrir a ficha nenhum planeta entra com brilho', () => {
    expect(html('S', 5)).not.toContain('planeta--novo');
  });

  it('a polaridade vira classe e atributo do desenho', () => {
    expect(html('A', 3, 'negativa')).toContain('orbitas-energia__grafico--negativa');
    expect(html('A', 3, 'Positiva')).toContain('data-polaridade="positiva"');
  });

  it('dois desenhos na tela não repetem ids de degradê', () => {
    const h = renderToStaticMarkup(
      <>
        <OrbitasEnergia nivel={1} categoria="S" energia={ENERGIA} />
        <OrbitasEnergia nivel={1} categoria="S" energia={ENERGIA} />
      </>,
    );
    const ids = [...h.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
