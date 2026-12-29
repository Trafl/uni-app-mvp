import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CartaoMaestria, CartaoPericia } from './CartaoHabilidade';
import { textoCurtoProximoNivel, type MaestriaFicha, type PericiaFicha } from './maestriasPericias';
import {
  chaveRascunhos,
  guardarRascunhos,
  juntarMudanca,
  lerRascunhos,
  limparRascunhos,
  semMudancas,
  tirarGravado,
} from './rascunhosHabilidades';

vi.mock('../../shared/supabase', () => ({ supabase: {} }));

const MAESTRIA: MaestriaFicha = {
  id: 'm1', personagem_id: 'p1', nome: 'Passo Cintilante', tipo: 'aprendizado', raridade: 'rara', nivel: 2,
  atributo: 'AGI', pontos: 60, acoes_extras: 0, efeito_md: '', ordem: 0, visivel_ao_jogador: false, criado_em: '',
};
const PERICIA: PericiaFicha = {
  id: 'x1', personagem_id: 'p1', nome: 'Escalada', nivel: null, atributo: null, efeito_md: '', custo: '', ordem: 0,
  visivel_ao_jogador: false, criado_em: '',
};
const maestria = (campos: Partial<MaestriaFicha> = {}, extras = {}) =>
  renderToStaticMarkup(<CartaoMaestria maestria={{ ...MAESTRIA, ...campos }} {...extras} />);
const pericia = (campos: Partial<PericiaFicha> = {}, extras = {}) =>
  renderToStaticMarkup(<CartaoPericia pericia={{ ...PERICIA, ...campos }} {...extras} />);

describe('card de maestria', () => {
  it('mostra nível, nome, atributo, raridade e o próximo nível', () => {
    const html = maestria();
    for (const texto of ['Passo Cintilante', 'AGI', 'Rara', 'Faltam 140 pontos para o nível 3']) expect(html).toContain(texto);
    expect(html).toMatch(/Nível<\/small> 2/);
  });

  it('só fala de ações extras quando há, e do efeito quando há', () => {
    expect(maestria()).not.toContain('por turno');
    expect(maestria()).not.toContain('cartao-habilidade__efeito');
    expect(maestria({ acoes_extras: 1 })).toContain('+1 ação por turno');
    expect(maestria({ acoes_extras: 2 })).toContain('+2 ações por turno');
    expect(maestria({ efeito_md: 'Corre' })).toContain('Corre');
  });

  it('quem só lê não vê o botão', () => {
    expect(maestria()).not.toContain('<button');
    expect(maestria({}, { onEditar: () => {} })).toContain('aria-label="Editar Passo Cintilante"');
  });

  it('avisa a mudança não salva', () => {
    expect(maestria()).not.toContain('Mudança não salva');
    expect(maestria({}, { naoSalva: true })).toContain('Mudança não salva');
  });
});

describe('card de perícia', () => {
  it('só com o nome, não mostra nível nem resumo', () => {
    const html = pericia();
    expect(html).toContain('Escalada');
    expect(html).not.toContain('Nível');
    expect(html).not.toContain('cartao-habilidade__resumo');
  });

  it('mostra nível, atributo e custo quando preenchidos', () => {
    const html = pericia({ nivel: 3, atributo: 'FOR', custo: '50 de Estamina' });
    expect(html).toMatch(/Nível<\/small> 3/);
    expect(html).toContain('FOR');
    expect(html).toContain('Custo: 50 de Estamina');
  });
});

it.each([
  ['reset', 1, 0, 'Sobe no próximo reset'],
  ['aprendizado', 5, 0, 'Nível máximo'],
  ['aprendizado', 1, 100, 'Pronta para o nível 2'],
  ['aprendizado', 1, 99, 'Falta 1 ponto para o nível 2'],
] as const)('próximo nível curto: %s, nível %i, %i pontos', (tipo, nivel, pontos, texto) => {
  expect(textoCurtoProximoNivel({ tipo, nivel, pontos })).toBe(texto);
});

describe('rascunhos', () => {
  const salvo = { nome: 'Corte', custo: '' };

  it('guarda só o que mudou e esquece o que voltou ao salvo', () => {
    const um = juntarMudanca({}, 'a', salvo, { nome: 'Corte duplo' });
    expect(um).toEqual({ a: { nome: 'Corte duplo' } });
    expect(juntarMudanca(um, 'a', salvo, { nome: 'Corte' })).toEqual({});
    expect(semMudancas(um, 'a')).toEqual({});
  });

  it('ao salvar, mantém o que foi digitado durante a gravação', () => {
    const gravado = { nome: 'Corte duplo', custo: '' };
    expect(tirarGravado({ a: { nome: 'Corte duplo' } }, 'a', gravado)).toEqual({});
    expect(tirarGravado({ a: { nome: 'Corte triplo' } }, 'a', gravado)).toEqual({ a: { nome: 'Corte triplo' } });
  });

  describe('na aba do navegador', () => {
    let dados: Record<string, string>;
    beforeEach(() => {
      // As chaves guardadas são propriedades do objeto, como no Storage de verdade.
      dados = {};
      const metodos = {
        getItem: (c: string) => dados[c] ?? null,
        setItem: (c: string, v: string) => { dados[c] = v; },
        removeItem: (c: string) => { delete dados[c]; },
      };
      const sessionStorage = new Proxy(metodos, { ownKeys: () => Object.keys(dados),
        getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
      vi.stubGlobal('window', { sessionStorage });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('guarda, lê, apaga o vazio e limpa ao sair', () => {
      const chave = chaveRascunhos('maestrias', 'p1');
      guardarRascunhos(chave, { a: { nome: 'X' } });
      expect(lerRascunhos(chave)).toEqual({ a: { nome: 'X' } });
      guardarRascunhos(chave, {});
      expect(dados).toEqual({});
      guardarRascunhos(chave, { a: { nome: 'X' } });
      dados.outra = '1';
      limparRascunhos();
      expect(dados).toEqual({ outra: '1' });
    });

    it('conteúdo estragado não derruba a ficha', () => {
      dados.x = '{quebrado';
      expect(lerRascunhos('x')).toEqual({});
    });
  });
});
