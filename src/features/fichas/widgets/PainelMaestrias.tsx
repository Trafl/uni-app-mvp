import { type PainelProps } from './registro';
import { EditorMaestrias } from '../EditorMaestrias';

export function PainelMaestrias({ personagemId, tipoPersonagem, papel, onRecarregar }: PainelProps) {
  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  return (
    <section className="painel">
      <h3>Maestrias</h3>
      <EditorMaestrias
        personagemId={personagemId}
        tipoPersonagem={tipoPersonagem}
        onMudou={onRecarregar ?? (() => {})}
        readOnly={!podeEditar}
      />
    </section>
  );
}