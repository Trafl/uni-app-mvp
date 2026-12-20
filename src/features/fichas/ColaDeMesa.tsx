import {
  ACOES_POR_TURNO_DADO,
  BONUS_EFETIVO,
  CUSTOS_ESTAMINA,
  DADOS,
  MULTIPLICADOR,
} from './regras/tabelas';

const ROTULO_DADO = {
  D4: 'D4',
  D6: 'D6',
  D8: 'D8',
  D10: 'D10',
  D12: 'D12',
  D20: 'D20',
  D100: 'D100',
} as const;

const ROTULOS_ESTAMINA = [
  'Ação física',
  'Ação mágica de origem física',
  'Ação mágica de origem externa que envolve o corpo',
  'Ação puramente mágica',
] as const;

function formatarMultiplicador(centesimos: number): string {
  return `×${(centesimos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
}

// Cola de mesa (spec 5.13): tabelas do Códice em leitura, iguais para todos.
export function ColaDeMesa() {
  return (
    <section className="cola-mesa">
      <h2>Cola de mesa</h2>
      <p className="texto-suave">
        Fórmula de dano: (rolagem do ataque + rolagem da arma) × multiplicador. Sem maestria de
        ataque, usa FOR.
      </p>
      <div className="cola-mesa__grade">
        <table className="tabela-passivos" tabIndex={0} aria-label="Dados de ataque">
          <thead>
            <tr>
              <th>Dado</th>
              <th>Multiplicador</th>
              <th>Bônus efetivo</th>
              <th>Ações por turno</th>
            </tr>
          </thead>
          <tbody>
            {DADOS.map((dado) => (
              <tr key={dado}>
                <td>{ROTULO_DADO[dado]}</td>
                <td>{formatarMultiplicador(MULTIPLICADOR[dado])}</td>
                <td>+{BONUS_EFETIVO[dado]}</td>
                <td>{ACOES_POR_TURNO_DADO[dado]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="tabela-passivos" tabIndex={0} aria-label="Tipos de ação">
          <thead>
            <tr>
              <th>Tipo de ação</th>
              <th>Estamina</th>
            </tr>
          </thead>
          <tbody>
            {ROTULOS_ESTAMINA.map((rotulo, indice) => (
              <tr key={rotulo}>
                <td>{rotulo}</td>
                <td>{CUSTOS_ESTAMINA[indice]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
