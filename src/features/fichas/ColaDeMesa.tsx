import { formatarInteiro, formatarMultiplicador } from './calculo';
import {
  ACOES_POR_TURNO_DADO,
  BONUS_EFETIVO,
  CATEGORIAS_ENERGIA,
  CUSTO_REAL_PM,
  CUSTOS_ESTAMINA,
  DADOS,
  FATOR_NIVEL,
  MULTIPLICADOR,
  RECUPERACAO_PM,
  RECUPERACAO_PM_DADO,
} from './regras/tabelas';

const ROTULOS_ESTAMINA = [
  'Ação física',
  'Ação mágica de origem física',
  'Ação mágica de origem externa que envolve o corpo',
  'Defesa ou esquiva',
  'Ação puramente mágica',
] as const;

// Cola de mesa (spec 5.13): tabelas do Códice em leitura, sem dado do
// personagem. É a seção "Consulta de mesa" da gaveta Cálculos (F17.7).
export function ColaDeMesa() {
  return (
    <div className="cola-mesa">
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
                <td>{dado}</td>
                <td>{formatarMultiplicador(MULTIPLICADOR[dado])}</td>
                <td>+{formatarInteiro(BONUS_EFETIVO[dado])}</td>
                <td>{formatarInteiro(ACOES_POR_TURNO_DADO[dado])}</td>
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
                <td>{formatarInteiro(CUSTOS_ESTAMINA[indice])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="tabela-passivos" tabIndex={0} aria-label="Custo real de PM">
          <thead>
            <tr>
              <th>Categoria</th>
              <th>Custo real de PM</th>
            </tr>
          </thead>
          <tbody>
            {CATEGORIAS_ENERGIA.map((categoria) => (
              <tr key={categoria}>
                <td>{categoria}</td>
                <td>{formatarInteiro(CUSTO_REAL_PM[categoria])}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="texto-suave">
        Dano mágico: (rolagem de VON + rolagem de INT) × multiplicador do menor dos dois dados ×
        Fator do Nível × % de PM usada.
      </p>
      <div className="cola-mesa__grade">
        <table className="tabela-passivos" tabIndex={0} aria-label="Fator do Nível">
          <thead>
            <tr>
              <th>Nível energético</th>
              <th>Fator do Nível</th>
            </tr>
          </thead>
          <tbody>
            {FATOR_NIVEL.map((fator, nivel) => (
              <tr key={nivel}>
                <td>{nivel}</td>
                <td>{formatarInteiro(fator)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="texto-suave">
        Recuperação de PM por turno, em % do PM total:{' '}
        {`${formatarInteiro(RECUPERACAO_PM.porNivel)}% × nível energético + valor do dado de VON + valor do dado de INT.`}
      </p>
      <p className="texto-suave">
        {`Em batalha não recupera. Fora dela, começa depois de ${formatarInteiro(RECUPERACAO_PM.turnosDeEspera)} turnos sem atacar nem ser atacado; se esconder conta.`}
      </p>
      <p className="texto-suave">
        {`Descanso curto (cerca de ${formatarInteiro(RECUPERACAO_PM.turnosDescansoCurto)} turnos) recupera ${formatarInteiro(RECUPERACAO_PM.descansoCurto)}% do PM total. Descanso longo (uma sessão inteira fora de combate), quase tudo. A partir de ${formatarInteiro(RECUPERACAO_PM.sessoesParaTudo)} sessões, tudo.`}
      </p>
      <div className="cola-mesa__grade">
        <table className="tabela-passivos" tabIndex={0} aria-label="Recuperação de PM">
          <thead>
            <tr>
              <th>Dado de VON ou INT</th>
              <th>PM por turno</th>
            </tr>
          </thead>
          <tbody>
            {DADOS.map((dado) => (
              <tr key={dado}>
                <td>{dado}</td>
                <td>{formatarInteiro(RECUPERACAO_PM_DADO[dado])}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
