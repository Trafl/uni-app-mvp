import { type PainelProps } from './registro';
import { EditorTextos } from '../EditorTextos';

const TEXTO_ANOTACOES = ['anotacoes'] as const;

export function PainelAnotacoes({ personagemId, papel, email }: PainelProps) {
  return (
    <section className="painel">
      <EditorTextos
        personagemId={personagemId}
        email={email}
        papel={papel}
        tipos={TEXTO_ANOTACOES}
        mostrarTitulo={false}
      />
    </section>
  );
}