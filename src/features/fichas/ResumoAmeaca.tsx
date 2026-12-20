import { useEffect, useState } from 'react';
import { buscarCorAmeaca, buscarPoderTotal } from './ameaca';
import { corParaNivelAmeaca } from './paletaCorAmeaca';

type Props = {
  personagemId: string;
  // PC de referência do mestre; o jogador deixa vazio (o banco usa o PC ativo).
  referenciaId?: string | null;
};

export function ResumoAmeaca({ personagemId, referenciaId }: Props) {
  const [poder, setPoder] = useState<number | null>(null);
  const [nivel, setNivel] = useState<number | null>(null);

  useEffect(() => {
    let ativo = true;
    Promise.all([buscarPoderTotal(personagemId), buscarCorAmeaca(personagemId, referenciaId)])
      .then(([poderTotal, cor]) => {
        if (!ativo) return;
        setPoder(poderTotal);
        setNivel(cor);
      })
      .catch(() => {
        if (ativo) {
          setPoder(null);
          setNivel(null);
        }
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, referenciaId]);

  const cor = nivel === null ? null : corParaNivelAmeaca(nivel);
  if (poder === null && cor === null) return null;

  return (
    <p className="ficha-ameaca">
      {poder !== null && <span>Poder total: {poder}</span>}
      {cor && (
        <span
          className="ficha-ameaca__cor"
          role="img"
          style={{ backgroundColor: cor }}
          title={`Cor de ameaça: ${nivel}`}
          aria-label="Cor de ameaça"
        />
      )}
    </p>
  );
}
