import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarSupabaseFalso, type SupabaseFalso } from '../../shared/testes/supabaseFalso';

const estado = vi.hoisted(() => ({ falso: null as unknown as SupabaseFalso }));

vi.mock('../../shared/supabase', () => ({
  supabase: {
    from: (tabela: string) => estado.falso.cliente.from(tabela),
    rpc: (nome: string, args?: unknown) => estado.falso.cliente.rpc(nome, args),
  },
}));

vi.mock('./imagensItem', () => ({
  buscarImagensItens: vi.fn(async (itens: { id: string; midia_id: string | null }[]) =>
    new Map(
      itens
        .filter((i) => i.midia_id)
        .map((i) => [i.id, { midiaId: i.midia_id!, nome: `Imagem de ${i.id}`, url: null }]),
    )),
}));

const gravarMaximos = vi.hoisted(() => vi.fn(async () => false));
vi.mock('../fichas/divisaoVinculo', () => ({ gravarMaximos }));

import {
  apagarItemDeVez,
  buscarItensArmazem,
  criarItem,
  definirAtivoItem,
  definirVisivelItem,
  devolverItem,
  entregarItem,
  gerarIdItem,
  listarPcsDestino,
  reivindicarItem,
  retirarItem,
  transferirItem,
} from './itens';

beforeEach(() => {
  estado.falso = criarSupabaseFalso();
});

describe('gerarIdItem', () => {
  it('gera IDs de 10 caracteres alfanuméricos, todos diferentes', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const id = gerarIdItem();
      expect(id).toMatch(/^[A-Za-z0-9]{10}$/);
      ids.add(id);
    }
    expect(ids.size).toBe(200);
  });
});

describe('criarItem', () => {
  it('equipamento leva dado e bônus e nasce na ficha informada', async () => {
    estado.falso.responder('itens', { data: { id: 'Abc123XYZ0' } });

    await expect(
      criarItem({ nome: 'Espada', categoria: 'equipamento', dadoArma: 'D6', bonus: '+2 FOR', personagemId: 'pc-1' }),
    ).resolves.toBe('Abc123XYZ0');

    const [insert] = estado.falso.consultas[0].chamadas;
    expect(insert.metodo).toBe('insert');
    const linha = insert.args[0] as Record<string, unknown>;
    expect(linha.id).toMatch(/^[A-Za-z0-9]{10}$/);
    expect(linha).toMatchObject({
      nome: 'Espada',
      descricao_md: '',
      categoria: 'equipamento',
      dado_arma: 'D6',
      bonus: '+2 FOR',
      personagem_id: 'pc-1',
    });
  });

  it('item comum ignora dado e bônus; sem ficha vai para o armazém', async () => {
    estado.falso.responder('itens', { data: { id: 'Abc123XYZ0' } });

    await criarItem({ nome: 'Corda', categoria: 'item', dadoArma: 'D8', bonus: '+1' });

    const linha = estado.falso.consultas[0].chamadas[0].args[0] as Record<string, unknown>;
    expect(linha).toMatchObject({ dado_arma: null, bonus: '', personagem_id: null });
  });

  it('repassa o erro do banco (RLS)', async () => {
    estado.falso.responder('itens', { error: new Error('row-level security') });
    await expect(criarItem({ nome: 'X', categoria: 'item' })).rejects.toThrow('row-level security');
  });
});

describe('operações de posse', () => {
  it('reivindicar tira espaços do ID e usa a RPC atômica', async () => {
    await reivindicarItem('  Abc123XYZ0 ', 'pc-1');
    expect(estado.falso.rpcs).toEqual([
      { nome: 'reivindicar_item', args: { p_item: 'Abc123XYZ0', p_personagem: 'pc-1' } },
    ]);
  });

  it('transferir, retirar e entregar chamam as RPCs com os parâmetros certos', async () => {
    await transferirItem('item-1', 'pc-2');
    await retirarItem('item-1');
    await entregarItem('item-1', 'npc-1');
    // Quem recebeu o item pode dividir o máximo com um familiar (F17.10).
    expect(gravarMaximos.mock.calls).toEqual([['pc-2'], ['npc-1']]);
    expect(estado.falso.rpcs).toEqual([
      { nome: 'transferir_item', args: { p_item: 'item-1', p_destino: 'pc-2' } },
      { nome: 'retirar_item', args: { p_item: 'item-1' } },
      { nome: 'entregar_item', args: { p_item: 'item-1', p_destino: 'npc-1' } },
    ]);
  });

  it('erro da RPC (destino inativo, sem permissão) chega a quem chamou', async () => {
    estado.falso.responderRpc('transferir_item', { error: new Error('PC de destino inativo') });
    await expect(transferirItem('item-1', 'pc-2')).rejects.toThrow('PC de destino inativo');
  });
});

describe('apagar', () => {
  it('o do jogador devolve ao armazém pela RPC e não apaga a linha', async () => {
    await devolverItem('item-1');
    expect(estado.falso.rpcs).toEqual([{ nome: 'devolver_item', args: { p_item: 'item-1' } }]);
    expect(estado.falso.consultas).toHaveLength(0);
  });

  it('recusa do banco chega a quem chamou', async () => {
    estado.falso.responderRpc('devolver_item', { error: new Error('Este item não está na sua ficha ativa') });
    await expect(devolverItem('item-1')).rejects.toThrow('Este item não está na sua ficha ativa');
  });

  it('o do mestre apaga de vez só o que está no armazém', async () => {
    estado.falso.responder('itens', { data: [{ id: 'item-1' }] });
    await apagarItemDeVez('item-1');
    expect(estado.falso.passos(estado.falso.consultas[0])).toEqual([
      ['delete'],
      ['eq', 'id', 'item-1'],
      ['is', 'personagem_id', null],
      ['select', 'id'],
    ]);
  });

  it('item que saiu do armazém nesse meio tempo vira erro', async () => {
    estado.falso.responder('itens', { data: [] });
    await expect(apagarItemDeVez('item-1')).rejects.toThrow('Este item não está mais no armazém.');
  });
});

describe('ativar e visibilidade', () => {
  it('ativar atualiza só o item pedido', async () => {
    estado.falso.responder('itens', { data: [{ id: 'item-1' }] });
    await definirAtivoItem('item-1', false);
    expect(estado.falso.passos(estado.falso.consultas[0])).toEqual([
      ['update', { ativo: false }],
      ['eq', 'id', 'item-1'],
      ['select', 'id'],
    ]);
  });

  it('nenhuma linha alterada (RLS filtrou) vira erro de permissão', async () => {
    estado.falso.responder('itens', { data: [] }, { data: [] });
    await expect(definirAtivoItem('item-1', true)).rejects.toThrow('Sem permissão para alterar este item.');
    await expect(definirVisivelItem('item-1', true)).rejects.toThrow('Sem permissão para alterar este item.');
  });
});

describe('listas', () => {
  it('destinos de transferência: só PCs ativos, sem o PC de origem', async () => {
    estado.falso.responder('personagens', { data: [{ id: 'pc-2', nome: 'Beto' }] });
    await expect(listarPcsDestino('pc-1')).resolves.toEqual([{ id: 'pc-2', nome: 'Beto' }]);
    expect(estado.falso.passos(estado.falso.consultas[0])).toEqual([
      ['select', 'id, nome'],
      ['eq', 'tipo', 'PC'],
      ['eq', 'ativo', true],
      ['order', 'nome'],
      ['neq', 'id', 'pc-1'],
    ]);
  });

  it('armazém lista itens sem dono, normaliza a categoria e junta a imagem', async () => {
    estado.falso.responder('itens', {
      data: [
        { id: 'item-1', nome: 'Elmo', categoria: 'equipamento', dado_arma: null, bonus: '', ativo: true, midia_id: 'm-1' },
        { id: 'item-2', nome: 'Pão', categoria: 'outra', dado_arma: null, bonus: '', ativo: true, midia_id: null },
      ],
    });

    const itens = await buscarItensArmazem();

    expect(estado.falso.passos(estado.falso.consultas[0])).toContainEqual(['is', 'personagem_id', null]);
    expect(itens.map((i) => [i.id, i.categoria, i.imagem?.midiaId ?? null])).toEqual([
      ['item-1', 'equipamento', 'm-1'],
      ['item-2', 'item', null],
    ]);
  });
});
