import { describe, expect, it } from 'vitest';
import type { PainelLayout } from '../widgets/registro';
import {
  criarSincronizador,
  type ArmazemLocal,
  type BancoLayout,
  type ItemFila,
  type RegistroLayout,
} from './sincronizarLayout';

const EMAIL = 'dona@exemplo.com';
const PC = 'pc-1';
const L: PainelLayout[] = [{ id: 'energia', ordem: 0, tamanho: 'L', recolhido: false }];
const chave = (r: { email: string; personagemId: string; aba: string }) => `${r.email}|${r.personagemId}|${r.aba}`;

function armazemMemoria(): ArmazemLocal & { cache: Map<string, RegistroLayout>; fila: Map<string, ItemFila> } {
  const cache = new Map<string, RegistroLayout>();
  const fila = new Map<string, ItemFila>();
  return {
    cache,
    fila,
    async lerCache(email, personagemId) {
      return [...cache.values()].filter((r) => r.email === email && r.personagemId === personagemId);
    },
    async gravarCache(r) {
      cache.set(chave(r), r);
    },
    async lerFila(email) {
      return [...fila.values()].filter((r) => r.email === email);
    },
    async enfileirar(r) {
      const item = { ...r, versao: (fila.get(chave(r))?.versao ?? 0) + 1 };
      fila.set(chave(r), item);
      return item;
    },
    async tirarDaFila(item) {
      if (fila.get(chave(item))?.versao === item.versao) fila.delete(chave(item));
    },
  };
}

function bancoMemoria() {
  const linhas = new Map<string, RegistroLayout>();
  let online = true;
  const banco: BancoLayout = {
    async ler(email, personagemId) {
      if (!online) throw new Error('offline');
      return [...linhas.values()]
        .filter((r) => r.email === email && r.personagemId === personagemId)
        .map((r) => ({ aba: r.aba, layout: r.layout }));
    },
    async gravar(r) {
      if (!online) throw new Error('offline');
      linhas.set(chave(r), r);
    },
    async apagar(c) {
      if (!online) throw new Error('offline');
      linhas.delete(chave(c));
    },
  };
  return { banco, linhas, ficarOffline: (v: boolean) => (online = !v) };
}

describe('sincronizador do layout', () => {
  it('grava no aparelho e no banco, e esvazia a fila', async () => {
    const local = armazemMemoria();
    const { banco, linhas } = bancoMemoria();
    const s = criarSincronizador(local, banco);
    expect(await s.gravar({ email: EMAIL, personagemId: PC, aba: 'resumo', layout: L })).toBe(true);
    expect(linhas.get(`${EMAIL}|${PC}|resumo`)?.layout).toEqual(L);
    expect(local.fila.size).toBe(0);
    expect(await s.carregarCache(EMAIL, PC)).toEqual({ resumo: L });
  });

  it('layout null (padrão) apaga a linha do banco', async () => {
    const local = armazemMemoria();
    const { banco, linhas } = bancoMemoria();
    const s = criarSincronizador(local, banco);
    await s.gravar({ email: EMAIL, personagemId: PC, aba: 'resumo', layout: L });
    await s.gravar({ email: EMAIL, personagemId: PC, aba: 'resumo', layout: null });
    expect(linhas.size).toBe(0);
  });

  it('sem rede, guarda na fila e envia quando a conexão volta', async () => {
    const local = armazemMemoria();
    const { banco, linhas, ficarOffline } = bancoMemoria();
    const s = criarSincronizador(local, banco);
    ficarOffline(true);
    expect(await s.gravar({ email: EMAIL, personagemId: PC, aba: 'itens', layout: L })).toBe(false);
    expect(local.fila.size).toBe(1);
    expect(await s.carregarCache(EMAIL, PC)).toEqual({ itens: L });
    expect(await s.carregarBanco(EMAIL, PC, ['itens'])).toBeNull();

    ficarOffline(false);
    expect(await s.enviarFila(EMAIL)).toBe(true);
    expect(linhas.get(`${EMAIL}|${PC}|itens`)?.layout).toEqual(L);
    expect(local.fila.size).toBe(0);
  });

  it('carregarBanco traz o layout de outro aparelho e volta ao padrão sem linha', async () => {
    const { banco, linhas } = bancoMemoria();
    // Outro aparelho gravou "resumo".
    linhas.set(`${EMAIL}|${PC}|resumo`, { email: EMAIL, personagemId: PC, aba: 'resumo', layout: L });
    const local = armazemMemoria();
    // Este aparelho tinha "itens" em cache, que outro aparelho já restaurou.
    local.cache.set(`${EMAIL}|${PC}|itens`, { email: EMAIL, personagemId: PC, aba: 'itens', layout: L });
    const s = criarSincronizador(local, banco);
    expect(await s.carregarBanco(EMAIL, PC, ['resumo', 'itens'])).toEqual({ resumo: L, itens: null });
    expect(await s.carregarCache(EMAIL, PC)).toEqual({ resumo: L, itens: null });
  });

  it('gravação pendente vence o banco ao carregar', async () => {
    const { banco, linhas, ficarOffline } = bancoMemoria();
    linhas.set(`${EMAIL}|${PC}|resumo`, { email: EMAIL, personagemId: PC, aba: 'resumo', layout: [] });
    const local = armazemMemoria();
    const s = criarSincronizador(local, banco);
    ficarOffline(true);
    await s.gravar({ email: EMAIL, personagemId: PC, aba: 'resumo', layout: L });
    // A fila não sai (o banco recusa gravar), mas a leitura funciona.
    banco.ler = async (email, personagemId) =>
      [...linhas.values()]
        .filter((r) => r.email === email && r.personagemId === personagemId)
        .map((r) => ({ aba: r.aba, layout: r.layout }));
    expect(await s.carregarBanco(EMAIL, PC, ['resumo'])).toEqual({});
  });

  it('não perde gravação mais nova feita durante o envio', async () => {
    const local = armazemMemoria();
    const { banco, linhas } = bancoMemoria();
    const s = criarSincronizador(local, banco);
    const L2: PainelLayout[] = [{ id: 'recursos', ordem: 0, tamanho: 'S', recolhido: true }];
    await Promise.all([
      s.gravar({ email: EMAIL, personagemId: PC, aba: 'resumo', layout: L }),
      s.gravar({ email: EMAIL, personagemId: PC, aba: 'resumo', layout: L2 }),
    ]);
    await s.enviarFila(EMAIL);
    expect(linhas.get(`${EMAIL}|${PC}|resumo`)?.layout).toEqual(L2);
    expect(local.fila.size).toBe(0);
  });
});
