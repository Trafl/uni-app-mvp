import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ListaPaginada } from './ListaPaginada';
import { filtrarPorNome, obterPagina } from './paginacaoLista';

describe('lista paginada', () => {
  const itens = Array.from({ length: 25 }, (_, indice) => ({
    id: `item-${indice + 1}`,
    nome: indice === 0 ? 'João' : `Personagem ${indice + 1}`,
  }));

  it('filtra pelo nome ignorando caixa e acentos', () => {
    expect(filtrarPorNome(itens, 'joao').map((item) => item.nome)).toEqual(['João']);
  });

  it('troca para a página solicitada com até 20 itens', () => {
    const pagina = obterPagina(itens, 2);

    expect(pagina.pagina).toBe(2);
    expect(pagina.totalPaginas).toBe(2);
    expect(pagina.itens.map((item) => item.nome)).toEqual([
      'Personagem 21',
      'Personagem 22',
      'Personagem 23',
      'Personagem 24',
      'Personagem 25',
    ]);
  });

  it('representa lista vazia sem itens nem páginas', () => {
    const vazios: { nome: string }[] = [];
    expect(obterPagina(vazios, 1)).toEqual({ itens: [], pagina: 1, totalPaginas: 0 });
    const html = renderToStaticMarkup(
      <ListaPaginada
        itens={vazios}
        chave={(item) => item.nome}
        renderizarItem={(item) => item.nome}
      />,
    );

    expect(html).toContain('Nenhum item cadastrado.');
  });

  it('aceita a busca de fora e diz o que não achou', () => {
    const html = renderToStaticMarkup(
      <ListaPaginada
        itens={itens}
        chave={(item) => item.id}
        renderizarItem={(item) => item.nome}
        busca="kael"
        mensagemSemResultado="Nada nas ativas. Há 1 nas arquivadas."
      />,
    );
    expect(html).toContain('value="kael"');
    expect(html).toContain('Nada nas ativas. Há 1 nas arquivadas.');
  });

  it('renderiza os controles de busca e paginação', () => {
    const html = renderToStaticMarkup(
      <ListaPaginada itens={itens} chave={(item) => item.id} renderizarItem={(item) => item.nome} />,
    );

    expect(html).toContain('Buscar por nome');
    expect(html).toContain('Página 1 de 2');
    expect(html).toContain('Personagem 20');
    expect(html).not.toContain('Personagem 21');
  });
});
