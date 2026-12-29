import { Parcela, Parcelas } from '../../ui/Parcela';
import { formatarInteiro, type VisaoCalculo } from './calculo';
import { coisasDivididas, faixasAfinidade, formatarPorcento, ROTULO_RECURSO_DIVISAO } from './divisaoVinculo';
import type { Familiar } from './familiares';
import { bonusAfinidade, RECURSOS_DIVISAO } from './regras/divisao';
import { somarParcelas, type ParcelaOrigem } from './regras/origens';
import { AFINIDADE_A_CADA, AFINIDADE_MAX } from './regras/tabelas';

/** O que um familiar dá à ficha: cada atributo e o máximo de Vida, Estamina e PM. */
export function ganhosDoFamiliar(visao: VisaoCalculo, familiarId: string): { rotulo: string; quantia: number }[] {
  const doFamiliar = (parcelas: readonly ParcelaOrigem[]) =>
    somarParcelas(parcelas.filter((p) => p.tipo === 'familiar' && p.deId === familiarId));
  return [
    ...visao.atributos.map((a) => ({ rotulo: a.codigo as string, quantia: doFamiliar(a.parcelas) })),
    ...RECURSOS_DIVISAO.map((r) => ({
      rotulo: `${ROTULO_RECURSO_DIVISAO[r]} máx.`,
      quantia: doFamiliar(visao.linhas.find((l) => l.campo === r)?.parcelas ?? []),
    })),
  ].filter((g) => g.quantia !== 0);
}

type Props = {
  familiar: Familiar;
  dono: string;
  /** A conta da ficha de quem o familiar acompanha; nula enquanto carrega. */
  visao: VisaoCalculo | null;
};

/** "O que este vínculo dá", no cartão da aba Familiares (F17.10). */
export function OqueVinculoDa({ familiar, dono, visao }: Props) {
  const { nome, afinidade, divisao } = familiar;
  const bonus = afinidade === null ? null : bonusAfinidade(afinidade);
  const ganhos = visao ? ganhosDoFamiliar(visao, familiar.id) : [];
  const coisas = divisao.porcentagem > 0 ? coisasDivididas(divisao.alvos) : '';

  return (
    <div className="vinculo-da" role="group" aria-label={`O que o vínculo com ${nome} dá`}>
      <span className="vinculo-da__legenda">O que este vínculo dá</span>
      {afinidade !== null && (
        <div className="vinculo-da__bloco">
          <h4>
            Bônus de afinidade <span className="vinculo-da__pilula">{afinidade} de {AFINIDADE_MAX}</span>
          </h4>
          {bonus ? (
            <ul>
              <li>
                <strong>{formatarPorcento(bonus.dano)}</strong> de dano em habilidades conjuntas
              </li>
              <li>
                <strong>{formatarPorcento(bonus.multiplicador)}</strong> nos multiplicadores de dano e de defesa, em
                combate juntos
              </li>
            </ul>
          ) : (
            <p>Ainda sem bônus. O primeiro vem com a afinidade {AFINIDADE_A_CADA}.</p>
          )}
        </div>
      )}
      <div className="vinculo-da__bloco">
        <h4>
          Divisão de status{' '}
          {divisao.ligada && <span className="vinculo-da__pilula">{divisao.porcentagem}%</span>}
        </h4>
        {!divisao.ligada && <p>Este vínculo não divide status.</p>}
        {divisao.ligada && visao && (
          ganhos.length > 0 ? (
            <>
              <p>{dono} recebe de {nome}:</p>
              <Parcelas rotulo={`O que ${dono} recebe de ${nome}`}>
                {ganhos.map(({ rotulo, quantia }) => (
                  <Parcela
                    key={rotulo}
                    origem="familiar"
                    valor={formatarInteiro(Math.abs(quantia))}
                    negativa={quantia < 0}
                  >
                    {rotulo}
                  </Parcela>
                ))}
              </Parcelas>
            </>
          ) : (
            <p>{dono} não recebe status de {nome}.</p>
          )
        )}
        {divisao.ligada && divisao.sentido !== 'da' && coisas && (
          <p>
            {nome} recebe de {dono} {divisao.porcentagem}% {coisas}. Os valores estão na ficha dele.
          </p>
        )}
      </div>
    </div>
  );
}

/** A regra e a tabela das faixas, no alto da aba Familiares. */
export function RegraAfinidade() {
  return (
    <>
      <p className="familiares__regra">
        Os bônus de afinidade de familiares diferentes não somam: no combate vale o de um só.
      </p>
      <details className="familiares__faixas">
        <summary>Tabela do bônus de afinidade</summary>
        <table className="tabela-passivos">
          <thead>
            <tr>
              <th scope="col">Afinidade</th>
              <th scope="col">Habilidade conjunta</th>
              <th scope="col">Multiplicadores</th>
            </tr>
          </thead>
          <tbody>
            {faixasAfinidade().map(({ rotulo, afinidade }) => {
              const bonus = bonusAfinidade(afinidade);
              return (
                <tr key={rotulo}>
                  <td>{rotulo}</td>
                  <td>{bonus ? formatarPorcento(bonus.dano) : 'nada'}</td>
                  <td>{bonus ? formatarPorcento(bonus.multiplicador) : 'nada'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </>
  );
}
