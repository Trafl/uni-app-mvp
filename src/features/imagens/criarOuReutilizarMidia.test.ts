import { describe, expect, it } from 'vitest';
import {
  criarOuReutilizarMidia,
  type MidiaIdentificada,
} from '../../../supabase/functions/_shared/criarOuReutilizarMidia';

describe('criar ou reutilizar mídia pelo hash', () => {
  it('reutiliza o registro existente sem tentar criar outro', async () => {
    const existente = { id: 'id-existente', largura: 128, altura: 128 };
    const resultado = await criarOuReutilizarMidia(
      async () => existente,
      async () => {
        throw new Error('Não deve tentar criar uma mídia já existente.');
      },
    );

    expect(resultado).toEqual({ midia: existente, reutilizada: true });
  });

  it('mantém um único registro quando duas gravações disputam o mesmo hash', async () => {
    const registros = new Map<string, MidiaIdentificada>();
    let proximoId = 0;
    const buscar = async () => registros.get('hash-imagem') ?? null;
    const criar = async () => {
      await Promise.resolve();
      const existente = registros.get('hash-imagem');
      if (existente) return { tipo: 'duplicada' as const };

      const midia = { id: `id-${++proximoId}`, largura: 128, altura: 128 };
      registros.set('hash-imagem', midia);
      return { tipo: 'criada' as const, midia };
    };

    const resultados = await Promise.all([
      criarOuReutilizarMidia(buscar, criar),
      criarOuReutilizarMidia(buscar, criar),
    ]);

    expect(registros.size).toBe(1);
    expect(resultados[0].midia.id).toBe(resultados[1].midia.id);
    expect(resultados.some((resultado) => resultado.reutilizada)).toBe(true);
  });

  it('falha explicitamente se ocorrer conflito sem registro correspondente', async () => {
    await expect(criarOuReutilizarMidia(
      async () => null,
      async () => ({ tipo: 'duplicada' }),
    )).rejects.toThrow('O hash já existe, mas a mídia não foi encontrada.');
  });
});
