import type { VisaoCalculo } from './calculo';
import { formatarDecimal, formatarInteiro } from './calculo';
import { EditorBonus } from './EditorBonus';
import type { BonusFicha } from './calculo';

type Props = {
  personagemId: string;
  visao: VisaoCalculo;
  bonus: readonly BonusFicha[];
  onBonusMudou: () => void;
  readOnly?: boolean;
  /** Falso no painel Passivos da grade: os bônus têm painel próprio. */
  comBonus?: boolean;
};

const DECIMAIS = new Set(['velocidade', 'reducao_fisica', 'reducao_magica']);
const SUFIXOS: Record<string, string> = {
  carga: ' kg',
  velocidade: ' m/s',
  reducao_fisica: '%',
  reducao_magica: '%',
};

function fmt(campo: string, valor: number | null): string {
  const base = DECIMAIS.has(campo) ? formatarDecimal(valor, 1) : formatarInteiro(valor);
  return valor === null ? base : `${base}${SUFIXOS[campo] ?? ''}`;
}

// Bloco de passivos calculados (spec 5.11): cada campo mostra calculado,
// soma dos bônus e total. O poder total não aceita bônus.
export function BlocoPassivos({ personagemId, visao, bonus, onBonusMudou, readOnly = false, comBonus = true }: Props) {
  return (
    <section className="bloco-passivos">
      <table className="tabela-passivos" tabIndex={0} aria-label="Passivos">
        <thead>
          <tr>
            <th>Campo</th>
            <th>Calculado</th>
            <th>Bônus</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Poder total</td>
            <td colSpan={3}>{formatarInteiro(visao.passivos.poderTotal)}</td>
          </tr>
          {visao.linhas.map((linha) => (
            <tr key={linha.campo}>
              <td>{linha.rotulo}</td>
              <td>{fmt(linha.campo, linha.calculado)}</td>
              <td>{linha.bonus === 0 ? '—' : fmt(linha.campo, linha.bonus)}</td>
              <td>{fmt(linha.campo, linha.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {comBonus && (
        <EditorBonus personagemId={personagemId} bonus={bonus} onMudou={onBonusMudou} readOnly={readOnly} />
      )}
    </section>
  );
}
