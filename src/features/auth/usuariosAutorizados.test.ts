import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockFrom } = vi.hoisted(() => ({ mockFrom: vi.fn() }));

vi.mock('../../shared/supabase', () => ({
  supabase: { from: mockFrom },
}));

import { cadastrarJogador } from './usuariosAutorizados';

describe('cadastrarJogador', () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it('normaliza o e-mail e cadastra sempre com papel de jogador', async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    mockFrom.mockReturnValue({ insert });

    await expect(cadastrarJogador('  Jogador@Example.com  ')).resolves.toBe('jogador@example.com');

    expect(mockFrom).toHaveBeenCalledWith('usuarios_autorizados');
    expect(insert).toHaveBeenCalledWith({ email: 'jogador@example.com', papel: 'jogador' });
  });

  it('recusa e-mail vazio sem acessar o banco', async () => {
    await expect(cadastrarJogador('   ')).rejects.toThrow('Informe o e-mail do jogador.');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('informa quando o e-mail já está cadastrado', async () => {
    const insert = vi.fn().mockResolvedValue({ error: { code: '23505' } });
    mockFrom.mockReturnValue({ insert });

    await expect(cadastrarJogador('jogador@example.com')).rejects.toThrow('Esse e-mail já está cadastrado.');
  });
});
