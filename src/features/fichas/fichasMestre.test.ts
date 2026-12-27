import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarSupabaseFalso, type SupabaseFalso } from '../../shared/testes/supabaseFalso';

const estado = vi.hoisted(() => ({ falso: null as unknown as SupabaseFalso }));

vi.mock('../../shared/supabase', () => ({
  supabase: {
    from: (tabela: string) => estado.falso.cliente.from(tabela),
    rpc: (nome: string, args?: unknown) => estado.falso.cliente.rpc(nome, args),
  },
}));

import {
  apagarPc,
  desarquivarPc,
  dividirFichasPorAtivo,
  itensNaFicha,
  itensVoltaram,
  listarFichasPc,
  marcarMortePc,
  type FichaPcResumo,
} from './fichasMestre';

beforeEach(() => {
  estado.falso = criarSupabaseFalso();
});

const fichas: FichaPcResumo[] = [
  { id: '1', nome: 'Ativo Um', ativo: true, donoEmail: 'a@x.com', itens: 0 },
  { id: '2', nome: 'Arquivado', ativo: false, donoEmail: 'b@x.com', itens: 2 },
  { id: '3', nome: 'Ativo Dois', ativo: true, donoEmail: 'c@x.com', itens: 1 },
];

describe('dividirFichasPorAtivo', () => {
  it('separa fichas ativas das arquivadas', () => {
    const { ativas, arquivadas } = dividirFichasPorAtivo(fichas);
    expect(ativas.map((f) => f.id)).toEqual(['1', '3']);
    expect(arquivadas.map((f) => f.id)).toEqual(['2']);
  });

  it('retorna listas vazias quando não há fichas', () => {
    const { ativas, arquivadas } = dividirFichasPorAtivo([]);
    expect(ativas).toEqual([]);
    expect(arquivadas).toEqual([]);
  });
});

describe('arquivo de PCs (F17.1)', () => {
  it('a lista traz quantos itens há em cada ficha', async () => {
    estado.falso.responder('personagens', {
      data: [
        { id: '1', nome: 'Um', ativo: true, dono_email: 'a@x.com', itens: [{ count: 3 }] },
        { id: '2', nome: 'Dois', ativo: false, dono_email: null, itens: [] },
      ],
    });
    await expect(listarFichasPc()).resolves.toEqual([
      { id: '1', nome: 'Um', ativo: true, donoEmail: 'a@x.com', itens: 3 },
      { id: '2', nome: 'Dois', ativo: false, donoEmail: '', itens: 0 },
    ]);
  });

  it('marcar a morte manda a decisão dos itens numa chamada só', async () => {
    estado.falso.responderRpc('marcar_morte_pc_com_itens', { data: 4 }, { data: 0 });
    await expect(marcarMortePc('pc-1', 'retirar')).resolves.toBe(4);
    await expect(marcarMortePc('pc-2')).resolves.toBe(0);
    expect(estado.falso.rpcs).toEqual([
      { nome: 'marcar_morte_pc_com_itens', args: { p_personagem: 'pc-1', p_itens: 'retirar' } },
      { nome: 'marcar_morte_pc_com_itens', args: { p_personagem: 'pc-2', p_itens: undefined } },
    ]);
  });

  it('desarquivar e apagar repassam a recusa do banco', async () => {
    estado.falso.responderRpc('desarquivar_pc', { error: new Error('já tem um PC ativo') });
    estado.falso.responderRpc('apagar_pc', { error: new Error('Só dá para apagar um PC arquivado') });
    await expect(desarquivarPc('pc-1')).rejects.toThrow('já tem um PC ativo');
    await expect(apagarPc('pc-1')).rejects.toThrow('Só dá para apagar');
  });

  it('textos de itens no singular e no plural', () => {
    expect([0, 1, 2].map(itensNaFicha)).toEqual(['Sem itens na ficha', '1 item na ficha', '2 itens na ficha']);
    expect([1, 2].map(itensVoltaram)).toEqual(['O item voltou ao armazém.', 'Os 2 itens voltaram ao armazém.']);
  });
});
