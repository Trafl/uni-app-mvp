import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarSupabaseFalso, type SupabaseFalso } from '../../shared/testes/supabaseFalso';

const estado = vi.hoisted(() => ({ falso: null as unknown as SupabaseFalso }));

vi.mock('../../shared/supabase', () => ({
  supabase: { from: (tabela: string) => estado.falso.cliente.from(tabela) },
}));

import {
  concederLiberacaoPc,
  definirParteLiberacaoPc,
  listarLiberacoesPc,
  listarLiberacoesParaMim,
  revogarLiberacaoPc,
} from './liberacaoPc';

const LINHA = {
  personagem_id: 'pc-1',
  jogador_email: 'beto@exemplo.com',
  nome: true,
  nivel_ameaca: false,
  atributos: true,
  imagens: false,
  secoes: false,
  anotacoes: false,
  maestrias: true,
  pericias: false,
  itens: false,
};

beforeEach(() => {
  estado.falso = criarSupabaseFalso();
});

describe('leitura das liberações de PC', () => {
  it('liberações de uma ficha, por jogador, com as partes mapeadas', async () => {
    estado.falso.responder('liberacoes_pc', { data: [LINHA] });

    const [liberacao] = await listarLiberacoesPc('pc-1');

    expect(liberacao).toEqual({
      personagemId: 'pc-1',
      jogadorEmail: 'beto@exemplo.com',
      partes: {
        nome: true,
        nivel_ameaca: false,
        atributos: true,
        imagens: false,
        secoes: false,
        anotacoes: false,
        maestrias: true,
        pericias: false,
        itens: false,
      },
    });
    const passos = estado.falso.passos(estado.falso.consultas[0]);
    expect(passos).toContainEqual(['eq', 'personagem_id', 'pc-1']);
  });

  it('"para mim" não filtra no app: quem limita ao jogador é o RLS', async () => {
    estado.falso.responder('liberacoes_pc', { data: [] });
    await expect(listarLiberacoesParaMim()).resolves.toEqual([]);
    expect(estado.falso.consultas[0].chamadas.map((c) => c.metodo)).toEqual(['select']);
  });
});

describe('escrita das liberações de PC', () => {
  it('conceder cria ou atualiza a linha do par (ficha, jogador)', async () => {
    await concederLiberacaoPc('pc-1', 'beto@exemplo.com', { nome: true, itens: true });

    const [upsert] = estado.falso.consultas[0].chamadas;
    expect(upsert.metodo).toBe('upsert');
    expect(upsert.args[0]).toMatchObject({
      personagem_id: 'pc-1',
      jogador_email: 'beto@exemplo.com',
      nome: true,
      itens: true,
    });
    expect(upsert.args[1]).toEqual({ onConflict: 'personagem_id,jogador_email' });
  });

  it('mudar uma parte altera só ela, no par certo', async () => {
    await definirParteLiberacaoPc('pc-1', 'beto@exemplo.com', 'atributos', false);

    const passos = estado.falso.passos(estado.falso.consultas[0]);
    const patch = passos[0][1] as Record<string, unknown>;
    expect(Object.keys(patch).sort()).toEqual(['atributos', 'atualizado_em']);
    expect(patch.atributos).toBe(false);
    expect(passos.slice(1)).toEqual([
      ['eq', 'personagem_id', 'pc-1'],
      ['eq', 'jogador_email', 'beto@exemplo.com'],
    ]);
  });

  it('revogar apaga só a liberação daquele jogador', async () => {
    await revogarLiberacaoPc('pc-1', 'beto@exemplo.com');
    expect(estado.falso.passos(estado.falso.consultas[0])).toEqual([
      ['delete'],
      ['eq', 'personagem_id', 'pc-1'],
      ['eq', 'jogador_email', 'beto@exemplo.com'],
    ]);
  });

  it('erro do banco (jogador sem permissão) chega a quem chamou', async () => {
    estado.falso.responder('liberacoes_pc', { error: new Error('row-level security') });
    await expect(revogarLiberacaoPc('pc-1', 'beto@exemplo.com')).rejects.toThrow('row-level security');
  });
});
