import type { ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type Props = {
  id: string;
  rotulo: string;
  children: ReactNode;
};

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
