import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { AbasFicha } from './AbasFicha';

const abas = [
  { id: 'ficha', rotulo: 'Ficha', conteudo: createElement('p', null, 'conteúdo ficha') },
  { id: 'itens', rotulo: 'Itens', conteudo: createElement('p', null, 'conteúdo itens') },
  { id: 'conhecimentos', rotulo: 'Conhecimentos', conteudo: createElement('p', null, 'conteúdo conhecimentos') },
  { id: 'relacoes', rotulo: 'Relações', conteudo: createElement('p', null, 'conteúdo relações') },
  { id: 'anotacoes', rotulo: 'Anotações', conteudo: createElement('p', null, 'conteúdo anotações') },
];

describe('AbasFicha', () => {
  it('renderiza as abas na ordem recebida e mostra só a primeira', () => {
    const html = renderToStaticMarkup(createElement(AbasFicha, { abas }));
    const ordem = ['Ficha', 'Itens', 'Conhecimentos', 'Relações', 'Anotações'].map((rotulo) =>
      html.indexOf(`>${rotulo}<`),
    );
    expect(ordem.every((posicao) => posicao >= 0)).toBe(true);
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
    expect(html).toContain('conteúdo ficha');
    expect(html).not.toContain('conteúdo itens');
  });
});
