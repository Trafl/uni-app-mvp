import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarSupabaseFalso, type SupabaseFalso } from '../../shared/testes/supabaseFalso';

const estado = vi.hoisted(() => ({ falso: null as unknown as SupabaseFalso }));

vi.mock('../../shared/supabase', () => ({
  supabase: { from: (tabela: string) => estado.falso.cliente.from(tabela) },
}));

import { listarPcsJogador } from './npcsJogador';

beforeEach(() => {
  estado.falso = criarSupabaseFalso();
});

describe('lista de PCs do jogador', () => {
  it('tira o PC vivo de quem olha e marca o arquivado como próprio', async () => {
    estado.falso.responder(
      'personagens',
      {
        data: [
          { id: 'antigo', nome: 'Antigo', ativo: false },
          { id: 'meu', nome: 'Meu', ativo: true },
          { id: 'outro', nome: 'Outro', ativo: true },
        ],
      },
      { data: [{ id: 'meu' }, { id: 'antigo' }] },
    );

    await expect(listarPcsJogador('Eu@Exemplo.com')).resolves.toEqual([
      { id: 'antigo', nome: 'Antigo', ativo: false, proprio: true },
      { id: 'outro', nome: 'Outro', ativo: true, proprio: false },
    ]);
    expect(estado.falso.passos(estado.falso.consultas[1])).toContainEqual(['eq', 'dono_email', 'eu@exemplo.com']);
  });

  it('não pede o e-mail do dono na lista de todos', async () => {
    estado.falso.responder('personagens', { data: [] }, { data: [] });
    await listarPcsJogador('eu@exemplo.com');
    expect(estado.falso.passos(estado.falso.consultas[0])).toContainEqual(['select', 'id, nome, ativo']);
  });

  it('erro em qualquer das consultas chega à tela', async () => {
    estado.falso.responder('personagens', { data: [] }, { error: new Error('falhou') });
    await expect(listarPcsJogador('eu@exemplo.com')).rejects.toThrow('falhou');
  });
});
