import type { ReactNode } from 'react';
import type { CollisionDetection } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type Props = {
  id: string;
  rotulo: string;
  children: ReactNode;
};

/** O formulário aberto é bem mais alto que os cards, e o centro dele
    não diz onde ele está: subindo vale a borda de cima, e descendo, a de baixo. */
export const colisaoPelaBorda: CollisionDetection = ({ active, collisionRect, droppableRects, droppableContainers }) => {
  const inicio = active.rect.current.initial;
  const borda = inicio && collisionRect.top > inicio.top ? 'bottom' : 'top';
  return droppableContainers
    .flatMap((alvo) => {
      const caixa = droppableRects.get(alvo.id);
      if (!caixa) return [];
      return [{ id: alvo.id, data: { droppableContainer: alvo, value: Math.abs(caixa[borda] - collisionRect[borda]) } }];
    })
    .sort((a, b) => a.data.value - b.data.value);
};

/** Sem a coluna da alça: quem usa põe a alça onde quiser, ou não mostra (cards de habilidade). */
export function ArrastavelLivre({ id, rotulo, children }: Omit<Props, 'children'> & {
  children: (alca: ReactNode) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      data-habilidade={id}
      style={{
        // Só o lugar: a escala esticaria cards de alturas diferentes.
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : undefined,
      }}
    >
      {children(
        <button
          className="edicao-habilidade__alca"
          type="button"
          aria-label={`Arrastar para reordenar ${rotulo}`}
          title={`Arrastar para reordenar ${rotulo}`}
          {...attributes}
          {...listeners}
        >
          ⋮⋮
        </button>,
      )}
    </div>
  );
}

export function Arrastavel({ id, rotulo, children }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  return (
    <div
      className="arrastavel arrastavel--item"
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : undefined,
      }}
    >
      <button
        className="arrastavel__alca"
        type="button"
        aria-label={`Arrastar para reordenar ${rotulo}`}
        title={`Arrastar para reordenar ${rotulo}`}
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <div className="arrastavel__conteudo">{children}</div>
    </div>
  );
}
