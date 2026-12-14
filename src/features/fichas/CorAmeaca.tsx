import { useEffect, useState } from 'react';
import { buscarCorAmeaca, listarPcsReferencia, type PcReferencia } from './ameaca';
import { corParaNivelAmeaca } from './paletaCorAmeaca';

// Ponto de cor de ameaça de uma ficha (spec 5.8). O valor vem do banco já
// calculado; some quando não há cor (sem referência, NPC não liberado etc.).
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

  const cor = nivel === null ? null : corParaNivelAmeaca(nivel);
  if (!cor) return null;
  return (
    <span
      className="cor-ameaca-chip"
      style={{ backgroundColor: cor }}
      title={`Cor de ameaça: ${nivel}`}
      aria-label="Cor de ameaça"
    />
  );
}

// Seletor do PC de referência do mestre (spec 5.8: ele compara com qualquer PC).
export function SeletorPcReferencia({
  valor,
  onChange,
}: {
  valor: string;
  onChange: (id: string) => void;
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
  }, []);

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
