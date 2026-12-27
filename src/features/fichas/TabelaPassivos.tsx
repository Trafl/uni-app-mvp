import { Fragment } from 'react';
import { formatarBonus, formatarInteiro, formatarPassivo, type VisaoCalculo } from './calculo';
import { OrigensBonus } from './OrigensBonus';

/** Calculado (o que a ficha dá sozinha), bônus (tudo o que vem de fora) e total. */
export function TabelaPassivos({ visao }: { visao: VisaoCalculo }) {
  return (
    <table className="tabela-passivos" tabIndex={0} aria-label="Passivos">
      <thead>
        <tr>
          <th scope="col">Campo</th>
          <th scope="col">Calculado</th>
          <th scope="col">Bônus</th>
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Poder total</td>
          <td colSpan={3}>{formatarInteiro(visao.passivos.poderTotal)}</td>
        </tr>
        {visao.linhas.map((linha) => {
          const comOrigens = linha.parcelas.length > 0;
          return (
            <Fragment key={linha.campo}>
              <tr className={comOrigens ? 'com-origens' : undefined}>
                <td>{linha.rotulo}</td>
                <td>{formatarPassivo(linha.campo, linha.calculado)}</td>
                <td>{linha.bonus === 0 ? '—' : formatarBonus(linha.campo, linha.bonus)}</td>
                <td>
                  {formatarPassivo(linha.campo, linha.total)}
                  {linha.cortadoEm !== null && ' (teto)'}
                </td>
              </tr>
              {comOrigens && (
                <tr className="linha-origens">
                  <td colSpan={4}>
                    <OrigensBonus de={linha.rotulo} parcelas={linha.parcelas} campo={linha.campo} />
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
