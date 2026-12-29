import { useId, type CSSProperties } from 'react';
import { FRASCO_ARTE } from '../../ui/frascoArte';
import { IconePixel } from '../../ui/IconePixel';
import { formatarInteiro } from './calculo';
import { ICONE_RECURSO, type RecursoAjuste } from './ajusteRapido';

type Props = {
  recurso: RecursoAjuste;
  rotulo: string;
  /** De quem é, quando há mais de um personagem na tela. */
  de?: string;
  atual: number;
  maximo: number;
};

// Onda em degraus de 2 px, com período de 24 px (modelo aprovado). Começa um
// período antes do vidro, para o desenho andar sem mostrar a ponta.
const ONDA = `M-24 90V4${'h4v-2h4v-2h8v2h4v2h4'.repeat(6)}V90Z`;

/** Porcentagem inteira do atual sobre o máximo, de 0 a 100 (máximo 0 = 0%). */
export function porcentagemRecurso(atual: number, maximo: number): number {
  if (maximo <= 0) return 0;
  return Math.round(Math.min(100, Math.max(0, (atual / maximo) * 100)));
}

// Vida, Estamina ou PM num frasco redondo: o líquido vai até a porcentagem, que
// fica escrita no meio (F16.6). O CSS anima a onda, o nível e a marca do nível
// anterior, que é a mesma altura com atraso.
// Mantém o papel de barra de progresso, com o mesmo nome acessível de antes.
export function AnelRecurso({ recurso, rotulo, de, atual, maximo }: Props) {
  const pct = porcentagemRecurso(atual, maximo);
  const idVaso = `vaso-${useId().replace(/:/g, '')}`;
  const { camadas } = FRASCO_ARTE;

  return (
    <div className={`anel-recurso anel-recurso--${recurso}${atual < 0 ? ' anel-recurso--alerta' : ''}`}>
      <div
        className="anel-recurso__grafico"
        role="progressbar"
        aria-valuenow={atual}
        aria-valuemin={Math.min(0, atual)}
        aria-valuemax={maximo}
        aria-valuetext={`${formatarInteiro(atual)} de ${formatarInteiro(maximo)} (${pct}%)`}
        aria-label={`${rotulo} atual${de ? ` de ${de}` : ''}`}
      >
        <svg
          viewBox="0 0 86 86"
          aria-hidden="true"
          focusable="false"
          style={{ '--nivel': pct } as CSSProperties}
        >
          <clipPath id={idVaso}>
            <circle cx="43" cy="43" r="38.5" />
          </clipPath>
          <circle className="anel-recurso__fundo" cx="43" cy="43" r="39" />
          <g clipPath={`url(#${idVaso})`}>
            <rect className="anel-recurso__antes" width="86" height="90" />
            <g className="anel-recurso__nivel">
              <g transform="translate(-12 0)">
                <path className="anel-recurso__onda anel-recurso__onda--tras" d={ONDA} />
              </g>
              <path className="anel-recurso__onda" d={ONDA} />
            </g>
          </g>
          <g className="anel-recurso__vidro" transform="scale(2)" shapeRendering="crispEdges">
            <path className="anel-recurso__vidro-contorno" d={camadas.contorno} />
            <path className="anel-recurso__vidro-sombra" d={camadas.sombra} />
            <path className="anel-recurso__vidro-luz" d={camadas.luz} />
            <path className="anel-recurso__vidro-reflexo" d={camadas.reflexo} />
            <path className="anel-recurso__vidro-brilho" d={camadas.brilho} />
          </g>
        </svg>
        <span className="anel-recurso__pct" aria-hidden="true">{pct}%</span>
      </div>
      <span className="anel-recurso__nome">
        <IconePixel nome={ICONE_RECURSO[recurso].nome} familia={ICONE_RECURSO[recurso].familia} tamanho={16} />
        {rotulo}
      </span>
      <span className="anel-recurso__valores">
        {formatarInteiro(atual)} / {formatarInteiro(maximo)}
      </span>
    </div>
  );
}
