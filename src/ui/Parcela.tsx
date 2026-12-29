import type { ReactNode } from 'react';
import { IconePixel } from './IconePixel';
import type { NomePixelArte } from './pixelArte';
import './Parcela.css';

export type OrigemParcela = 'equipamento' | 'familiar' | 'maestria' | 'manual' | 'atributo';

const ORIGEM: Record<OrigemParcela, { icone: NomePixelArte; nome: string }> = {
  equipamento: { icone: 'equipamento', nome: 'Equipamento' },
  familiar: { icone: 'familiares', nome: 'Familiar' },
  maestria: { icone: 'maestria', nome: 'Maestria' },
  manual: { icone: 'bonus-manual', nome: 'Bônus manual' },
  atributo: { icone: 'ficha', nome: 'Atributo' },
};

export type PropsParcela = {
  origem: OrigemParcela;
  /** Valor já formatado e sem sinal: "300", "4,0%". */
  valor: string;
  negativa?: boolean;
  /** De onde veio: "de Espada longa", "(10%) de Anel do Vigor". */
  children: ReactNode;
};

/** Pílula de um valor a mais, com a origem (F17.11). O sinal vai sempre escrito. */
export function Parcela({ origem, valor, negativa = false, children }: PropsParcela) {
  const { icone, nome } = ORIGEM[origem];
  return (
    <span className={`parcela${negativa ? ' parcela--menos' : ''}`} data-origem={origem}>
      <IconePixel nome={icone} familia="lua" tamanho={24} titulo={nome} />
      <span>
        {negativa ? '−' : '+'}
        {valor} {children}
      </span>
    </span>
  );
}

/** As pílulas de um valor, que quebram a linha. `rotulo` é só para o leitor de tela. */
export function Parcelas({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <span className="parcelas">
      <span className="parcelas__rotulo">{rotulo}: </span>
      {children}
    </span>
  );
}
