import { arrayMove } from '@dnd-kit/sortable';

type ItemComId = {
  id: string;
};

export function moverItem<T extends ItemComId>(
  itens: T[],
  idAtivo: string,
  idDestino: string,
): T[] {
  const indiceOrigem = itens.findIndex((item) => item.id === idAtivo);
  const indiceDestino = itens.findIndex((item) => item.id === idDestino);
  if (indiceOrigem < 0 || indiceDestino < 0 || indiceOrigem === indiceDestino) return itens;
  return arrayMove(itens, indiceOrigem, indiceDestino);
}
