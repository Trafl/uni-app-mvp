import { Fragment, type ReactNode } from 'react';
import {
  filtrarPorNome,
  normalizar,
  obterPagina,
  textoContagem,
  type ItemComNome,
  type NomeDaLista,
} from './paginacaoLista';
import { Paginacao } from './Paginacao';
import { Estado } from '../ui/Estado';
import './ListaPaginada.css';

/** Busca, página e filtro. Ficam com quem usa a lista, e não dentro dela: a
 * lista sai da tela quando uma ficha abre, e na volta tudo continua igual. */
export type EstadoLista = {
  busca: string;
  pagina: number;
  /** Id do filtro escolhido; vazio = o primeiro. */
  filtro: string;
};

export const LISTA_INICIAL: EstadoLista = { busca: '', pagina: 1, filtro: '' };

export type FiltroLista<T> = {
  id: string;
  rotulo: string;
  /** Sem isto, o filtro mostra todos. */
  aceita?: (item: T) => boolean;
};

type Props<T extends ItemComNome> = {
  itens: readonly T[];
  chave: (item: T) => string;
  renderizarItem: (item: T) => ReactNode;
  estado: EstadoLista;
  onMudar: (estado: EstadoLista) => void;
  /** Nome do que a lista mostra, para a contagem. */
  nome: NomeDaLista;
  rotuloBusca?: string;
  /** Outro texto em que a busca procura, além do nome. */
  textoExtra?: (item: T) => string | null | undefined;
  /** Pílulas de filtro; a primeira é a que vale no começo. */
  filtros?: readonly FiltroLista<T>[];
  /** O campo de busca só aparece com mais itens do que isto. */
  buscaAcimaDe?: number;
  /** Texto da lista sem nenhum item (sem busca). */
  mensagemVazia?: string;
  /** Texto da busca ou do filtro que não achou nada. */
  mensagemSemResultado?: string;
  /** Título acima dos itens; os do mesmo grupo já vêm juntos em `itens`. */
  grupo?: (item: T) => string;
};

export function ListaPaginada<T extends ItemComNome>({
  itens,
  chave,
  renderizarItem,
  estado,
  onMudar,
  nome,
  rotuloBusca = 'Buscar por nome',
  textoExtra,
  filtros = [],
  buscaAcimaDe = 0,
  mensagemVazia = 'Nenhum item cadastrado.',
  mensagemSemResultado = 'Nenhum resultado encontrado.',
  grupo,
}: Props<T>) {
  const { busca } = estado;
  const filtro = filtros.find((opcao) => opcao.id === estado.filtro) ?? filtros[0];
  const aceita = filtro?.aceita;
  const filtrados = filtrarPorNome(aceita ? itens.filter(aceita) : itens, busca, textoExtra);
  const resultado = obterPagina(filtrados, estado.pagina);
  const reduzida = normalizar(busca) !== '' || aceita !== undefined;
  // Com algo digitado o campo fica, mesmo que a lista encolha: sem ele não
  // haveria como desfazer a busca.
  const comBusca = buscaAcimaDe === 0 || itens.length > buscaAcimaDe || busca !== '';

  return (
    <section className="lista-paginada">
      {comBusca && (
        <label className="campo lista-paginada__busca">
          <span>{rotuloBusca}</span>
          <input
            type="search"
            value={busca}
            onChange={(evento) => onMudar({ ...estado, busca: evento.target.value, pagina: 1 })}
          />
        </label>
      )}
      {filtros.length > 0 && (
        <div className="lista-paginada__filtros" role="group" aria-label="Mostrar">
          {filtros.map((opcao) => (
            <button
              key={opcao.id}
              type="button"
              className="lista-paginada__filtro"
              aria-pressed={opcao === filtro}
              onClick={() => onMudar({ ...estado, filtro: opcao.id, pagina: 1 })}
            >
              {opcao.rotulo}
            </button>
          ))}
        </div>
      )}
      <p className="lista-paginada__contagem" aria-live="polite">
        {itens.length > 0 && textoContagem(filtrados.length, itens.length, reduzida, nome)}
      </p>
      {resultado.itens.length > 0 ? (
        [...new Set(resultado.itens.map((item) => grupo?.(item)))].map((titulo) => (
          <Fragment key={titulo ?? ''}>
            {titulo && <h3 className="lista-paginada__grupo">{titulo}</h3>}
            <ul className="lista-paginada__lista">
              {resultado.itens
                .filter((item) => grupo?.(item) === titulo)
                .map((item) => (
                  <li key={chave(item)} className="lista-paginada__item">{renderizarItem(item)}</li>
                ))}
            </ul>
          </Fragment>
        ))
      ) : (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          mensagem={itens.length > 0 ? mensagemSemResultado : mensagemVazia}
        />
      )}
      <Paginacao
        pagina={resultado.pagina}
        totalPaginas={resultado.totalPaginas}
        aoMudar={(pagina) => onMudar({ ...estado, pagina })}
      />
    </section>
  );
}
