import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  TEMPO_TRAVA_MS,
  criarTravaAutomatica,
  ehLayoutPadrao,
  mesclarComRegistro,
  layoutInicial,
  reducerLayout,
  temArranjoPadrao,
  vizinho,
} from './layoutFicha';

const ids = (estado: ReturnType<typeof layoutInicial>, subAba: 'resumo' | 'habilidades') =>
  estado[subAba].map((p) => p.id);

describe('reducerLayout', () => {
  it('começa no padrão do registro', () => {
    const estado = layoutInicial();
    expect(ids(estado, 'resumo')).toEqual(['recursos', 'passivos', 'bonus', 'atributos', 'energia']);
    expect(ids(estado, 'habilidades')).toEqual(['maestrias', 'pericias', 'caminhos']);
  });

  it('move para baixo e para cima e renumera a ordem', () => {
    let estado = layoutInicial();
    estado = reducerLayout(estado, { tipo: 'mover', subAba: 'resumo', ativo: 'recursos', sobre: 'passivos' });
    expect(ids(estado, 'resumo')).toEqual(['passivos', 'recursos', 'bonus', 'atributos', 'energia']);
    estado = reducerLayout(estado, { tipo: 'mover', subAba: 'resumo', ativo: 'energia', sobre: 'passivos' });
    expect(ids(estado, 'resumo')).toEqual(['energia', 'passivos', 'recursos', 'bonus', 'atributos']);
    expect(estado.resumo.map((p) => p.ordem)).toEqual([0, 1, 2, 3, 4]);
  });

  it('não mexe em outra sub-aba', () => {
    const inicial = layoutInicial();
    const estado = reducerLayout(inicial, { tipo: 'mover', subAba: 'resumo', ativo: 'recursos', sobre: 'energia' });
    expect(estado.habilidades).toBe(inicial.habilidades);
  });

  it('ignora id desconhecido, mover sobre si mesmo e mudança sem efeito', () => {
    const inicial = layoutInicial();
    expect(reducerLayout(inicial, { tipo: 'mover', subAba: 'resumo', ativo: 'x', sobre: 'bonus' })).toBe(inicial);
    expect(reducerLayout(inicial, { tipo: 'mover', subAba: 'resumo', ativo: 'bonus', sobre: 'bonus' })).toBe(inicial);
    expect(reducerLayout(inicial, { tipo: 'redimensionar', subAba: 'resumo', id: 'bonus', tamanho: 'S' })).toBe(inicial);
    expect(reducerLayout(inicial, { tipo: 'definirRecolhido', subAba: 'resumo', id: 'x', recolhido: true })).toBe(inicial);
  });

  it('redimensiona e recolhe um painel', () => {
    let estado = layoutInicial();
    estado = reducerLayout(estado, { tipo: 'redimensionar', subAba: 'resumo', id: 'bonus', tamanho: 'L' });
    estado = reducerLayout(estado, { tipo: 'definirRecolhido', subAba: 'resumo', id: 'passivos', recolhido: true });
    expect(estado.resumo.find((p) => p.id === 'bonus')?.tamanho).toBe('L');
    expect(estado.resumo.find((p) => p.id === 'passivos')?.recolhido).toBe(true);
  });

  it('recolhe e expande todos os painéis da sub-aba', () => {
    let estado = reducerLayout(layoutInicial(), { tipo: 'definirTodosRecolhidos', subAba: 'resumo', recolhido: true });
    expect(estado.resumo.every((p) => p.recolhido)).toBe(true);
    estado = reducerLayout(estado, { tipo: 'definirTodosRecolhidos', subAba: 'resumo', recolhido: false });
    expect(estado.resumo.every((p) => !p.recolhido)).toBe(true);
  });

  it('arranjo do modelo só na ordem e nos tamanhos padrão, com painéis recolhidos ou não', () => {
    const inicial = layoutInicial();
    expect(temArranjoPadrao('resumo', inicial.resumo)).toBe(true);
    const recolhido = reducerLayout(inicial, { tipo: 'definirRecolhido', subAba: 'resumo', id: 'bonus', recolhido: true });
    expect(temArranjoPadrao('resumo', recolhido.resumo)).toBe(true);
    const movido = reducerLayout(inicial, { tipo: 'mover', subAba: 'resumo', ativo: 'energia', sobre: 'recursos' });
    expect(temArranjoPadrao('resumo', movido.resumo)).toBe(false);
    const maior = reducerLayout(inicial, { tipo: 'redimensionar', subAba: 'resumo', id: 'bonus', tamanho: 'M' });
    expect(temArranjoPadrao('resumo', maior.resumo)).toBe(false);
  });

  it('restaura o padrão só da sub-aba pedida', () => {
    let estado = layoutInicial();
    estado = reducerLayout(estado, { tipo: 'mover', subAba: 'resumo', ativo: 'recursos', sobre: 'energia' });
    estado = reducerLayout(estado, { tipo: 'redimensionar', subAba: 'resumo', id: 'bonus', tamanho: 'L' });
    estado = reducerLayout(estado, { tipo: 'mover', subAba: 'habilidades', ativo: 'caminhos', sobre: 'maestrias' });
    estado = reducerLayout(estado, { tipo: 'restaurarPadrao', subAba: 'resumo' });
    expect(estado.resumo).toEqual(layoutInicial().resumo);
    expect(ids(estado, 'habilidades')).toEqual(['caminhos', 'maestrias', 'pericias']);
  });
});

describe('vizinho', () => {
  const lista = ['a', 'b', 'c'];
  it('acha o painel de cima e o de baixo', () => {
    expect(vizinho(lista, 'b', 'cima')).toBe('a');
    expect(vizinho(lista, 'b', 'baixo')).toBe('c');
  });
  it('não passa das pontas', () => {
    expect(vizinho(lista, 'a', 'cima')).toBeNull();
    expect(vizinho(lista, 'c', 'baixo')).toBeNull();
    expect(vizinho(lista, 'x', 'baixo')).toBeNull();
  });
});

describe('criarTravaAutomatica', () => {
  afterEach(() => vi.useRealTimers());

  it('trava após 5 minutos sem interação', () => {
    vi.useFakeTimers();
    const travar = vi.fn();
    const trava = criarTravaAutomatica(travar);
    trava.interagiu();
    vi.advanceTimersByTime(TEMPO_TRAVA_MS - 1);
    expect(travar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(travar).toHaveBeenCalledTimes(1);
  });

  it('cada interação reinicia a contagem', () => {
    vi.useFakeTimers();
    const travar = vi.fn();
    const trava = criarTravaAutomatica(travar);
    trava.interagiu();
    vi.advanceTimersByTime(TEMPO_TRAVA_MS - 1000);
    trava.interagiu();
    vi.advanceTimersByTime(TEMPO_TRAVA_MS - 1000);
    expect(travar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(travar).toHaveBeenCalledTimes(1);
  });

  it('parar cancela sem travar', () => {
    vi.useFakeTimers();
    const travar = vi.fn();
    const trava = criarTravaAutomatica(travar);
    trava.interagiu();
    trava.parar();
    vi.advanceTimersByTime(TEMPO_TRAVA_MS * 2);
    expect(travar).not.toHaveBeenCalled();
  });
});

describe('mesclarComRegistro (UI.6)', () => {
  it('ignora id desconhecido e põe painel novo no fim com o tamanho padrão', () => {
    const lista = mesclarComRegistro('resumo', [
      { id: 'energia', ordem: 0, tamanho: 'S', recolhido: true },
      { id: 'painel-que-saiu', ordem: 1, tamanho: 'L', recolhido: false },
      { id: 'recursos', ordem: 2, tamanho: 'M', recolhido: false },
    ]);
    expect(lista.map((p) => p.id)).toEqual(['energia', 'recursos', 'passivos', 'bonus', 'atributos']);
    expect(lista.map((p) => p.ordem)).toEqual([0, 1, 2, 3, 4]);
    expect(lista[0]).toMatchObject({ tamanho: 'S', recolhido: true });
    const padrao = layoutInicial().resumo;
    expect(lista.slice(2)).toEqual(padrao.filter((p) => !['energia', 'recursos'].includes(p.id)).map((p, i) => ({ ...p, ordem: i + 2 })));
  });

  it('descarta entrada malformada, repetida ou com tamanho inválido', () => {
    const lista = mesclarComRegistro('habilidades', [
      null,
      'texto',
      { id: 'caminhos', ordem: 0, tamanho: 'XL', recolhido: 'sim' },
      { id: 'caminhos', ordem: 1, tamanho: 'S', recolhido: true },
    ]);
    expect(lista.map((p) => p.id)).toEqual(['caminhos', 'maestrias', 'pericias']);
    const caminhosPadrao = layoutInicial().habilidades.find((p) => p.id === 'caminhos')!;
    expect(lista[0]).toMatchObject({ tamanho: caminhosPadrao.tamanho, recolhido: false });
  });

  it('não lista vira padrão; padrão é reconhecido', () => {
    expect(mesclarComRegistro('resumo', { x: 1 })).toEqual(layoutInicial().resumo);
    expect(ehLayoutPadrao('resumo', layoutInicial().resumo)).toBe(true);
    const movido = reducerLayout(layoutInicial(), { tipo: 'mover', subAba: 'resumo', ativo: 'bonus', sobre: 'recursos' });
    expect(ehLayoutPadrao('resumo', movido.resumo)).toBe(false);
  });

  it('ação carregar troca só a sub-aba informada', () => {
    const inicial = layoutInicial();
    const estado = reducerLayout(inicial, {
      tipo: 'carregar',
      layouts: { itens: [{ id: inicial.itens.at(-1)!.id, ordem: 0, tamanho: 'S', recolhido: false }] },
    });
    expect(estado.resumo).toBe(inicial.resumo);
    expect(estado.itens[0].id).toBe(inicial.itens.at(-1)!.id);
    expect(reducerLayout(inicial, { tipo: 'carregar', layouts: { resumo: null } })).toBe(inicial);
  });
});
