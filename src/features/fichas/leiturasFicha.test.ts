import { describe, expect, it, vi } from 'vitest';
import { compartilharLeitura, descartarLeiturasFicha } from './leiturasFicha';

function adiada<T>() {
  let resolver!: (v: T) => void;
  let rejeitar!: (e: unknown) => void;
  const promessa = new Promise<T>((res, rej) => {
    resolver = res;
    rejeitar = rej;
  });
  return { promessa, resolver, rejeitar };
}

describe('compartilharLeitura', () => {
  it('pedidos simultâneos da mesma chave fazem uma busca só', async () => {
    const d = adiada<number>();
    const buscar = vi.fn(() => d.promessa);
    const a = compartilharLeitura('x:1', buscar);
    const b = compartilharLeitura('x:1', buscar);
    d.resolver(7);
    expect(await a).toBe(7);
    expect(await b).toBe(7);
    expect(buscar).toHaveBeenCalledTimes(1);
  });

  it('chaves diferentes buscam separado', async () => {
    const buscar = vi.fn(async () => 1);
    await Promise.all([compartilharLeitura('x:1', buscar), compartilharLeitura('x:2', buscar)]);
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it('não guarda cache: depois da resposta, busca de novo', async () => {
    const buscar = vi.fn(async () => 1);
    await compartilharLeitura('y:1', buscar);
    await compartilharLeitura('y:1', buscar);
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it('erro chega a todos e não fica preso', async () => {
    const d = adiada<number>();
    const a = compartilharLeitura('z:1', () => d.promessa);
    const b = compartilharLeitura('z:1', () => d.promessa);
    d.rejeitar(new Error('falhou'));
    await expect(a).rejects.toThrow('falhou');
    await expect(b).rejects.toThrow('falhou');
    await expect(compartilharLeitura('z:1', async () => 2)).resolves.toBe(2);
  });

  it('depois de uma gravação, quem pede não recebe a leitura antiga', async () => {
    const antiga = adiada<string>();
    const a = compartilharLeitura('w:1', () => antiga.promessa);
    descartarLeiturasFicha();
    const nova = vi.fn(async () => 'novo');
    const b = compartilharLeitura('w:1', nova);
    // A leitura antiga termina depois e não apaga a nova do mapa.
    antiga.resolver('velho');
    expect(await a).toBe('velho');
    expect(await b).toBe('novo');
    expect(nova).toHaveBeenCalledTimes(1);
  });
});
