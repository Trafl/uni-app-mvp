import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { VisaoInicioJogador } from './TelaInicialJogador';

describe('tela inicial do jogador', () => {
  const props = {
    papel: 'jogador' as const,
    email: 'jogador@exemplo.com',
    nome: '',
    criando: false,
    erroCriacao: null,
    onNomeChange: vi.fn(),
    onCriar: vi.fn(),
    onTentarNovamente: vi.fn(),
    onSair: vi.fn(),
    onAbrirImagens: vi.fn(),
    imagemSelecionada: null,
  };

  it('oferece criar ficha quando não há PC ativo', () => {
    const html = renderToStaticMarkup(<VisaoInicioJogador {...props} estado={{ status: 'sem_pc' }} />);

    expect(html).toContain('Nome do personagem');
    expect(html).toContain('Criar ficha');
    expect(html).toContain('Biblioteca de imagens');
  });

  it('abre a ficha do PC ativo do jogador', () => {
    const html = renderToStaticMarkup(
      <VisaoInicioJogador
        {...props}
        estado={{ status: 'pc_ativo', personagem: { id: 'pc-1', nome: 'Trafal' } }}
      />,
    );

    expect(html).toContain('<h2>Ficha</h2>');
    expect(html).toContain('Trafal');
    expect(html).not.toContain('Criar ficha');
    expect(html.indexOf('aria-label="Seções da ficha"')).toBeLessThan(
      html.indexOf('aria-label="Textos da ficha"'),
    );
  });
});
