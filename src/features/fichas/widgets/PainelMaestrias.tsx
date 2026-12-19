import { type PainelProps } from './registro';
import { EditorMaestrias } from '../EditorMaestrias';

export function PainelMaestrias({ personagemId, tipoPersonagem, papel, onRecarregar }: PainelProps) {
  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  return (
    <section className="painel">
      <EditorMaestrias
        personagemId={personagemId}
        tipoPersonagem={tipoPersonagem}
        onMudou={onRecarregar ?? (() => {})}
        readOnly={!podeEditar}
        mostrarTitulo={false}
      />
    </section>
  );
}