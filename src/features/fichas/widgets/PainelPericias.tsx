import { type PainelProps } from './registro';
import { EditorPericias } from '../EditorPericias';

export function PainelPericias({ personagemId, tipoPersonagem, papel }: PainelProps) {
  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  return (
    <section className="painel">
      <h3>Perícias</h3>
      <EditorPericias
        personagemId={personagemId}
        tipoPersonagem={tipoPersonagem}
        readOnly={!podeEditar}
      />
    </section>
  );
}