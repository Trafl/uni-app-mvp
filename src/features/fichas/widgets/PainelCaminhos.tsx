import { type PainelProps } from './registro';
import { EditorCaminhos } from '../EditorCaminhos';

export function PainelCaminhos({ personagemId, tipoPersonagem, papel, recarga }: PainelProps) {
  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  return (
    <section className="painel">
      <EditorCaminhos personagemId={personagemId} readOnly={!podeEditar} recarga={recarga} />
    </section>
  );
}
