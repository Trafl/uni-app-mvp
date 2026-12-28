import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EnergiaNpc } from './BlocosNpcLeitura';
import type { FichaSistema, VisaoCalculo } from './calculo';

// A energia na leitura da ficha (F17.10): a galáxia é só do familiar.
const sistema = {
  nivel_energetico: 3,
  categoria_energia: 'S',
  pontos_refinamento: 12,
  polaridade: 'Positiva',
  cor_nucleo: '#00ff00',
  cor_bracos: null,
  cor_brilho: null,
} as FichaSistema;
const visao = { energia: { teto: 3220, excedente: 100, bonus: 0 } } as VisaoCalculo;
const desenhar = (campos: Partial<FichaSistema>, comGalaxia?: boolean) =>
  renderToStaticMarkup(
    <EnergiaNpc sistema={{ ...sistema, ...campos }} visao={visao} caminhos={[]} comGalaxia={comGalaxia} />,
  );

describe('EnergiaNpc', () => {
  it('familiar: desenha a galáxia com as cores dele, sem repetir os números e sem campos', () => {
    const html = desenhar({}, true);
    expect(html).toContain('data-cores="proprias"');
    expect(html).toContain('--galaxia-meio:#00ff00');
    expect(html.match(/Teto de PM/g)).toHaveLength(1);
    expect(html.match(/Categoria/g)).toHaveLength(1);
    expect(html).toContain('Pontos de refinamento');
    expect(html).toContain('Positiva');
    expect(html).not.toMatch(/<(input|select|button)/);
  });

  it('familiar sem cores: a galáxia padrão', () => {
    const html = desenhar({ cor_nucleo: null }, true);
    expect(html).toContain('orbitas-energia__grafico');
    expect(html).not.toContain('data-cores');
  });

  it('NPC sem vínculo: só os números, como antes', () => {
    const html = desenhar({});
    expect(html).not.toContain('<svg');
    expect(html).toContain('Nível energético');
    expect(html).toContain('Teto de PM');
  });
});
