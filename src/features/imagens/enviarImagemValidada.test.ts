import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enviarImagemValidada } from './enviarImagemValidada';
import type { DadosImagemParaEnvio } from './imagemUpload';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  ajustarImagem: vi.fn(),
}));

vi.mock('../../shared/supabase', () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));

vi.mock('./ajustarImagem', () => ({
  ajustarImagem: mocks.ajustarImagem,
}));

describe('envio de imagem validado', () => {
  beforeEach(() => {
    mocks.invoke.mockReset().mockResolvedValue({ data: { id: 'imagem-1' }, error: null });
    mocks.ajustarImagem.mockReset().mockResolvedValue({
      blob: new Blob(['miniatura'], { type: 'image/webp' }),
      largura: 160,
      altura: 80,
    });
  });

  it('gera e envia a miniatura com o arquivo original ajustado', async () => {
    const dados: DadosImagemParaEnvio = {
      blob: new Blob(['imagem'], { type: 'image/webp' }),
      largura: 800,
      altura: 400,
      bytes: 6,
      etiquetas: ['cidade'],
      nome: 'Cidade',
      pixel_art_compartilhada: false,
      tipo: 'ilustracao',
    };

    await expect(enviarImagemValidada(dados)).resolves.toBe('imagem-1');
    expect(mocks.ajustarImagem).toHaveBeenCalledWith(dados.blob, 160, false);

    const formulario = mocks.invoke.mock.calls[0][1].body as FormData;
    const arquivo = formulario.get('file');
    const miniatura = formulario.get('thumbnail');
    expect(arquivo).toBeInstanceOf(File);
    expect(miniatura).toBeInstanceOf(File);
    if (!(miniatura instanceof File)) throw new Error('Miniatura não foi anexada ao formulário.');
    expect(miniatura.name).toBe('miniatura.webp');
    expect(miniatura.size).toBeLessThan(128 * 1024);
  });

  it('gera miniaturas de pixel art sem suavização', async () => {
    const dados: DadosImagemParaEnvio = {
      blob: new Blob(['pixel art'], { type: 'image/webp' }),
      largura: 64,
      altura: 64,
      bytes: 9,
      etiquetas: ['personagem'],
      nome: 'Goblin',
      pixel_art_compartilhada: true,
      tipo: 'pixel_art',
    };

    await enviarImagemValidada(dados);

    expect(mocks.ajustarImagem).toHaveBeenCalledWith(dados.blob, 160, true);
  });
});
