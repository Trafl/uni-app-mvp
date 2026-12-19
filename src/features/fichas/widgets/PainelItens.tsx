import { type PainelProps } from './registro';
import { AbaItensFicha } from '../AbaItensFicha';

export function PainelItens({ personagemId, tipoPersonagem, papel, email }: PainelProps) {
  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');
  const podeTransferir = papel === 'jogador' && tipoPersonagem === 'PC';
  const podeRetirar = papel === 'mestre';
  const podeAlternarAtivo = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');
  const podeMarcarVisivel = papel === 'mestre' && tipoPersonagem === 'NPC';

  return (
    <section className="painel">
      <AbaItensFicha
        personagemId={personagemId}
        podeEditar={podeEditar}
        podeTransferir={podeTransferir}
        podeRetirar={podeRetirar}
        podeAlternarAtivo={podeAlternarAtivo}
        podeMarcarVisivel={podeMarcarVisivel}
        papel={papel}
        email={email}
        mostrarTitulo={false}
      />
    </section>
  );
}