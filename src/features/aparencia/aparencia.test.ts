import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  APARENCIA_PADRAO,
  aplicarAparencia,
  lerAparenciaLocal,
  normalizarAparencia,
} from './aparencia';

// Sem DOM nos testes: <html> falso (só dataset) e localStorage em memória.
function raizFalsa() {
  return { dataset: {} as Record<string, string | undefined> } as unknown as HTMLElement;
}

describe('aparência (UI.9)', () => {
  beforeEach(() => {
    const guardado = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => guardado.get(k) ?? null,
        setItem: (k: string, v: string) => void guardado.set(k, v),
      },
    });
  });

  it('padrão é medieval sem modo sóbrio', () => {
    expect(normalizarAparencia(null)).toEqual({ era: 'medieval', modoSobrio: false });
    expect(lerAparenciaLocal()).toEqual(APARENCIA_PADRAO);
  });

  it('lê a linha do banco e recusa era fora da lista', () => {
    expect(normalizarAparencia({ era: 'cosmico', modo_sobrio: true })).toEqual({ era: 'cosmico', modoSobrio: true });
    expect(normalizarAparencia({ era: 'avancado', modo_sobrio: 'sim' })).toEqual(APARENCIA_PADRAO);
  });

  it('aplica a era e o modo sóbrio no <html> e guarda a cópia local', () => {
    const raiz = raizFalsa();
    aplicarAparencia({ era: 'cosmico', modoSobrio: true }, raiz);
    expect(raiz.dataset.era).toBe('cosmico');
    expect(raiz.dataset.sobrio).toBe('true');
    expect(lerAparenciaLocal()).toEqual({ era: 'cosmico', modoSobrio: true });

    aplicarAparencia({ era: 'medieval', modoSobrio: false }, raiz);
    expect(raiz.dataset.era).toBe('medieval');
    expect(raiz.dataset.sobrio).toBeUndefined();
  });

  it('sem armazenamento local, usa o padrão', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => { throw new Error('bloqueado'); },
        setItem: () => { throw new Error('bloqueado'); },
      },
    });
    expect(lerAparenciaLocal()).toEqual(APARENCIA_PADRAO);
    expect(() => aplicarAparencia({ era: 'cosmico', modoSobrio: false }, raizFalsa())).not.toThrow();
  });
});
