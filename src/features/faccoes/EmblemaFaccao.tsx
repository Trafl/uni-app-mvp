import { useState } from 'react';
import { IconePixel } from '../../ui/IconePixel';
import { estiloDaCor, type IconeFaccao } from './faccoes';
import './Faccoes.css';

/** O ícone escolhido ou, sem ele, o estandarte na cor da facção. */
export function EmblemaFaccao({ cor, icone, grande = false }: { cor: string; icone?: IconeFaccao; grande?: boolean }) {
  const [quebrado, setQuebrado] = useState<string | null>(null);
  return (
    <span
      className={`faccao-emblema${grande ? ' faccao-emblema--grande' : ''}`}
      style={estiloDaCor(cor)}
      aria-hidden="true"
    >
      {icone && icone.url !== quebrado ? (
        <img
          className={icone.pixel ? 'faccao-emblema__pixel' : undefined}
          src={icone.url}
          alt=""
          onError={() => setQuebrado(icone.url)}
        />
      ) : (
        <IconePixel nome="faccoes" tamanho={grande ? 48 : 24} />
      )}
    </span>
  );
}
