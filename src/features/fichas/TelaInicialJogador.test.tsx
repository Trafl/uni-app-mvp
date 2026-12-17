import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { TelaInicialJogador } from './TelaInicialJogador';

// Mock dos módulos externos
vi.mock('./pcAtivo', () => ({
  buscarPcAtivo: vi.fn(),
  criarPc: vi.fn(),
}));

vi.mock('./FichaCompleta', () => ({
  FichaCompleta: ({ personagem }: { personagem: { id: string; nome: string } }) =>
    createElement('div', { 'data-testid': 'ficha-completa' }, personagem.nome),
}));

vi.mock('./AbaPersonagensJogador', () => ({
  AbaPersonagensJogador: () => createElement('div', { 'data-testid': 'aba-personagens' }, 'Conhecimentos'),
}));

vi.mock('../sistema/AbaSistema', () => ({
  AbaSistema: () => createElement('div', { 'data-testid': 'aba-sistema' }, 'Sistema'),
}));

vi.mock('../chat/AbaChat', () => ({
  AbaChat: () => createElement('div', { 'data-testid': 'aba-chat' }, 'Chat'),
}));

vi.mock('../chat/OuvinteChat', () => ({
  OuvinteChat: () => null,
}));

vi.mock('../chat/useNaoLidasChat', () => ({
  useNaoLidasChat: () => 0,
}));

vi.mock('./AvisosJogador', () => ({
  AvisosJogador: () => null,
}));

vi.mock('../imagens/SeletorImagens', () => ({
  ImagemSelecionadaPreview: () => createElement('div', { 'data-testid': 'imagem-preview' }, 'Preview'),
}));

vi.mock('../ajuda/BotaoAjuda', () => ({
  BotaoAjudaAba: () => createElement('button', { 'data-testid': 'botao-ajuda' }, '?'),
}));

describe('TelaInicialJogador', () => {
  // Como renderToStaticMarkup não executa useEffect, o componente sempre mostra "Carregando..."
  // Testamos apenas a renderização inicial e estrutura básica

  const propsBase = {
    email: 'jogador@exemplo.com',
    papel: 'jogador' as const,
    destinoAtual: 'ficha' as const,
    onNavegar: vi.fn(),
    onSair: vi.fn(),
    onAbrirImagens: vi.fn(),
    imagemSelecionada: null,
  };

  it('renderiza estado de carregamento inicial', () => {
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsBase));

    expect(html).toContain('Carregando sua ficha...');
    expect(html).toContain('data-testid="botao-ajuda"');
    expect(html).toContain('Sair');
  });

  it('navega para a aba de conhecimentos (renderiza componente correto)', () => {
    const propsConhecimentos = { ...propsBase, destinoAtual: 'conhecimentos' as const };
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsConhecimentos));

    expect(html).toContain('data-testid="aba-personagens"');
    expect(html).toContain('Conhecimentos');
  });

  it('navega para a aba de chat (renderiza componente correto)', () => {
    const propsChat = { ...propsBase, destinoAtual: 'chat' as const };
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsChat));

    expect(html).toContain('data-testid="aba-chat"');
    expect(html).toContain('Chat');
  });

  it('navega para a aba de sistema (renderiza componente correto)', () => {
    const propsSistema = { ...propsBase, destinoAtual: 'sistema' as const };
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsSistema));

    expect(html).toContain('data-testid="aba-sistema"');
    expect(html).toContain('Sistema');
  });

  it('mostra estado vazio para destinos não implementados', () => {
    const propsItens = { ...propsBase, destinoAtual: 'itens' as const };
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsItens));

    expect(html).toContain('Em construção');
    expect(html).toContain('Use a aba Ficha para ver seus itens');
  });

  it('renderiza OuvinteChat e BotaoAjudaAba', () => {
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsBase));

    expect(html).toContain('data-testid="botao-ajuda"');
    // OuvinteChat retorna null, então não aparece no HTML
  });
});