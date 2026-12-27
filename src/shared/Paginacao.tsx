// Paginação simples (F0.9): reusa obterPagina para fatias de 20 e mostra
// Anterior/Próxima só quando há mais de uma página.
export function Paginacao({
  pagina,
  totalPaginas,
  aoMudar,
}: {
  pagina: number;
  totalPaginas: number;
  aoMudar: (pagina: number) => void;
}) {
  if (totalPaginas <= 1) return null;
  return (
    <nav className="paginacao" aria-label="Paginação">
      <button
        type="button"
        className="botao--secundario botao--pequeno"
        disabled={pagina === 1}
        onClick={() => aoMudar(pagina - 1)}
      >
        Anterior
      </button>
      <span>Página {pagina} de {totalPaginas}</span>
      <button
        type="button"
        className="botao--secundario botao--pequeno"
        disabled={pagina === totalPaginas}
        onClick={() => aoMudar(pagina + 1)}
      >
        Próxima
      </button>
    </nav>
  );
}
