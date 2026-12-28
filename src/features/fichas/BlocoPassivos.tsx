import type { LinhaBonus, VisaoCalculo } from './calculo';
import { formatarInteiro, formatarPassivo, percentualReducao } from './calculo';
import { EditorBonus } from './EditorBonus';
import { OrigensBonus } from './OrigensBonus';
import { TabelaPassivos } from './TabelaPassivos';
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

const ICONE: Record<string, { nome: NomePixelArte; familia: 'sol' | 'lua' | 'vida' | 'pm' }> = {
  hp: { nome: 'vida', familia: 'vida' },
  estamina: { nome: 'estamina', familia: 'sol' },
  pm: { nome: 'pm', familia: 'pm' },
  carga: { nome: 'armazem', familia: 'sol' },
  velocidade: { nome: 'estamina', familia: 'sol' },
  acoes_turno: { nome: 'habilidades', familia: 'sol' },
  acoes_rapidas: { nome: 'habilidades', familia: 'lua' },
  reducao_fisica: { nome: 'cadeado-fechado', familia: 'sol' },
  reducao_magica: { nome: 'cadeado-fechado', familia: 'lua' },
};
const REDUCOES = new Set(['reducao_fisica', 'reducao_magica']);

const fmt = formatarPassivo;

// "calculado 60.700", "60.700 + 7.170 de bônus". Quando o total para no teto
// (PM e reduções), diz "no teto".
function conta({ campo, calculado, bonus, cortadoEm }: LinhaBonus): string {
  const texto =
    bonus === 0
      ? `calculado ${fmt(campo, calculado)}`
      : `${fmt(campo, calculado)} ${bonus < 0 ? '−' : '+'} ${fmt(campo, Math.abs(bonus))} de bônus`;
  return cortadoEm === null ? texto : `${texto}, no teto`;
}

// Bloco de passivos calculados (spec 5.11): cada campo mostra calculado,
// bônus, total e de onde veio cada parte. O poder total não aceita bônus.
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
                  <span className="passivo-cartao__conta">{conta(linha)}</span>
                  {reducao && linha.total !== null && (
                    <span className="passivo-cartao__barra" aria-hidden="true">
                      <span style={{ width: `${percentualReducao(linha.total)}%` }} />
                    </span>
                  )}
                </span>
                <OrigensBonus de={linha.rotulo} parcelas={linha.parcelas} campo={linha.campo} />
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
      <TabelaPassivos visao={visao} />
      {comBonus && (
        <EditorBonus personagemId={personagemId} bonus={bonus} onMudou={onBonusMudou} readOnly={readOnly} />
      )}
    </section>
  );
}
