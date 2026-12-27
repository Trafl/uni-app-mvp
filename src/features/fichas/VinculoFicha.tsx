import { Coracoes } from './Coracoes';
import { formatarPorcento } from './divisaoVinculo';
import { bonusAfinidade } from './regras/divisao';
import { AFINIDADE_A_CADA } from './regras/tabelas';
import './Familiares.css';

/** Corações e nota do vínculo. O que não é de quem olha não vem do banco. */
export function CoracoesENota({ afinidade, nota }: { afinidade: number | null; nota: string | null }) {
  if (afinidade === null && !nota) return null;
  return (
    <p className="vinculo">
      {afinidade !== null && <Coracoes afinidade={afinidade} tamanho={24} />}
      {nota && <span className="vinculo__nota">{nota}</span>}
    </p>
  );
}

/** O bônus de afinidade no cabeçalho da ficha do familiar (F17.10). O app mostra e não soma. */
function BonusDoVinculo({ afinidade }: { afinidade: number }) {
  const bonus = bonusAfinidade(afinidade);
  if (!bonus) {
    return (
      <p className="bonus-vinculo">
        Bônus de afinidade: ainda nenhum. O primeiro vem com a afinidade {AFINIDADE_A_CADA}.
      </p>
    );
  }
  return (
    <p className="bonus-vinculo">
      Bônus de afinidade: <strong>{formatarPorcento(bonus.dano)}</strong> de dano em habilidade conjunta e{' '}
      <strong>{formatarPorcento(bonus.multiplicador)}</strong> nos multiplicadores, em combate juntos
    </p>
  );
}

type Props = {
  dono: string;
  afinidade: number | null;
  nota: string | null;
  /** Quem veio da ficha do dono volta tocando no nome. */
  onVoltar?: () => void;
};

// "Ligado a Fulano", no cabeçalho da ficha de um familiar (spec 5.14).
export function VinculoFicha({ dono, afinidade, nota, onVoltar }: Props) {
  return (
    <div className="vinculo-ficha">
      <p className="vinculo-ficha__ligado">
        Ligado a{' '}
        {onVoltar ? (
          <button type="button" className="vinculo-ficha__dono" onClick={onVoltar}>
            {dono}
          </button>
        ) : (
          <strong>{dono}</strong>
        )}
      </p>
      <CoracoesENota afinidade={afinidade} nota={nota} />
      {afinidade !== null && <BonusDoVinculo afinidade={afinidade} />}
    </div>
  );
}
