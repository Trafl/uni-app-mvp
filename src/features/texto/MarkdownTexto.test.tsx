import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarkdownTextoCompleto as MarkdownTexto } from './MarkdownTextoCompleto';

describe('MarkdownTexto', () => {
  it('exibe HTML embutido como texto, sem executar', () => {
    const html = renderToStaticMarkup(
      <MarkdownTexto>{'Antes <script>alert(1)</script> depois'}</MarkdownTexto>,
    );
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('renderiza ênfase e listas do markdown', () => {
    const html = renderToStaticMarkup(
      <MarkdownTexto>{'**negrito** e _itálico_\n\n- item um\n- item dois'}</MarkdownTexto>,
    );
    expect(html).toContain('<strong>negrito</strong>');
    expect(html).toContain('<em>itálico</em>');
    expect(html).toContain('<li>item um</li>');
  });

  it('sanitiza atributos perigosos em links', () => {
    const html = renderToStaticMarkup(
      <MarkdownTexto>{'[clique](javascript:alert(1))'}</MarkdownTexto>,
    );
    expect(html).not.toContain('javascript:');
  });
});
