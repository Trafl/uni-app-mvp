import { useState, type ReactNode } from 'react';
import { filtrarPorNome, obterPagina, type ItemComNome } from './paginacaoLista';
import { Estado } from '../ui/Estado';
import './ListaPaginada.css';

type Props<T extends ItemComNome> = {
  itens: readonly T[];
  chave: (item: T) => string;
  renderizarItem: (item: T) => ReactNode;
  /** Texto da lista sem nenhum item (sem busca). */
  mensagemVazia?: string;
  /** Texto da busca que não achou nada. */
  mensagemSemResultado?: string;
  /** Busca guardada por quem usa a lista (ex.: uma só para duas abas). */
  busca?: string;
  onMudarBusca?: (busca: string) => void;
};

export function ListaPaginada<T extends ItemComNome>({
  itens,
  chave,
  renderizarItem,
  mensagemVazia = 'Nenhum item cadastrado.',
  mensagemSemResultado = 'Nenhum resultado encontrado.',
  busca: buscaDeFora,
  onMudarBusca,
}: Props<T>) {
  const [buscaPropria, setBuscaPropria] = useState('');
  const busca = buscaDeFora ?? buscaPropria;
  const [pagina, setPagina] = useState(1);
  const filtrados = filtrarPorNome(itens, busca);
  const resultado = obterPagina(filtrados, pagina);

  function alterarBusca(valor: string) {
    setBuscaPropria(valor);
    onMudarBusca?.(valor);
    setPagina(1);
  }

  return (
    <section className="lista-paginada">
      <label className="campo lista-paginada__busca">
        <span>Buscar por nome</span>
        <input
          type="search"
          value={busca}
          onChange={(evento) => alterarBusca(evento.target.value)}
        />
      </label>
      {resultado.itens.length > 0 ? (
        <ul className="lista-paginada__lista">
          {resultado.itens.map((item) => (
            <li key={chave(item)} className="lista-paginada__item">{renderizarItem(item)}</li>
          ))}
        </ul>
      ) : (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          mensagem={busca && itens.length > 0 ? mensagemSemResultado : mensagemVazia}
        />
      )}
      {resultado.totalPaginas > 1 && (
        <nav className="lista-paginada__paginacao" aria-label="Paginação">
          <button type="button" className="botao--secundario botao--pequeno" disabled={resultado.pagina === 1} onClick={() => setPagina(resultado.pagina - 1)}>
            Anterior
          </button>
          <span>Página {resultado.pagina} de {resultado.totalPaginas}</span>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            disabled={resultado.pagina === resultado.totalPaginas}
            onClick={() => setPagina(resultado.pagina + 1)}
          >
            Próxima
          </button>
        </nav>
      )}
    </section>
  );
}
