import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarSupabaseFalso, type SupabaseFalso } from '../../shared/testes/supabaseFalso';

const estado = vi.hoisted(() => ({ falso: null as unknown as SupabaseFalso }));

vi.mock('../../shared/supabase', () => ({
  supabase: { from: (tabela: string) => estado.falso.cliente.from(tabela) },
}));

import {
  buscarLiberacaoNpc,
  definirFlagNpc,
  definirVisibilidadeItem,
  definirVisibilidadeLinha,
  definirVisibilidadeTexto,
} from './liberacaoNpc';

beforeEach(() => {
  estado.falso = criarSupabaseFalso();
});

function responderNpcCompleto() {
  estado.falso.responder('personagens', {
    data: { liberado_ao_jogador: true, nivel_ameaca_liberado: false, atributos_liberados_ao_jogador: true },
  });
  estado.falso.responder('campos_cabecalho', { data: [{ id: 'c1', chave: 'Raça', visivel_ao_jogador: true }] });
  estado.falso.responder('secoes', { data: [{ id: 's1', nome: 'História', visivel_ao_jogador: false }] });
  estado.falso.responder('textos_personagem', { data: [{ tipo: 'anotacoes', visivel_ao_jogador: false }] });
  estado.falso.responder('maestrias_personagem', { data: [{ id: 'm1', nome: 'Garra', visivel_ao_jogador: true }] });
  estado.falso.responder('pericias_personagem', { data: [] });
}

describe('buscarLiberacaoNpc', () => {
  it('junta as flags do NPC e a visibilidade de cada parte', async () => {
    responderNpcCompleto();

    await expect(buscarLiberacaoNpc('npc-1')).resolves.toEqual({
      nome: true,
      corAmeaca: false,
      atributos: true,
      campos: [{ id: 'c1', rotulo: 'Raça', visivel: true }],
      secoes: [{ id: 's1', rotulo: 'História', visivel: false }],
      textos: [{ tipo: 'anotacoes', rotulo: 'Anotações', visivel: false }],
      maestrias: [{ id: 'm1', rotulo: 'Garra', visivel: true }],
      pericias: [],
    });
    for (const consulta of estado.falso.consultas) {
      expect(estado.falso.passos(consulta)).toContainEqual(
        consulta.tabela === 'personagens' ? ['eq', 'id', 'npc-1'] : ['eq', 'personagem_id', 'npc-1'],
      );
    }
  });

  it('qualquer leitura com erro derruba a busca (não mostra liberação parcial)', async () => {
    estado.falso.responder('personagens', { data: { liberado_ao_jogador: true } });
    estado.falso.responder('secoes', { error: new Error('sem acesso') });
    await expect(buscarLiberacaoNpc('npc-1')).rejects.toThrow('sem acesso');
  });
});

describe('flags e visibilidade', () => {
  it('cada flag do NPC atualiza só a coluna dela', async () => {
    await definirFlagNpc('npc-1', 'liberado_ao_jogador', true);
    await definirFlagNpc('npc-1', 'nivel_ameaca_liberado', false);
    await definirFlagNpc('npc-1', 'atributos_liberados_ao_jogador', true);

    expect(estado.falso.consultas.map((c) => estado.falso.passos(c))).toEqual([
      [['update', { liberado_ao_jogador: true }], ['eq', 'id', 'npc-1']],
      [['update', { nivel_ameaca_liberado: false }], ['eq', 'id', 'npc-1']],
      [['update', { atributos_liberados_ao_jogador: true }], ['eq', 'id', 'npc-1']],
    ]);
  });

  it('campo, seção, texto e linha mudam a visibilidade na tabela certa', async () => {
    await definirVisibilidadeItem('campos_cabecalho', 'c1', true);
    await definirVisibilidadeItem('secoes', 's1', false);
    await definirVisibilidadeTexto('npc-1', 'anotacoes', true);
    await definirVisibilidadeLinha('pericias_personagem', 'p1', true);

    expect(estado.falso.consultas.map((c) => [c.tabela, ...estado.falso.passos(c)])).toEqual([
      ['campos_cabecalho', ['update', { visivel_ao_jogador: true }], ['eq', 'id', 'c1']],
      ['secoes', ['update', { visivel_ao_jogador: false }], ['eq', 'id', 's1']],
      ['textos_personagem', ['update', { visivel_ao_jogador: true }], ['eq', 'personagem_id', 'npc-1'], ['eq', 'tipo', 'anotacoes']],
      ['pericias_personagem', ['update', { visivel_ao_jogador: true }], ['eq', 'id', 'p1']],
    ]);
  });

  it('erro do banco (trigger recusou) chega a quem chamou', async () => {
    estado.falso.responder('textos_personagem', { error: new Error('Só texto de NPC pode ser marcado') });
    await expect(definirVisibilidadeTexto('pc-1', 'anotacoes', true)).rejects.toThrow('Só texto de NPC');
  });
});
