import chroma from 'chroma-js';
import { useEffect, useState } from 'react';
import { buscarCorAmeaca, listarPcsReferencia, type PcReferencia } from './ameaca';
import { corParaNivelAmeaca } from './paletaCorAmeaca';
import { faixaParaNivelAmeaca, rotuloAmeaca } from './faixaAmeaca';
import './Ameaca.css';

// Posição das caveiras no escudo (viewBox 46×52), de 1 a 5.
const POSICOES_CAVEIRAS: Record<number, [number, number][]> = {
  1: [[23, 26]],
  2: [[15, 26], [31, 26]],
  3: [[15, 19], [31, 19], [23, 33]],
  4: [[15, 19], [31, 19], [15, 33], [31, 33]],
  5: [[15, 17], [31, 17], [23, 26], [15, 35], [31, 35]],
};

// Brasão de ameaça (F14.3): escudo na cor da spec 5.8 com 1 a 5 caveiras e o
// nome da faixa. O cartão em volta ganha a aura pelo Ameaca.css.
export function BrasaoAmeaca({
  nivel,
  tamanho = 'pequeno',
}: {
  nivel: number;
  tamanho?: 'pequeno' | 'grande';
}) {
  const faixa = faixaParaNivelAmeaca(nivel);
  const cor = corParaNivelAmeaca(nivel);
  if (!faixa || !cor) return null;
  const caveira = chroma(cor).luminance() > 0.35 ? 'var(--noite-950)' : 'var(--texto)';
  const largura = tamanho === 'grande' ? 56 : 26;
  const rotulo = rotuloAmeaca(faixa);
  return (
    <span
      className={`brasao-ameaca brasao-ameaca--${tamanho}`}
      data-faixa={faixa.chave}
      role="img"
      aria-label={rotulo}
      title={`${rotulo}. Valor: ${nivel.toFixed(2)}`}
    >
      <svg width={largura} height={(largura * 52) / 46} viewBox="0 0 46 52" aria-hidden="true">
        <path
          d="M23 2l20 7v16c0 13-9 21-20 25C12 46 3 38 3 25V9z"
          fill={cor}
          stroke="var(--faixa)"
          strokeWidth="2.5"
        />
        {POSICOES_CAVEIRAS[faixa.caveiras].map(([x, y]) => (
          <g key={`${x}-${y}`} fill={caveira}>
            <circle cx={x} cy={y - 1} r="4.2" />
            <rect x={x - 2.6} y={y + 1.5} width="5.2" height="3.4" rx="0.8" />
            <circle cx={x - 1.6} cy={y - 1.2} r="1.1" fill={cor} />
            <circle cx={x + 1.6} cy={y - 1.2} r="1.1" fill={cor} />
          </g>
        ))}
      </svg>
      <span className="brasao-ameaca__nome" aria-hidden="true">
        {faixa.nome}
      </span>
    </span>
  );
}

// Nível de ameaça de uma ficha nas listas (spec 5.8, F14.3). O valor vem do
// banco já calculado; some quando não há valor (sem referência, NPC não
// liberado etc.).
export function CorAmeacaChip({
  alvoId,
  referenciaId,
}: {
  alvoId: string;
  referenciaId?: string | null;
}) {
  const [nivel, setNivel] = useState<number | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarCorAmeaca(alvoId, referenciaId)
      .then((cor) => {
        if (ativo) setNivel(cor);
      })
      .catch(() => {
        if (ativo) setNivel(null);
      });
    return () => {
      ativo = false;
    };
  }, [alvoId, referenciaId]);

  if (nivel === null) return null;
  return <BrasaoAmeaca nivel={nivel} />;
}

// Seletor do PC de referência do mestre (spec 5.8: ele compara com qualquer PC).
export function SeletorPcReferencia({
  valor,
  onChange,
  recarga,
}: {
  valor: string;
  onChange: (id: string) => void;
  /** Sobe quando a lista de PCs muda (criado, arquivado ou apagado). */
  recarga?: number;
}) {
  const [pcs, setPcs] = useState<PcReferencia[] | null>(null);

  useEffect(() => {
    let ativo = true;
    listarPcsReferencia()
      .then((lista) => {
        if (ativo) setPcs(lista);
      })
      .catch(() => {
        if (ativo) setPcs([]);
      });
    return () => {
      ativo = false;
    };
  }, [recarga]);

  if (!pcs || pcs.length === 0) return null;
  return (
    <label className="campo ameaca-seletor">
      <span>Referência de ameaça</span>
      <select value={valor} onChange={(evento) => onChange(evento.target.value)}>
        <option value="">Escolher PC...</option>
        {pcs.map((pc) => (
          <option key={pc.id} value={pc.id}>
            {pc.nome}
            {pc.ativo ? '' : ' (arquivada)'}
          </option>
        ))}
      </select>
    </label>
  );
}
