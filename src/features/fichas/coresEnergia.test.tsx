import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { contraste } from '../../ui/contraste';
import { TOKENS_COR } from '../../ui/tokens';
import {
  ATALHOS_CORES,
  CONTRASTE_MINIMO,
  clarearParaDesenho,
  gravarCores,
  lerCores,
  mesmasCores,
  partesClareadas,
  variaveisGalaxia,
  type CoresEnergia,
} from './coresEnergia';
import { CoresEnergiaCampos } from './CoresEnergiaCampos';
import { OrbitasEnergia } from './OrbitasEnergia';

const FUNDO = TOKENS_COR['noite-900'];
const CORES: CoresEnergia = { nucleo: '#E5486B', bracos: '#8B6CFF', brilho: '#FFD27A' };
const matiz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (max === min) return null;
  const h = max === r ? (g - b) / (max - min) : max === g ? 2 + (b - r) / (max - min) : 4 + (r - g) / (max - min);
  return (h * 60 + 360) % 360;
};

describe('variaveisGalaxia', () => {
  it('três cores viram as sete variáveis da galáxia', () => {
    expect(variaveisGalaxia(CORES)).toEqual({
      '--galaxia-centro': '#f5b6c4',
      '--galaxia-meio': '#E5486B',
      '--galaxia-borda': '#8B6CFF',
      '--galaxia-ponta': '#bfaeff',
      '--galaxia-halo': '#FFD27A',
      '--galaxia-estrela-b': '#ffe6b6',
      '--galaxia-estrela-c': '#FFD27A',
    });
  });

  it('nenhuma escolha deixa a galáxia invisível', () => {
    const canal = ['00', '01', '10', '33', '66', '99', 'cc', 'ff'];
    for (const r of canal) for (const g of canal) for (const b of canal) {
      const cor = `#${r}${g}${b}`;
      const variaveis = Object.values(variaveisGalaxia({ nucleo: cor, bracos: cor, brilho: cor })) as string[];
      for (const v of variaveis) {
        expect(v, cor).toMatch(/^#[0-9a-f]{6}$/i);
        expect(contraste(v, FUNDO), `${cor} virou ${v}`).toBeGreaterThanOrEqual(CONTRASTE_MINIMO);
      }
    }
  });
});

describe('clarearParaDesenho', () => {
  it('cor que já aparece volta igual, inclusive as dos atalhos', () => {
    expect(clarearParaDesenho('#E5486B')).toBe('#E5486B');
    for (const { cores } of ATALHOS_CORES) expect(partesClareadas(cores)).toEqual([]);
  });

  it('cor escura sobe só até aparecer, sem trocar o tom', () => {
    for (const cor of ['#300000', '#003300', '#000066', '#0000ff', '#3a1a5e']) {
      const clara = clarearParaDesenho(cor);
      expect(clara).not.toBe(cor);
      expect(contraste(clara, FUNDO), cor).toBeLessThan(CONTRASTE_MINIMO + 0.4);
      const giro = Math.abs(matiz(clara)! - matiz(cor)!);
      expect(Math.min(giro, 360 - giro), `${cor} virou ${clara}`).toBeLessThan(8);
    }
  });

  it('preto vira cinza, sem ganhar cor', () => {
    expect(matiz(clarearParaDesenho('#000000'))).toBeNull();
  });
});

describe('leitura e gravação', () => {
  it('campos vazios, ou banco sem as colunas, são o padrão', () => {
    expect(lerCores({ cor_nucleo: null, cor_bracos: null, cor_brilho: null })).toBeNull();
    expect(lerCores({})).toBeNull();
    expect(gravarCores(null)).toEqual({ cor_nucleo: null, cor_bracos: null, cor_brilho: null });
  });

  it('o código guardado é o escolhido, mesmo escuro', () => {
    const escuras = { nucleo: '#000000', bracos: '#000066', brilho: '#300000' };
    expect(gravarCores(escuras)).toEqual({ cor_nucleo: '#000000', cor_bracos: '#000066', cor_brilho: '#300000' });
    expect(lerCores(gravarCores(escuras))).toEqual(escuras);
  });

  it('só uma cor gravada: as outras usam a de hoje', () => {
    expect(lerCores({ cor_nucleo: '#E5486B', cor_bracos: null, cor_brilho: null })).toEqual({
      nucleo: '#E5486B', bracos: TOKENS_COR['lua-500'], brilho: TOKENS_COR['lua-300'],
    });
  });

  it('compara sem ligar para maiúsculas', () => {
    expect(mesmasCores(CORES, { ...CORES, nucleo: '#e5486b' })).toBe(true);
    expect(mesmasCores(CORES, { ...CORES, nucleo: '#e5486c' })).toBe(false);
    expect(mesmasCores(CORES, null)).toBe(false);
    expect(mesmasCores(null, null)).toBe(true);
  });
});

describe('OrbitasEnergia com cores próprias', () => {
  const html = (cores: CoresEnergia | null | undefined, polaridade = '') =>
    renderToStaticMarkup(
      <OrbitasEnergia nivel={3} categoria="S" energia={{ teto: 300, excedente: 60, bonus: 4 }} polaridade={polaridade} cores={cores} />,
    );
  const estilo = (h: string) => /<svg[^>]*style="([^"]*)"/.exec(h)?.[1];

  it('sem cores, o desenho é o de hoje', () => {
    expect(html(null)).toBe(html(undefined));
    expect(estilo(html(null))).toBeUndefined();
    expect(html(null)).not.toContain('data-cores');
  });

  it('a polaridade inverte o giro e não muda a cor', () => {
    const [positiva, negativa] = [html(CORES, 'Positiva'), html(CORES, 'negativa')];
    expect(positiva).toContain('orbitas-energia__grafico--positiva');
    expect(negativa).toContain('orbitas-energia__grafico--negativa');
    expect(estilo(positiva)).toContain('--galaxia-meio:#E5486B');
    expect(estilo(positiva)).toBe(estilo(negativa));
  });

  it('cores diferentes dão galáxias diferentes; o texto acessível não muda', () => {
    expect(estilo(html(CORES))).not.toBe(estilo(html(ATALHOS_CORES[3].cores)));
    expect(html(CORES)).toContain('aria-label="Nível energético 3 de 5, categoria S"');
  });
});

describe('CoresEnergiaCampos', () => {
  const html = (cores: CoresEnergia | null, mais = {}) =>
    renderToStaticMarkup(
      <CoresEnergiaCampos cores={cores} partida={CORES} semGalaxia={false} pendente={false} onMudar={() => {}} {...mais} />,
    );

  it('avisa quais cores o desenho clareia', () => {
    expect(html(CORES)).not.toContain('escura');
    expect(html({ ...CORES, bracos: '#000033' })).toContain('A cor dos braços é escura demais');
    expect(html({ nucleo: '#000000', bracos: '#000033', brilho: '#FFD27A' })).toContain(
      'As cores do núcleo e dos braços são escuras demais',
    );
  });

  it('diz quando falta salvar e quando a categoria ainda não tem galáxia', () => {
    expect(html(null)).not.toContain('Prévia');
    expect(html(CORES, { pendente: true })).toContain('Prévia');
    expect(html(CORES, { semGalaxia: true })).toContain('Na categoria D');
  });
});
