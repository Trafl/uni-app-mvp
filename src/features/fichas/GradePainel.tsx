import { PainelProps } from './widgets/registro';
import { Secao } from '../../ui/Secao';
import './GradePainel.css';

type PainelComponente = React.ComponentType<PainelProps>;

type PainelRenderProps = {
  id: string;
  titulo: string;
  Componente: PainelComponente;
  props: PainelProps;
  layout: { tamanho: 'S' | 'M' | 'L'; recolhido: boolean };
};

type Props = {
  painis: PainelRenderProps[];
  layoutLiberado?: boolean;
  onToggleRecolher?: (id: string) => void;
  onMover?: (id: string, direcao: 'cima' | 'baixo') => void;
  onRedimensionar?: (id: string, tamanho: 'S' | 'M' | 'L') => void;
};

export function GradePainel({
  painis,
  layoutLiberado = false,
  onToggleRecolher,
  onMover,
  onRedimensionar,
}: Props) {
  if (painis.length === 0) {
    return (
      <div className="grade-painel grade-painel--vazia" role="status" aria-label="Nenhum painel disponível">
        <p className="grade-painel__vazio">Nenhum painel disponível para esta aba.</p>
      </div>
    );
  }

  return (
    <div className={`grade-painel ${layoutLiberado ? 'grade-painel--liberado' : ''}`} role="region" aria-label="Painéis da ficha">
      {painis.map(({ id, titulo, Componente, props, layout }) => (
        <PainelWrapper
          key={props.personagemId + '-' + id}
          id={id}
          titulo={titulo}
          Componente={Componente}
          props={props}
          layout={layout}
          layoutLiberado={layoutLiberado}
          onToggleRecolher={onToggleRecolher}
          onMover={onMover}
          onRedimensionar={onRedimensionar}
        />
      ))}
    </div>
  );
}

function PainelWrapper({
  id,
  titulo,
  Componente,
  props,
  layout,
  layoutLiberado,
  onToggleRecolher,
  onMover,
  onRedimensionar,
}: {
  id: string;
  titulo: string;
  Componente: PainelComponente;
  props: PainelProps;
  layout: { tamanho: 'S' | 'M' | 'L'; recolhido: boolean };
  layoutLiberado: boolean;
  onToggleRecolher?: (id: string) => void;
  onMover?: (id: string, direcao: 'cima' | 'baixo') => void;
  onRedimensionar?: (id: string, tamanho: 'S' | 'M' | 'L') => void;
}) {
  // Título e id vêm do registro (registro.ts), não do nome do componente.
  const painelId = id;
  const tituloPainel = titulo;

  return (
    <article
      className={`painel-grid ${layout.recolhido ? 'painel-grid--recolhido' : ''} painel-grid--${layout.tamanho}`}
      data-painel-id={painelId}
      style={{
        '--painel-tamanho': layout.tamanho,
        '--painel-recolhido': layout.recolhido ? 1 : 0,
      } as React.CSSProperties}
    >
      <Secao
        variante="cartao"
        tamanho="pequeno"
        recolhivel
        recolhidaPadrao={layout.recolhido}
        onAlternar={() => onToggleRecolher?.(painelId)}
        titulo={tituloPainel}
        acoes={layoutLiberado ? (
          <div className="painel-grid__controles" aria-label="Controles do painel">
            <button
              type="button"
              className="painel-grid__botao painel-grid__botao--mover"
              onClick={() => onMover?.(painelId, 'cima')}
              title="Mover para cima"
              disabled={layout.recolhido}
              aria-label="Mover painel para cima"
            >
              ↑
            </button>
            <button
              type="button"
              className="painel-grid__botao painel-grid__botao--mover"
              onClick={() => onMover?.(painelId, 'baixo')}
              title="Mover para baixo"
              disabled={layout.recolhido}
              aria-label="Mover painel para baixo"
            >
              ↓
            </button>
            <select
              className="painel-grid__tamanho"
              value={layout.tamanho}
              onChange={(e) => onRedimensionar?.(painelId, e.target.value as 'S' | 'M' | 'L')}
              disabled={layout.recolhido}
              aria-label="Tamanho do painel"
            >
              <option value="S">S</option>
              <option value="M">M</option>
              <option value="L">L</option>
            </select>
            <button
              type="button"
              className="painel-grid__botao painel-grid__botao--recolher"
              onClick={() => onToggleRecolher?.(painelId)}
              aria-label={layout.recolhido ? 'Expandir painel' : 'Recolher painel'}
              aria-expanded={!layout.recolhido}
              title={layout.recolhido ? 'Expandir' : 'Recolher'}
            >
              {layout.recolhido ? '▶' : '▼'}
            </button>
          </div>
        ) : undefined}
      >
        <Componente {...props} />
      </Secao>
    </article>
  );
}