import { useEffect, useState } from 'react';
import { buscarCorAmeaca, buscarPoderTotal } from './ameaca';
import { BrasaoAmeaca } from './CorAmeaca';
import { faixaParaNivelAmeaca } from './faixaAmeaca';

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

  const faixa = faixaParaNivelAmeaca(nivel);
  if (poder === null && faixa === null) return null;

  return (
    <div className="ficha-ameaca" data-faixa={faixa?.chave}>
      {faixa && nivel !== null && (
        <span className="ficha-ameaca__rotulo">
          <small>Nível de ameaça</small>
          <BrasaoAmeaca nivel={nivel} tamanho="grande" />
        </span>
      )}
      {poder !== null && <span>Poder total: {poder}</span>}
    </div>
  );
}
