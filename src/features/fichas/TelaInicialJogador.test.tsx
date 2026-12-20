import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { Writable } from 'node:stream';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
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

vi.mock('./AbaConhecimentosFicha', () => ({
  AbaConhecimentosFicha: () => createElement('div', { 'data-testid': 'aba-conhecimentos' }, 'Conhecimentos'),
}));

vi.mock('./AbaItensFicha', () => ({
  AbaItensFicha: () => createElement('div', { 'data-testid': 'aba-itens' }, 'Itens'),
}));

vi.mock('./AbaRelacoesFicha', () => ({
  AbaRelacoesFicha: () => createElement('div', { 'data-testid': 'aba-relacoes' }, 'Relações'),
}));

vi.mock('./AbaPersonagensJogador', () => ({
  AbaPersonagensJogador: () => createElement('div', { 'data-testid': 'aba-personagens' }, 'Personagens'),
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

vi.mock('./AvisosJogador', () => ({
  AvisosJogador: () => null,
}));

vi.mock('../imagens/SeletorImagens', () => ({
  ImagemSelecionadaPreview: () => createElement('div', { 'data-testid': 'imagem-preview' }, 'Preview'),
}));

vi.mock('../ajuda/BotaoAjuda', () => ({
  BotaoAjudaAba: () => createElement('button', { 'data-testid': 'botao-ajuda' }, '?'),
}));

// As abas carregam sob demanda (lazy): espera todas as partes antes de ler o HTML.
function renderCompleto(elemento: Parameters<typeof renderToPipeableStream>[0]): Promise<string> {
  return new Promise((resolver, rejeitar) => {
    const partes: Buffer[] = [];
    const saida = new Writable({
      write(parte, _codificacao, pronto) {
        partes.push(Buffer.from(parte));
        pronto();
      },
      final(pronto) {
        resolver(Buffer.concat(partes).toString('utf8'));
        pronto();
      },
    });
    const { pipe } = renderToPipeableStream(elemento, { onAllReady: () => pipe(saida), onError: rejeitar });
  });
}

describe('TelaInicialJogador', () => {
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
    // Sair fica só no fim da aba Sistema (Mais > Sistema).
    expect(html).not.toContain('>Sair<');
  });

  it('sem PC carregado, Conhecimentos mostra carregamento (não a lista de personagens)', () => {
    const propsConhecimentos = { ...propsBase, destinoAtual: 'conhecimentos' as const };
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsConhecimentos));

    expect(html).not.toContain('aba-personagens');
    expect(html).toContain('Carregando...');
  });

  it('navega para a aba de chat (renderiza componente correto)', async () => {
    const propsChat = { ...propsBase, destinoAtual: 'chat' as const };
    const html = await renderCompleto(createElement(TelaInicialJogador, propsChat));

    expect(html).toContain('data-testid="aba-chat"');
    expect(html).toContain('Chat');
  });

  it('navega para a aba de sistema (renderiza componente correto)', async () => {
    const propsSistema = { ...propsBase, destinoAtual: 'sistema' as const };
    const html = await renderCompleto(createElement(TelaInicialJogador, propsSistema));

    expect(html).toContain('data-testid="aba-sistema"');
    expect(html).toContain('Sistema');
  });

  it('Personagens mostra a lista de PCs e NPCs liberados, mesmo sem PC carregado', async () => {
    const propsPersonagens = { ...propsBase, destinoAtual: 'personagens' as const };
    const html = await renderCompleto(createElement(TelaInicialJogador, propsPersonagens));

    expect(html).toContain('data-testid="aba-personagens"');
  });

  it('sem PC carregado, Itens não renderiza o componente de itens', () => {
    const propsItens = { ...propsBase, destinoAtual: 'itens' as const };
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsItens));

    expect(html).not.toContain('aba-itens');
    expect(html).toContain('Carregando...');
  });

  it('renderiza OuvinteChat e BotaoAjudaAba', () => {
    const html = renderToStaticMarkup(createElement(TelaInicialJogador, propsBase));

    expect(html).toContain('data-testid="botao-ajuda"');
  });
});