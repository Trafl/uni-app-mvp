import { Parcela, Parcelas } from '../../ui/Parcela';
import { formatarInteiro, formatarPassivo, type AtributoVisao } from './calculo';
import type { CampoBonus } from './regras/bonus';
import type { ParcelaOrigem, TipoOrigem } from './regras/origens';
import './OrigensBonus.css';

// O que se lê quando não há nome: bônus sem nota ou item que quem olha não vê.
const SEM_NOME: Record<TipoOrigem, string> = {
  equipamento: 'equipamento',
  familiar: 'familiar',
  maestria: 'maestria',
  manual: 'bônus manual',
  atributo: 'atributo',
};

/** "de Espada longa", "(10%) de Anel do Vigor", "pela CON de Anel", "pela FOR a mais". */
export function textoOrigem(parcela: ParcelaOrigem): string {
  const { tipo, nome, quantia, percentual, atributos } = parcela;
  const de = `de ${nome ?? SEM_NOME[tipo]}`;
  if (atributos) {
    const pela = `pela ${atributos.join(' e ')}`;
    return tipo === 'atributo' ? `${pela} ${quantia < 0 ? 'a menos' : 'a mais'}` : `${pela} ${de}`;
  }
  return percentual === undefined
    ? de
    : `(${percentual.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%) ${de}`;
}

type PropsOrigens = {
  /** Nome do valor, para o leitor de tela: "HP máximo", "FOR". */
  de: string;
  parcelas: readonly ParcelaOrigem[];
  /** Campo de passivo; sem ele, são pontos de atributo. */
  campo?: CampoBonus;
};

export function OrigensBonus({ de, parcelas, campo }: PropsOrigens) {
  if (parcelas.length === 0) return null;
  return (
    <Parcelas rotulo={`De onde vem o bônus de ${de}`}>
      {parcelas.map((p, i) => {
        const valor = Math.abs(p.quantia);
        return (
          <Parcela
            key={i}
            origem={p.tipo}
            valor={campo ? formatarPassivo(campo, valor) : formatarInteiro(valor)}
            negativa={p.quantia < 0}
          >
            {textoOrigem(p)}
          </Parcela>
        );
      })}
    </Parcelas>
  );
}

/** Linha "Total" do cartão de um atributo. Só aparece quando algo soma ou tira. */
export function TotalAtributo({ atributo }: { atributo?: AtributoVisao }) {
  if (!atributo || atributo.parcelas.length === 0) return null;
  return (
    <div className="atributo-total">
      <p className="atributo-total__soma">
        <span>Total</span> <strong>{formatarInteiro(atributo.total)}</strong>
      </p>
      <OrigensBonus de={atributo.codigo} parcelas={atributo.parcelas} />
    </div>
  );
}
