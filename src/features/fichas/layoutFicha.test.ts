import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  TEMPO_TRAVA_MS,
  criarTravaAutomatica,
  layoutInicial,
  reducerLayout,
  vizinho,
} from './layoutFicha';

const ids = (estado: ReturnType<typeof layoutInicial>, subAba: 'resumo' | 'habilidades') =>
  estado[subAba].map((p) => p.id);

describe('reducerLayout', () => {
  it('começa no padrão do registro', () => {
    const estado = layoutInicial();
    expect(ids(estado, 'resumo')).toEqual(['recursos', 'atributos', 'passivos', 'bonus', 'energia']);
    expect(ids(estado, 'habilidades')).toEqual(['maestrias', 'pericias', 'caminhos']);
  });

  it('move para baixo e para cima e renumera a ordem', () => {
    let estado = layoutInicial();
    estado = reducerLayout(estado, { tipo: 'mover', subAba: 'resumo', ativo: 'recursos', sobre: 'passivos' });
    expect(ids(estado, 'resumo')).toEqual(['atributos', 'passivos', 'recursos', 'bonus', 'energia']);
    estado = reducerLayout(estado, { tipo: 'mover', subAba: 'resumo', ativo: 'energia', sobre: 'atributos' });
    expect(ids(estado, 'resumo')).toEqual(['energia', 'atributos', 'passivos', 'recursos', 'bonus']);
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
