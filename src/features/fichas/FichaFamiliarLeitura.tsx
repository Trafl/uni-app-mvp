import { useState } from 'react';
import { CabecalhoFicha } from './CabecalhoFicha';
import { CorAmeacaChip } from './CorAmeaca';
import { ajustarRecursoFamiliar, type Familiar } from './familiares';
import { DivisaoLeitura } from './DivisaoStatus';
import { FichaNpcLeitura } from './FichaNpcLeitura';
import { VinculoFicha } from './VinculoFicha';

type Props = {
  familiar: Familiar;
  dono: { nome: string; vivo: boolean };
  onVoltar: () => void;
};

// A ficha de um familiar para o jogador do dono (spec 5.14): lê tudo e só mexe
// em Vida, Estamina e PM. O banco devolve a ficha inteira pela regra do vínculo.
export function FichaFamiliarLeitura({ familiar, dono, onVoltar }: Props) {
  const [recarga, setRecarga] = useState(0);
  const podeAjustar = dono.vivo && familiar.ativo;

  return (
    <FichaNpcLeitura
      personagem={familiar}
      onVoltar={onVoltar}
      rotuloVoltar={`Voltar para ${dono.nome}`}
      recarga={recarga}
      completa
      cabecalho={
        <>
          <CabecalhoFicha
            personagemId={familiar.id}
            nome={familiar.nome}
            tipoPersonagem={familiar.tipo}
            papel="jogador"
            morto={!familiar.ativo}
            somenteLeitura={!podeAjustar}
            vinculo={
              <VinculoFicha
                dono={dono.nome}
                afinidade={familiar.afinidade}
                nota={familiar.nota}
                onVoltar={onVoltar}
              />
            }
            gravarRecurso={(recurso, valor) => ajustarRecursoFamiliar(familiar.id, recurso, valor)}
            onRecarregar={() => setRecarga((valor) => valor + 1)}
          />
          <p className="ficha-leitura-aviso">
            {podeAjustar
              ? `Só ${familiar.tipo === 'PC' ? 'o mestre e o jogador deste personagem alteram' : 'o mestre altera'} esta ficha. Você lê tudo e usa o atalho de Vida, Estamina e PM.`
              : 'Só o mestre altera esta ficha. Você lê tudo.'}
          </p>
          <DivisaoLeitura familiar={familiar.nome} dono={dono.nome} divisao={familiar.divisao} />
          {familiar.ativo && <CorAmeacaChip alvoId={familiar.id} nome={familiar.nome} />}
        </>
      }
    />
  );
}
