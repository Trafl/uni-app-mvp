import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buscarOpcoes } from './buscaPersonagem';
import { SeletorPersonagem, type OpcaoPersonagem } from './SeletorPersonagem';

// O teclado, o toque e a lista aberta estão em tests/e2e/componentes.spec.ts.
const OPCOES: OpcaoPersonagem[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ id: `npc-${i}`, nome: `Guarda ${i}`, tipo: 'NPC' as const })),
  { id: 'irma', nome: 'Irmã Calla', tipo: 'NPC', detalhe: 'ligado a Lyra' },
];

describe('SeletorPersonagem (F17.8)', () => {
  it('mostra os cinco primeiros e diz quantos ficaram de fora', () => {
    const { visiveis, resto } = buscarOpcoes(OPCOES, '');
    expect(visiveis.map((opcao) => opcao.nome)).toEqual(['Guarda 0', 'Guarda 1', 'Guarda 2', 'Guarda 3', 'Guarda 4']);
    expect(resto).toBe(3);
    expect(buscarOpcoes(OPCOES, 'guarda').resto).toBe(2);
  });

  it('acha pelo nome, sem ligar para acento nem maiúscula', () => {
    expect(buscarOpcoes(OPCOES, 'IRMA')).toEqual({ visiveis: [OPCOES[7]], resto: 0 });
    expect(buscarOpcoes(OPCOES, 'ninguém')).toEqual({ visiveis: [], resto: 0 });
  });

  it('fechado: combobox com o nome do escolhido e o rótulo ligado ao campo', () => {
    const html = renderToStaticMarkup(
      <SeletorPersonagem rotulo="Ligar a" opcoes={OPCOES} valor="irma" onMudar={() => {}} />,
    );
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('value="Irmã Calla"');
    expect(html).not.toContain('role="listbox"');
    expect(html.match(/<label for="([^"]+)"/)?.[1]).toBe(html.match(/<input id="([^"]+)"/)?.[1]);
  });

  it('sem escolha, ou com uma que saiu da lista, o campo fica vazio', () => {
    for (const valor of ['', 'apagado']) {
      const html = renderToStaticMarkup(
        <SeletorPersonagem rotulo="Ligar a" opcoes={OPCOES} valor={valor} onMudar={() => {}} />,
      );
      expect(html).toContain('value=""');
    }
  });
});
