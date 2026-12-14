import { useState, type ReactNode } from 'react';
import { filtrarPorNome, obterPagina, type ItemComNome } from '../../shared/paginacaoLista';

export type ItemListavel = ItemComNome & {
  id: string;
  ativo: boolean;
  categoria: 'item' | 'equipamento';
};

type Aba = 'ativos' | 'inativos';

const ROTULOS_ABA: Record<Aba, string> = {
  ativos: 'Ativos',
  inativos: 'Inativos',
};

// Lista de itens com abas Ativos/Inativos, busca por nome e paginação de 20
// (F0.9/F4.9). Dentro da página, os itens seguem agrupados em Equipamentos e
// Itens, como nas listas da ficha e do armazém.
export function GradeItens<T extends ItemListavel>({
  itens,
  renderizarItem,
}: {
  itens: readonly T[];
  renderizarItem: (item: T) => ReactNode;
}) {
  const [aba, setAba] = useState<Aba>('ativos');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);

  const daAba = itens.filter((item) => item.ativo === (aba === 'ativos'));
  const filtrados = filtrarPorNome(daAba, busca);
  const resultado = obterPagina(filtrados, pagina);

  function trocarAba(nova: Aba) {
    setAba(nova);
    setBusca('');
    setPagina(1);
  }

  function alterarBusca(valor: string) {
    setBusca(valor);
    setPagina(1);
  }

  const equipamentos = resultado.itens.filter((item) => item.categoria === 'equipamento');
  const comuns = resultado.itens.filter((item) => item.categoria === 'item');

  function grupo(titulo: string, lista: readonly T[]) {
    if (lista.length === 0) return null;
    return (
      <section className="aba-itens__categoria">
        <h3>{titulo}</h3>
        <ul className="aba-itens__lista">
          {lista.map((item) => (
            <li key={item.id} className="aba-itens__item">
              {renderizarItem(item)}
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <div className="grade-itens">
      <div className="grade-itens__abas" role="tablist">
        {(Object.keys(ROTULOS_ABA) as Aba[]).map((valor) => (
          <button
            key={valor}
            type="button"
            role="tab"
            aria-selected={aba === valor}
            className={aba === valor ? 'botao--primario botao--pequeno' : 'botao--secundario botao--pequeno'}
            onClick={() => trocarAba(valor)}
          >
            {ROTULOS_ABA[valor]}
            {' '}({itens.filter((item) => item.ativo === (valor === 'ativos')).length})
          </button>
        ))}
      </div>
      <label className="campo grade-itens__busca">
        <span>Buscar por nome</span>
        <input
          type="search"
          value={busca}
          onChange={(evento) => alterarBusca(evento.target.value)}
        />
      </label>
      {resultado.itens.length === 0 ? (
        <p className="texto-suave" role="status">
          {busca ? 'Nenhum resultado encontrado.' : `Nenhum item ${aba}.`}
        </p>
      ) : (
        <>
          {grupo('Equipamentos', equipamentos)}
          {grupo('Itens', comuns)}
        </>
      )}
      {resultado.totalPaginas > 1 && (
        <nav className="grade-itens__paginacao" aria-label="Paginação">
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            disabled={resultado.pagina === 1}
            onClick={() => setPagina(resultado.pagina - 1)}
          >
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
    </div>
  );
}
