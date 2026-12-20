import { type PainelProps } from './registro';
import { AbaItensFicha } from '../AbaItensFicha';

// Sub-aba Itens da ficha: equipamentos ativos no painel de cima, os demais
// itens aqui. O jogador só vê (criar, reivindicar, ativar e transferir ficam
// na aba Itens da barra de navegação). O mestre não tem essa aba para a ficha
// e continua gerindo os itens aqui.
export function PainelItens({ personagemId, tipoPersonagem, papel, email }: PainelProps) {
  const mestre = papel === 'mestre';
  const podeEditar = mestre;
  const podeTransferir = false;
  const podeRetirar = mestre;
  const podeAlternarAtivo = mestre;
  const podeMarcarVisivel = mestre && tipoPersonagem === 'NPC';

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
        // Só para quem vê: o mestre gere tudo aqui, inclusive os equipamentos ativos.
        semEquipamentosAtivos={!mestre}
      />
    </section>
  );
}