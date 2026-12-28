import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type ScreenReaderInstructions,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { PainelProps } from './widgets/registro';
import type { Tamanho } from './layoutFicha';
import { vizinho } from './layoutFicha';
import { Secao } from '../../ui/Secao';
import { IconePixel } from '../../ui/IconePixel';
import './GradePainel.css';

type PainelComponente = React.ComponentType<PainelProps>;

type PainelRenderProps = {
  id: string;
  titulo: string;
  Componente: PainelComponente;
  props: PainelProps;
  layout: { tamanho: Tamanho; recolhido: boolean };
};

type Props = {
  painis: PainelRenderProps[];
  layoutLiberado?: boolean;
  /** Arranjo do modelo para a ordem padrão: Passivos e Bônus empilhados ao lado de Recursos. */
  arranjo?: 'resumo';
  /** O painel `ativo` passa para a posição de `sobre`. */
  onMover?: (ativo: string, sobre: string) => void;
  onRedimensionar?: (id: string, tamanho: Tamanho) => void;
  onDefinirRecolhido?: (id: string, recolhido: boolean) => void;
  onRestaurarPadrao?: () => void;
  onConcluir?: () => void;
};

const TAMANHOS: Tamanho[] = ['S', 'M', 'L'];

// Textos do @dnd-kit para leitor de tela (padrão dele é em inglês).
const INSTRUCOES: ScreenReaderInstructions = {
  draggable:
    'Para mover o painel, aperte Espaço. Use as setas para escolher o lugar, Espaço para soltar e Esc para cancelar.',
};

function anuncios(tituloDe: (id: string) => string): Announcements {
  return {
    onDragStart: ({ active }) => `Painel ${tituloDe(String(active.id))} pego.`,
    onDragOver: ({ active, over }) =>
      over ? `Painel ${tituloDe(String(active.id))} sobre ${tituloDe(String(over.id))}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `Painel ${tituloDe(String(active.id))} solto no lugar de ${tituloDe(String(over.id))}.`
        : `Painel ${tituloDe(String(active.id))} solto.`,
    onDragCancel: ({ active }) => `Movimento do painel ${tituloDe(String(active.id))} cancelado.`,
  };
}

export function GradePainel({
  painis,
  layoutLiberado = false,
  arranjo,
  onMover,
  onRedimensionar,
  onDefinirRecolhido,
  onRestaurarPadrao,
  onConcluir,
}: Props) {
  const sensores = useSensors(
    // Distância mínima: um clique na alça não vira arrasto.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (painis.length === 0) {
    return (
      <div className="grade-painel grade-painel--vazia" role="status" aria-label="Nenhum painel disponível">
        <p className="grade-painel__vazio">Nenhum painel disponível para esta aba.</p>
      </div>
    );
  }

  const ids = painis.map((p) => p.id);
  const titulos = new Map(painis.map((p) => [p.id, p.titulo]));
  const tituloDe = (id: string) => titulos.get(id) ?? id;

  function aoSoltar({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) onMover?.(String(active.id), String(over.id));
  }

  function moverPara(id: string, direcao: 'cima' | 'baixo') {
    const alvo = vizinho(ids, id, direcao);
    if (alvo) onMover?.(id, alvo);
  }

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={closestCenter}
      onDragEnd={aoSoltar}
      accessibility={{ screenReaderInstructions: INSTRUCOES, announcements: anuncios(tituloDe) }}
    >
      <SortableContext items={ids} strategy={rectSortingStrategy} disabled={!layoutLiberado}>
        <div
          className={`grade-painel${layoutLiberado ? ' grade-painel--liberado' : ''}${arranjo ? ` grade-painel--${arranjo}` : ''}`}
          role="region"
          aria-label="Painéis da ficha"
        >
          {painis.map(({ id, titulo, Componente, props, layout }, i) => (
            <PainelOrdenavel
              key={props.personagemId + '-' + id}
              id={id}
              titulo={titulo}
              Componente={Componente}
              props={props}
              layout={layout}
              layoutLiberado={layoutLiberado}
              primeiro={i === 0}
              ultimo={i === painis.length - 1}
              onSubir={() => moverPara(id, 'cima')}
              onDescer={() => moverPara(id, 'baixo')}
              onRedimensionar={onRedimensionar}
              onDefinirRecolhido={onDefinirRecolhido}
            />
          ))}
        </div>
      </SortableContext>
      {layoutLiberado && (
        <div className="grade-painel__barra" role="toolbar" aria-label="Edição do layout">
          <button type="button" className="botao" onClick={onRestaurarPadrao}>
            Restaurar padrão
          </button>
          <button type="button" className="botao botao--primario" onClick={onConcluir}>
            Concluir
          </button>
        </div>
      )}
    </DndContext>
  );
}

function PainelOrdenavel({
  id,
  titulo,
  Componente,
  props,
  layout,
  layoutLiberado,
  primeiro,
  ultimo,
  onSubir,
  onDescer,
  onRedimensionar,
  onDefinirRecolhido,
}: {
  id: string;
  titulo: string;
  Componente: PainelComponente;
  props: PainelProps;
  layout: { tamanho: Tamanho; recolhido: boolean };
  layoutLiberado: boolean;
  primeiro: boolean;
  ultimo: boolean;
  onSubir: () => void;
  onDescer: () => void;
  onRedimensionar?: (id: string, tamanho: Tamanho) => void;
  onDefinirRecolhido?: (id: string, recolhido: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id, disabled: !layoutLiberado });

  const classes = [
    'painel-grid',
    `painel-grid--${layout.tamanho}`,
    layout.recolhido ? 'painel-grid--recolhido' : '',
    isDragging ? 'painel-grid--arrastando' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      ref={setNodeRef}
      className={classes}
      data-painel-id={id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {layoutLiberado && (
        // Arrastar só começa pela alça: campos e rolagem do painel continuam funcionando.
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="painel-grid__alca"
          {...attributes}
          {...listeners}
          aria-label={`Mover painel ${titulo}`}
          title={`Arrastar ${titulo}`}
        >
          <IconePixel nome="alca-arrasto" tamanho={24} />
        </button>
      )}
      <Secao
        variante="cartao"
        tamanho="pequeno"
        recolhivel
        recolhida={layout.recolhido}
        onAlternar={(recolhida) => onDefinirRecolhido?.(id, recolhida)}
        titulo={titulo}
        acoes={
          layoutLiberado ? (
            <div className="painel-grid__controles">
              <button
                type="button"
                className="painel-grid__botao painel-grid__botao--ordem"
                onClick={onSubir}
                disabled={primeiro}
                aria-label={`Subir painel ${titulo}`}
              >
                Subir
              </button>
              <button
                type="button"
                className="painel-grid__botao painel-grid__botao--ordem"
                onClick={onDescer}
                disabled={ultimo}
                aria-label={`Descer painel ${titulo}`}
              >
                Descer
              </button>
              <div className="painel-grid__tamanhos" role="group" aria-label={`Tamanho do painel ${titulo}`}>
                {TAMANHOS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="painel-grid__botao painel-grid__botao--tamanho"
                    aria-pressed={layout.tamanho === t}
                    onClick={() => onRedimensionar?.(id, t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ) : undefined
        }
      >
        <Componente {...props} />
      </Secao>
    </article>
  );
}
