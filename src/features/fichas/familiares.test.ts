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
  ajustarRecursoFamiliar,
  buscarVinculosDaFicha,
  estaAbaixoDe,
  listarFamiliaresMestre,
  opcoesDeDono,
  opcoesSemVinculo,
  type PersonagemDoVinculo,
} from './familiares';
import { listarNpcs } from './npcsMestre';
import { listarNpcsJogador } from './npcsJogador';
import { buscarRelacoesFicha } from './relacoes';

const p = (id: string, tipo: 'PC' | 'NPC', ativo = true): PersonagemDoVinculo => ({ id, nome: id, tipo, ativo });
// fagulha → brasa → trafal; kael (PC) → mirela.
const TODOS = [
  p('brasa', 'NPC'),
  p('dorn', 'PC', false),
  p('fagulha', 'NPC'),
  p('kael', 'PC'),
  p('mirela', 'NPC'),
  p('trafal', 'PC'),
];
const VINCULOS = new Map([
  ['fagulha', 'brasa'],
  ['brasa', 'trafal'],
  ['kael', 'mirela'],
]);
const LINHAS = [...VINCULOS].map(([personagem_id, vinculado_a_id], indice) => ({
  personagem_id,
  vinculado_a_id,
  divisao_ligada: indice === 0,
  divisao_porcentagem: 20 + indice,
  divisao_sentido: 'recebe',
  divisao_alvos: ['FOR'],
}));
const divisao = (indice: number) => ({
  ligada: indice === 0, porcentagem: 20 + indice, sentido: 'recebe', alvos: ['FOR'],
});
const ids = (opcoes: { id: string }[]) => opcoes.map((opcao) => opcao.id);

beforeEach(() => {
  estado.falso = criarSupabaseFalso();
});

describe('escolhas dos diálogos', () => {
  it('sem vínculo: só vivos, NPCs antes dos PCs', () => {
    expect(ids(opcoesSemVinculo(TODOS, VINCULOS))).toEqual(['mirela', 'trafal']);
  });

  it('dono: fora quem fecharia o círculo, o dono de hoje e os mortos', () => {
    expect(ids(opcoesDeDono(TODOS, VINCULOS, 'brasa'))).toEqual(['kael', 'mirela']);
    expect(ids(opcoesDeDono(TODOS, VINCULOS, 'trafal'))).toEqual(['kael', 'mirela']);
    expect(ids(opcoesDeDono(TODOS, VINCULOS))).toEqual(['brasa', 'fagulha', 'kael', 'mirela', 'trafal']);
  });

  it('o tipo mostrado: NPC ligado é Familiar, PC ligado continua PC', () => {
    const tipos = Object.fromEntries(opcoesDeDono(TODOS, VINCULOS).map((o) => [o.id, o.tipo]));
    expect(tipos).toMatchObject({ brasa: 'Familiar', kael: 'PC', mirela: 'NPC' });
  });

  it('sobe a cadeia e não trava num círculo', () => {
    expect(estaAbaixoDe('fagulha', 'trafal', VINCULOS)).toBe(true);
    expect(estaAbaixoDe('trafal', 'fagulha', VINCULOS)).toBe(false);
    expect(estaAbaixoDe('a', 'z', new Map([['a', 'b'], ['b', 'a']]))).toBe(false);
  });
});

describe('leituras', () => {
  it('ficha sem vínculo não faz outra consulta', async () => {
    estado.falso.responderRpc('vinculos_visiveis', { data: LINHAS });
    await expect(buscarVinculosDaFicha('dorn')).resolves.toEqual({ familiares: [], ligadoA: null });
    expect(estado.falso.consultas).toHaveLength(0);
  });

  it('separa os familiares de quem a ficha está ligada, cada um com a relação certa', async () => {
    estado.falso.responderRpc('vinculos_visiveis', { data: LINHAS });
    estado.falso.responder('personagens', { data: [p('fagulha', 'NPC'), p('trafal', 'PC')] });
    estado.falso.responder('relacoes', {
      data: [
        { personagem_id: 'trafal', alvo_id: 'brasa', afinidade: 8, nota_curta: 'Pacto' },
        { personagem_id: 'brasa', alvo_id: 'fagulha', afinidade: 10, nota_curta: null },
        { personagem_id: 'trafal', alvo_id: 'fagulha', afinidade: 1, nota_curta: 'comum' },
      ],
    });
    await expect(buscarVinculosDaFicha('brasa')).resolves.toEqual({
      familiares: [{ ...p('fagulha', 'NPC'), afinidade: 10, nota: null, divisao: divisao(0) }],
      ligadoA: { ...p('trafal', 'PC'), afinidade: 8, nota: 'Pacto', divisao: divisao(1) },
    });
  });

  it('sem poder ler a relação, o vínculo vem sem nota nem afinidade', async () => {
    estado.falso.responderRpc('vinculos_visiveis', { data: LINHAS });
    estado.falso.responder('personagens', { data: [p('mirela', 'NPC')] });
    estado.falso.responder('relacoes', { data: [] });
    const { ligadoA } = await buscarVinculosDaFicha('kael');
    expect(ligadoA).toEqual({ ...p('mirela', 'NPC'), afinidade: null, nota: null, divisao: divisao(2) });
  });

  it('lista do mestre: cada familiar com a quem está ligado', async () => {
    estado.falso.responderRpc('vinculos_visiveis', { data: LINHAS });
    estado.falso.responder('personagens', { data: TODOS.map((x) => ({ ...x, liberado_ao_jogador: false })) });
    estado.falso.responder('relacoes', {
      data: [{ personagem_id: 'trafal', alvo_id: 'brasa', afinidade: 8, nota_curta: 'Pacto' }],
    });
    const { familiares } = await listarFamiliaresMestre();
    expect(familiares.map((f) => [f.id, f.dono.id, f.afinidade])).toEqual([
      ['brasa', 'trafal', 8],
      ['fagulha', 'brasa', null],
      ['kael', 'mirela', null],
    ]);
  });

  it('a lista de NPCs do mestre fica só com quem não tem vínculo', async () => {
    estado.falso.responderRpc('vinculos_visiveis', { data: LINHAS });
    estado.falso.responder('personagens', {
      data: ['brasa', 'mirela'].map((id) => ({ id, nome: id, liberado_ao_jogador: false })),
    });
    expect(ids(await listarNpcs())).toEqual(['mirela']);
  });

  it('a lista de NPCs do jogador pede só os liberados', async () => {
    estado.falso.responder('personagens', { data: [] });
    await listarNpcsJogador();
    expect(estado.falso.passos(estado.falso.consultas[0])).toContainEqual(['eq', 'liberado_ao_jogador', true]);
  });

  it('nas relações, marca só quem está ligado a este personagem', async () => {
    estado.falso.responder('relacoes', {
      data: ['brasa', 'mirela'].map((alvo_id) => ({ id: alvo_id, alvo_id, afinidade: 5, nota_curta: null })),
    });
    estado.falso.responder('personagens', { data: [p('brasa', 'NPC'), p('mirela', 'NPC')] });
    estado.falso.responderRpc('vinculos_visiveis', { data: LINHAS });
    const relacoes = await buscarRelacoesFicha('trafal');
    expect(relacoes.map((r) => [r.alvoId, r.familiar])).toEqual([['brasa', true], ['mirela', false]]);
  });
});

describe('atalho', () => {
  it('grava pela função do banco, e nunca na tabela', async () => {
    await ajustarRecursoFamiliar('brasa', 'hp', 500);
    expect(estado.falso.rpcs).toEqual([
      { nome: 'ajustar_recurso_familiar', args: { p_familiar: 'brasa', p_recurso: 'hp', p_valor: 500 } },
    ]);
    expect(estado.falso.consultas).toHaveLength(0);
  });
});
