import { useId, type ReactNode } from 'react';
import './Chave.css';

export type PropsChave = {
  nome: string;
  ajuda: ReactNode;
  ligada: boolean;
  /** Não pode ser usada agora; a explicação vai em `ajuda`. */
  parada?: boolean;
  /** Ids de outros textos que explicam a chave. */
  descritaPor?: string;
  onMudar: (ligada: boolean) => void;
};

/** Chave de liga e desliga, que vale na hora. Quem usa guarda o estado. */
export function Chave({ nome, ajuda, ligada, parada = false, descritaPor, onMudar }: PropsChave) {
  const id = useId();
  return (
    <label className={`chave${parada ? ' chave--parada' : ''}`}>
      <span className="chave__texto">
        <span className="chave__nome">{nome}</span>
        <span className="chave__ajuda" id={`${id}-ajuda`}>{ajuda}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="chave__entrada"
        aria-label={nome}
        aria-describedby={[`${id}-ajuda`, descritaPor].filter(Boolean).join(' ')}
        aria-disabled={parada || undefined}
        checked={ligada}
        onChange={(evento) => {
          if (!parada) onMudar(evento.target.checked);
        }}
      />
      <span className="chave__trilho" aria-hidden="true" />
    </label>
  );
}
