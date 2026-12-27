import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// O renderizador de servidor não aceita portal: aqui ele devolve o conteúdo no
// lugar. Foco, Esc e o resto do comportamento ficam em componentes.spec.ts.
vi.mock('react-dom', async (original) => ({
  ...(await original<typeof import('react-dom')>()),
  createPortal: (conteudo: unknown) => conteudo,
}));
vi.mock('react', async (original) => {
  const react = await original<typeof import('react')>();
  return { ...react, useLayoutEffect: react.useEffect };
});

import { DialogoConfirmacao } from './DialogoConfirmacao';

vi.stubGlobal('document', { body: null });
const nada = () => {};

describe('DialogoConfirmacao', () => {
  it('fechado, não põe nada na página', () => {
    const html = renderToStaticMarkup(
      <DialogoConfirmacao aberto={false} titulo="Apagar?" rotuloConfirmar="Apagar" onConfirmar={nada} onFechar={nada}>
        <p>Texto</p>
      </DialogoConfirmacao>,
    );
    expect(html).toBe('');
  });

  it('aberto, tem nome e descrição acessíveis, Cancelar primeiro e o botão perigoso em vermelho', () => {
    const html = renderToStaticMarkup(
      <DialogoConfirmacao aberto titulo="Apagar Espada?" rotuloConfirmar="Apagar" onConfirmar={nada} onFechar={nada}>
        <p>Volta para o armazém.</p>
      </DialogoConfirmacao>,
    );
    const idTitulo = /aria-labelledby="([^"]+)"/.exec(html)![1];
    const idTexto = /aria-describedby="([^"]+)"/.exec(html)![1];
    expect(html).toMatch(/^<dialog/);
    expect(html).toContain(`<h2 id="${idTitulo}" class="dialogo__titulo">Apagar Espada?</h2>`);
    expect(html).toContain(`<div id="${idTexto}" class="dialogo__texto"><p>Volta para o armazém.</p></div>`);
    expect(html.indexOf('Cancelar')).toBeLessThan(html.indexOf('botao--perigo'));
  });

  it('sem perigo, o botão de confirmar é o principal', () => {
    const html = renderToStaticMarkup(
      <DialogoConfirmacao aberto perigo={false} titulo="Desarquivar?" rotuloConfirmar="Desarquivar" onConfirmar={nada} onFechar={nada}>
        <p>Volta ao jogador.</p>
      </DialogoConfirmacao>,
    );
    expect(html).toContain('botao--primario');
    expect(html).not.toContain('botao--perigo');
  });
});
