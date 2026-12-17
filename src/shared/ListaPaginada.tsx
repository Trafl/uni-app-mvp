import { useState, type ReactNode } from 'react';
import { filtrarPorNome, obterPagina, type ItemComNome } from './paginacaoLista';

type Props<T extends ItemComNome> = {
  itens: readonly T[];
  chave: (item: T) => string;
  renderizarItem: (item: T) => ReactNode;
};

export function ListaPaginada<T extends ItemComNome>({ itens, chave, renderizarItem }: Props<T>) {
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const filtrados = filtrarPorNome(itens, busca);
  const resultado = obterPagina(filtrados, pagina);

  function alterarBusca(valor: string) {
    setBusca(valor);
    setPagina(1);
  }

  return (
    <section>
      <label>
        Buscar por nome
        <input
          type="search"
          value={busca}
          onChange={(evento) => alterarBusca(evento.target.value)}
        />
      </label>
      {resultado.itens.length > 0 ? (
        <ul>
          {resultado.itens.map((item) => (
            <li key={chave(item)}>{renderizarItem(item)}</li>
          ))}
        </ul>
      ) : (
        <p role="status">{busca ? 'Nenhum resultado encontrado.' : 'Nenhum item cadastrado.'}</p>
      )}
      {resultado.totalPaginas > 1 && (
        <nav aria-label="Paginação">
          <button type="button" disabled={resultado.pagina === 1} onClick={() => setPagina(resultado.pagina - 1)}>
            Anterior
          </button>
          <span>Página {resultado.pagina} de {resultado.totalPaginas}</span>
          <button
            type="button"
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
