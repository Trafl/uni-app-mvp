export type ItemComNome = {
  nome: string;
};

/** Nome do que a lista mostra, para a contagem (ex.: "familiar", "familiares"). */
export type NomeDaLista = { um: string; varios: string };

const ITENS_POR_PAGINA = 20;

export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

/** Busca pelo nome e, se houver, por um texto extra (ex.: a quem o familiar está ligado). */
export function filtrarPorNome<T extends ItemComNome>(
  itens: readonly T[],
  busca: string,
  textoExtra?: (item: T) => string | null | undefined,
): T[] {
  const termo = normalizar(busca);
  if (!termo) return [...itens];
  return itens.filter(
    (item) =>
      normalizar(item.nome).includes(termo) || normalizar(textoExtra?.(item) ?? '').includes(termo),
  );
}

/** "12 familiares" com a lista inteira; "2 de 12" com busca ou filtro. */
export function textoContagem(achados: number, total: number, reduzida: boolean, nome: NomeDaLista): string {
  if (reduzida) return `${achados} de ${total}`;
  return `${total} ${total === 1 ? nome.um : nome.varios}`;
}

export function obterPagina<T>(itens: readonly T[], paginaSolicitada: number) {
  const totalPaginas = Math.ceil(itens.length / ITENS_POR_PAGINA);
  const paginaInteira = Number.isFinite(paginaSolicitada) ? Math.floor(paginaSolicitada) : 1;
  const pagina = totalPaginas === 0 ? 1 : Math.max(1, Math.min(paginaInteira, totalPaginas));
  const inicio = (pagina - 1) * ITENS_POR_PAGINA;

  return {
    itens: itens.slice(inicio, inicio + ITENS_POR_PAGINA),
    pagina,
    totalPaginas,
  };
}
