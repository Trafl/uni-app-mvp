import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ListaPaginada, LISTA_INICIAL, type EstadoLista } from './ListaPaginada';
import { filtrarPorNome, obterPagina, textoContagem } from './paginacaoLista';

const NOME = { um: 'familiar', varios: 'familiares' };
const com = (estado: Partial<EstadoLista>) => ({ estado: { ...LISTA_INICIAL, ...estado }, onMudar: () => {}, nome: NOME });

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
        {...com({})}
      />,
    );

    expect(html).toContain('Nenhum item cadastrado.');
    expect(html).not.toContain('0 familiares');
  });

  it('aceita a busca de fora e diz o que não achou', () => {
    const html = renderToStaticMarkup(
      <ListaPaginada
        itens={itens}
        chave={(item) => item.id}
        renderizarItem={(item) => item.nome}
        {...com({ busca: 'kael' })}
        mensagemSemResultado="Nada nas ativas. Há 1 nas arquivadas."
      />,
    );
    expect(html).toContain('value="kael"');
    expect(html).toContain('Nada nas ativas. Há 1 nas arquivadas.');
  });

  it('renderiza os controles de busca e paginação', () => {
    const html = renderToStaticMarkup(
      <ListaPaginada itens={itens} chave={(item) => item.id} renderizarItem={(item) => item.nome} {...com({})} />,
    );

    expect(html).toContain('Buscar por nome');
    expect(html).toContain('Página 1 de 2');
    expect(html).toContain('Personagem 20');
    expect(html).not.toContain('Personagem 21');
  });

  it('abre na página guardada por quem usa a lista', () => {
    const html = renderToStaticMarkup(
      <ListaPaginada itens={itens} chave={(item) => item.id} renderizarItem={(item) => item.nome} {...com({ pagina: 2 })} />,
    );
    expect(html).toContain('Página 2 de 2');
    expect(html).toContain('Personagem 21');
  });

  it('conta com o nome da lista e, com busca ou filtro, quantos de quantos', () => {
    expect(textoContagem(12, 12, false, NOME)).toBe('12 familiares');
    expect(textoContagem(1, 1, false, NOME)).toBe('1 familiar');
    expect(textoContagem(2, 12, true, NOME)).toBe('2 de 12');
    expect(textoContagem(12, 12, true, NOME)).toBe('12 de 12');
  });

  it('mostra a contagem da lista inteira e a da busca', () => {
    const lista = (busca: string) =>
      renderToStaticMarkup(
        <ListaPaginada itens={itens} chave={(item) => item.id} renderizarItem={(item) => item.nome} {...com({ busca })} />,
      );
    expect(lista('')).toContain('>25 familiares<');
    // Só espaços não é busca.
    expect(lista('  ')).toContain('>25 familiares<');
    expect(lista('joao')).toContain('>1 de 25<');
    expect(lista('ninguém')).toContain('>0 de 25<');
  });

  it('procura também no texto extra, sem misturar com o nome', () => {
    const familiares = [
      { nome: 'Brasa', de: 'Trafal' },
      { nome: 'Fagulha', de: null },
    ];
    const achar = (busca: string) => filtrarPorNome(familiares, busca, (f) => f.de).map((f) => f.nome);
    expect(achar('TRAFAL')).toEqual(['Brasa']);
    expect(achar('fagu')).toEqual(['Fagulha']);
    expect(achar('brasa trafal')).toEqual([]);
    expect(filtrarPorNome(familiares, 'trafal')).toEqual([]);
  });

  it('filtros em pílulas: valem junto com a busca, e o primeiro é o do começo', () => {
    const npcs = [
      { nome: 'Dragão', liberado: true },
      { nome: 'Dragoa', liberado: false },
      { nome: 'Capitã', liberado: true },
    ];
    const lista = (estado: Partial<EstadoLista>) =>
      renderToStaticMarkup(
        <ListaPaginada
          itens={npcs}
          chave={(npc) => npc.nome}
          renderizarItem={(npc) => npc.nome}
          filtros={[
            { id: 'todos', rotulo: 'Todos' },
            { id: 'liberados', rotulo: 'Liberados', aceita: (npc) => npc.liberado },
          ]}
          {...com(estado)}
        />,
      );
    expect(lista({})).toContain('aria-pressed="true">Todos<');
    expect(lista({})).toContain('>3 familiares<');

    const liberados = lista({ filtro: 'liberados' });
    expect(liberados).toContain('aria-pressed="true">Liberados<');
    expect(liberados).toContain('aria-pressed="false">Todos<');
    expect(liberados).toContain('>2 de 3<');
    expect(liberados).not.toContain('Dragoa');
    expect(lista({ filtro: 'liberados', busca: 'drag' })).toContain('>1 de 3<');
  });

  it('com limite, o campo de busca só aparece acima dele ou com algo digitado', () => {
    const lista = (quantos: number, busca = '') =>
      renderToStaticMarkup(
        <ListaPaginada
          itens={itens.slice(0, quantos)}
          chave={(item) => item.id}
          renderizarItem={(item) => item.nome}
          buscaAcimaDe={8}
          {...com({ busca })}
        />,
      );
    expect(lista(8)).not.toContain('type="search"');
    expect(lista(9)).toContain('type="search"');
    expect(lista(8, 'joao')).toContain('type="search"');
  });
});
