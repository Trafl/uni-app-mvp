import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { UploadImagem } from './UploadImagem';

describe('UploadImagem', () => {
  it('exibe os formatos e o limite antes da ação de envio', () => {
    const html = renderToStaticMarkup(
      <UploadImagem ladoMaior={128} onEnviar={vi.fn().mockResolvedValue(undefined)} />,
    );

    expect(html).toContain('Formatos aceitos: JPEG, PNG e WebP.');
    expect(html).toContain('até 15 MB');
    expect(html).toContain('Esta imagem é pixel art');
    expect(html).toContain('Adicionar etiqueta');
    expect(html).toContain('href="/playbook-imagens.md"');
  });
});
