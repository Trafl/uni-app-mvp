import { type PainelProps } from './registro';
import { EditorVersoes } from '../EditorVersoes';

export function PainelVersoes({ personagemId, onRecarregar }: PainelProps) {
  return (
    <section className="painel">
      <EditorVersoes
        personagemId={personagemId}
        onRestaurado={onRecarregar ?? (() => {})}
        mostrarTitulo={false}
      />
    </section>
  );
}