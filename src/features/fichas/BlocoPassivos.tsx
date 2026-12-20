import type { VisaoCalculo } from './calculo';
import { formatarDecimal, formatarInteiro } from './calculo';
import { EditorBonus } from './EditorBonus';
import type { BonusFicha } from './calculo';
import { IconePixel } from '../../ui/IconePixel';
import type { NomePixelArte } from '../../ui/pixelArte';
import './Passivos.css';

type Props = {
  personagemId: string;
  visao: VisaoCalculo;
  bonus: readonly BonusFicha[];
  onBonusMudou: () => void;
  readOnly?: boolean;
  /** Falso no painel Passivos da grade: os bônus têm painel próprio. */
  comBonus?: boolean;
  /** Cartões redondos (proposta D, painel da grade) ou a tabela de conferência. */
  variante?: 'tabela' | 'cartoes';
};

const ICONE: Record<string, { nome: NomePixelArte; familia: 'sol' | 'lua' | 'vida' }> = {
  hp: { nome: 'vida', familia: 'vida' },
  estamina: { nome: 'estamina', familia: 'sol' },
  pm: { nome: 'pm', familia: 'lua' },
  carga: { nome: 'armazem', familia: 'sol' },
  velocidade: { nome: 'estamina', familia: 'sol' },
  acoes_turno: { nome: 'habilidades', familia: 'sol' },
  acoes_rapidas: { nome: 'habilidades', familia: 'lua' },
  reducao_fisica: { nome: 'cadeado-fechado', familia: 'sol' },
  reducao_magica: { nome: 'cadeado-fechado', familia: 'lua' },
};
const REDUCOES = new Set(['reducao_fisica', 'reducao_magica']);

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
export function BlocoPassivos({
  personagemId,
  visao,
  bonus,
  onBonusMudou,
  readOnly = false,
  comBonus = true,
  variante = 'tabela',
}: Props) {
  if (variante === 'cartoes') {
    return (
      <section className="bloco-passivos bloco-passivos--cartoes">
        <ul className="passivos-cartoes" aria-label="Passivos">
          <li className="passivo-cartao passivo-cartao--poder">
            <span className="passivo-cartao__icone" aria-hidden="true">
              <IconePixel nome="sol" familia="sol" tamanho={28} />
            </span>
            <span className="passivo-cartao__texto">
              <span className="passivo-cartao__rotulo">Poder total</span>
              <strong className="passivo-cartao__total">{formatarInteiro(visao.passivos.poderTotal)}</strong>
            </span>
          </li>
          {visao.linhas.map((linha) => {
            const icone = ICONE[linha.campo];
            const reducao = REDUCOES.has(linha.campo);
            return (
              <li key={linha.campo} className={`passivo-cartao passivo-cartao--${linha.campo}`}>
                {icone && (
                  <span className="passivo-cartao__icone" aria-hidden="true">
                    <IconePixel nome={icone.nome} familia={icone.familia} tamanho={24} />
                  </span>
                )}
                <span className="passivo-cartao__texto">
                  <span className="passivo-cartao__rotulo">{linha.rotulo}</span>
                  <strong className="passivo-cartao__total">{fmt(linha.campo, linha.total)}</strong>
                  <span className="passivo-cartao__conta">
                    {linha.bonus === 0
                      ? `calculado ${fmt(linha.campo, linha.calculado)}`
                      : `${fmt(linha.campo, linha.calculado)} + ${fmt(linha.campo, linha.bonus)} de bônus`}
                  </span>
                  {reducao && linha.total !== null && (
                    <span className="passivo-cartao__barra" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, Math.max(0, linha.total))}%` }} />
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {comBonus && (
          <EditorBonus personagemId={personagemId} bonus={bonus} onMudou={onBonusMudou} readOnly={readOnly} />
        )}
      </section>
    );
  }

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
