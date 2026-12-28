import { useEffect, useState } from 'react';
import { buscarCorAmeaca, buscarPoderTotal } from './ameaca';
import { formatarInteiro } from './calculo';
import { BrasaoAmeaca } from './CorAmeaca';
import { faixaParaNivelAmeaca } from './faixaAmeaca';

type Props = {
  personagemId: string;
  // PC de referência do mestre; o jogador deixa vazio (o banco usa o PC ativo).
  referenciaId?: string | null;
  // O jogador não vê o nível de ameaça do próprio PC, só o Poder total (F17.2).
  ocultarNivel?: boolean;
  /** Sobe quando a ficha muda: busca de novo sem sumir da tela. */
  recarga?: number;
};

export function ResumoAmeaca({ personagemId, referenciaId, ocultarNivel = false, recarga }: Props) {
  const [poder, setPoder] = useState<number | null>(null);
  const [nivel, setNivel] = useState<number | null>(null);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarPoderTotal(personagemId),
      ocultarNivel ? null : buscarCorAmeaca(personagemId, referenciaId),
    ])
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
  }, [personagemId, referenciaId, ocultarNivel, recarga]);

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
      {poder !== null && (
        <span className="ficha-ameaca__poder">
          Poder total <strong>{formatarInteiro(poder)}</strong>
        </span>
      )}
    </div>
  );
}
