import { type PainelProps } from './registro';
import { EditorVersoes } from '../EditorVersoes';

export function PainelVersoes({ personagemId, onRecarregar }: PainelProps) {
  return (
    <section className="painel">
      <h3>Versões</h3>
      <EditorVersoes
        personagemId={personagemId}
        onRestaurado={onRecarregar ?? (() => {})}
      />
    </section>
  );
}