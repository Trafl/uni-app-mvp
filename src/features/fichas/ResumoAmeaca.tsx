import { useEffect, useState } from 'react';
import { buscarCorAmeaca, buscarPoderTotal } from './ameaca';
import { corParaNivelAmeaca } from './paletaCorAmeaca';

type Props = {
  personagemId: string;
};

export function ResumoAmeaca({ personagemId }: Props) {
  const [poder, setPoder] = useState<number | null>(null);
  const [nivel, setNivel] = useState<number | null>(null);

  useEffect(() => {
    let ativo = true;
    Promise.all([buscarPoderTotal(personagemId), buscarCorAmeaca(personagemId)])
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
  }, [personagemId]);

  const cor = nivel === null ? null : corParaNivelAmeaca(nivel);
  if (poder === null && cor === null) return null;

  return (
    <p className="ficha-ameaca">
      {poder !== null && <span>Poder total: {poder}</span>}
      {cor && (
        <span
          className="ficha-ameaca__cor"
          style={{ backgroundColor: cor }}
          title={`Cor de ameaça: ${nivel}`}
          aria-label="Cor de ameaça"
        />
      )}
    </p>
  );
}
