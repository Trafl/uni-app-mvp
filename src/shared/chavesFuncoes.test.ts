import { describe, expect, it } from 'vitest';
import { chavePublica, chaveSecreta, escolherChave } from '../../supabase/functions/_shared/chaves';

describe('chaves do Supabase nas funções do servidor', () => {
  it('usa a nova, pelo nome default', () => {
    expect(escolherChave('{"outra":"sb_b","default":"sb_a"}', 'antiga')).toBe('sb_a');
    expect(escolherChave('{"outra":"sb_b"}', 'antiga')).toBe('sb_b');
  });

  it('sem chave nova, ou com formato estranho, vale a antiga', () => {
    for (const novas of [undefined, '', '{}', 'null', '[]', 'sb_solta', '"sb_solta"', '{"default":""}', '{"default":1}']) {
      expect(escolherChave(novas, 'antiga'), String(novas)).toBe('antiga');
    }
    expect(escolherChave(undefined, undefined)).toBe('');
  });

  it('não troca a pública pela secreta', () => {
    const ambiente: Record<string, string> = {
      SUPABASE_PUBLISHABLE_KEYS: '{"default":"publica"}',
      SUPABASE_SECRET_KEYS: '{"default":"secreta"}',
      SUPABASE_ANON_KEY: 'anon',
      SUPABASE_SERVICE_ROLE_KEY: 'service_role',
    };
    expect(chavePublica((nome) => ambiente[nome])).toBe('publica');
    expect(chaveSecreta((nome) => ambiente[nome])).toBe('secreta');
  });
});
