import { Coracoes } from './Coracoes';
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
    </div>
  );
}
