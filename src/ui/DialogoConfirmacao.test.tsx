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

import { DialogoConfirmacao, nomeConfere } from './DialogoConfirmacao';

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

  it('várias saídas ficam empilhadas, com Cancelar no fim', () => {
    const html = renderToStaticMarkup(
      <DialogoConfirmacao
        aberto
        titulo="Marcar Trafal como morto?"
        saidas={[
          { rotulo: 'Devolver os itens', onConfirmar: nada },
          { rotulo: 'Deixar os itens', onConfirmar: nada },
        ]}
        onFechar={nada}
      >
        <p>Trafal tem 7 itens.</p>
      </DialogoConfirmacao>,
    );
    expect(html).toContain('dialogo__botoes--pilha');
    expect(html.match(/botao--perigo/g)).toHaveLength(2);
    expect(html.indexOf('Devolver os itens')).toBeLessThan(html.indexOf('Deixar os itens'));
    expect(html.indexOf('Deixar os itens')).toBeLessThan(html.indexOf('Cancelar'));
  });

  it('sem saídas, só explica: um botão para fechar', () => {
    const html = renderToStaticMarkup(
      <DialogoConfirmacao aberto titulo="Não dá" saidas={[]} rotuloCancelar="Entendi" onFechar={nada}>
        <p>Já tem um PC ativo.</p>
      </DialogoConfirmacao>,
    );
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('Entendi');
    expect(html).not.toContain('dialogo__botoes--pilha');
  });

  it('com nome para confirmar, tem o campo e o botão começa apagado, mas não desabilitado', () => {
    const html = renderToStaticMarkup(
      <DialogoConfirmacao
        aberto
        titulo="Apagar Kael de vez?"
        rotuloConfirmar="Apagar de vez"
        nomeParaConfirmar="Kael"
        onConfirmar={nada}
        onFechar={nada}
      >
        <p>Não tem volta.</p>
      </DialogoConfirmacao>,
    );
    expect(html).toContain('digite o nome do personagem: <strong>Kael</strong>');
    expect(html).toMatch(/<button type="submit" class="botao--perigo" aria-disabled="true">Apagar de vez/);
  });

  it('o nome confere sem ligar para maiúsculas e espaços a mais', () => {
    expect(nomeConfere('  tobias   FERRO ', 'Tobias Ferro')).toBe(true);
    expect(nomeConfere('Tobias', 'Tobias Ferro')).toBe(false);
    expect(nomeConfere('', 'Tobias Ferro')).toBe(false);
    expect(nomeConfere('Jose', 'José')).toBe(false);
  });
});
