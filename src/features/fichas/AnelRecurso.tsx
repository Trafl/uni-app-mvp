import { formatarInteiro } from './calculo';
import type { RecursoAjuste } from './ajusteRapido';

type Props = {
  recurso: RecursoAjuste;
  rotulo: string;
  /** De quem é, quando há mais de um personagem na tela. */
  de?: string;
  atual: number;
  maximo: number;
};

const RAIO = 36;
const CIRCUNFERENCIA = 2 * Math.PI * RAIO;

/** Porcentagem inteira do atual sobre o máximo, de 0 a 100 (máximo 0 = 0%). */
export function porcentagemRecurso(atual: number, maximo: number): number {
  if (maximo <= 0) return 0;
  return Math.round(Math.min(100, Math.max(0, (atual / maximo) * 100)));
}

// Anel de Vida, Estamina ou PM com a porcentagem no meio (proposta D, F14.2).
// Mantém o papel de barra de progresso, com o mesmo nome acessível de antes.
export function AnelRecurso({ recurso, rotulo, de, atual, maximo }: Props) {
  const pct = porcentagemRecurso(atual, maximo);
  const preenchido = (pct / 100) * CIRCUNFERENCIA;

  return (
    <div className={`anel-recurso anel-recurso--${recurso}`}>
      <div
        className="anel-recurso__grafico"
        role="progressbar"
        aria-valuenow={atual}
        aria-valuemin={Math.min(0, atual)}
        aria-valuemax={maximo}
        aria-valuetext={`${formatarInteiro(atual)} de ${formatarInteiro(maximo)} (${pct}%)`}
        aria-label={`${rotulo} atual${de ? ` de ${de}` : ''}`}
      >
        <svg viewBox="0 0 86 86" aria-hidden="true" focusable="false">
          <circle className="anel-recurso__trilho" cx="43" cy="43" r={RAIO} />
          <circle
            className="anel-recurso__arco"
            cx="43"
            cy="43"
            r={RAIO}
            strokeDasharray={`${preenchido} ${CIRCUNFERENCIA}`}
            transform="rotate(-90 43 43)"
          />
        </svg>
        <span className="anel-recurso__pct" aria-hidden="true">{pct}%</span>
      </div>
      <span className="anel-recurso__nome">{rotulo}</span>
      <span className="anel-recurso__valores">
        {formatarInteiro(atual)} / {formatarInteiro(maximo)}
      </span>
    </div>
  );
}
