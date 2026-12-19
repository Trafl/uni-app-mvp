import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MenuAcoes } from './MenuAcoes';

describe('MenuAcoes', () => {
  it('fechado, mostra só o botão "⋯" com nome acessível e sem itens', () => {
    const html = renderToStaticMarkup(
      <MenuAcoes
        rotulo="Ações de Tratado"
        grupos={[{ titulo: 'Editar', itens: [{ rotulo: 'Renomear', aoEscolher: () => {} }] }]}
      />,
    );
    expect(html).toContain('aria-label="Ações de Tratado"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('Renomear');
  });
});
