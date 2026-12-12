export type ItemComNome = {
  nome: string;
};

const ITENS_POR_PAGINA = 20;

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

export function filtrarPorNome<T extends ItemComNome>(itens: readonly T[], busca: string): T[] {
  const termo = normalizar(busca);
  if (!termo) return [...itens];
  return itens.filter((item) => normalizar(item.nome).includes(termo));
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
