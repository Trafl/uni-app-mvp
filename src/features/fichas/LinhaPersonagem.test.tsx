import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../shared/supabase', () => ({ supabase: {} }));
vi.mock('./CorAmeaca', () => ({ CorAmeacaChip: () => <i>brasão</i> }));

import { LinhaPersonagem } from './LinhaPersonagem';

const kael = { id: 'pc-1', nome: 'Kael' };

describe('LinhaPersonagem (F17.1)', () => {
  it('vivo: brasão de ameaça e nenhuma marca de morto', () => {
    const html = renderToStaticMarkup(<LinhaPersonagem personagem={kael} onAbrir={() => {}} />);
    expect(html).toContain('brasão');
    expect(html).not.toContain('Morto');
    expect(html).not.toContain('imagem-morto');
  });

  it('a insígnia fica fora do botão que abre a ficha: ela abre a legenda', () => {
    const html = renderToStaticMarkup(<LinhaPersonagem personagem={kael} onAbrir={() => {}} />);
    expect(html).toMatch(/<\/button><i>brasão<\/i><\/div>$/);
  });

  it('morto: caveira com a palavra, ícone sem cor, a nota e nenhum brasão', () => {
    const html = renderToStaticMarkup(
      <LinhaPersonagem personagem={kael} morto notaMorto="Seu personagem" onAbrir={() => {}} />,
    );
    expect(html).toMatch(/selo-morto"><svg[^>]*icone-pixel--osso.*<\/svg>Morto/);
    expect(html).toContain('imagem-morto');
    expect(html).toContain('Seu personagem');
    expect(html).not.toContain('brasão');
  });

  it('os botões da linha ficam fora do botão que abre a ficha', () => {
    const html = renderToStaticMarkup(
      <LinhaPersonagem personagem={kael} morto acoes={<button type="button">Apagar</button>} onAbrir={() => {}} />,
    );
    expect(html).toMatch(/<\/button><div class="ficha-cartao__acoes"><button type="button">Apagar/);
  });
});
