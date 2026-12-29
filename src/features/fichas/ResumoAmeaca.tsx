import { useEffect, useState } from 'react';
import { buscarNivelAmeaca, buscarPoderTotal } from './ameaca';
import { formatarInteiro } from './calculo';
import { BrasaoAmeaca } from './CorAmeaca';
import { faixaParaNivelAmeaca } from './faixaAmeaca';

type Props = {
  personagemId: string;
  /** Para a legenda dizer quem está naquele nível. */
  nome: string;
  // PC de referência do mestre; o jogador deixa vazio (o banco usa o PC ativo).
  referenciaId?: string | null;
  // O jogador não vê o nível de ameaça do próprio PC, só o Poder total (F17.2).
  ocultarNivel?: boolean;
  /** Sobe quando a ficha muda: busca de novo sem sumir da tela. */
  recarga?: number;
};

export function ResumoAmeaca({ personagemId, nome, referenciaId, ocultarNivel = false, recarga }: Props) {
  const [poder, setPoder] = useState<number | null>(null);
  const [nivel, setNivel] = useState<number | null>(null);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarPoderTotal(personagemId),
      ocultarNivel ? null : buscarNivelAmeaca(personagemId, referenciaId),
    ])
      .then(([poderTotal, nivelLido]) => {
        if (!ativo) return;
        setPoder(poderTotal);
        setNivel(nivelLido);
      })
      .catch(() => {
        if (ativo) {
          setPoder(null);
          setNivel(null);
        }
      })
      .finally(() => {
        if (ativo) setCarregado(true);
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, referenciaId, ocultarNivel, recarga]);

  // Enquanto a leitura não chega, o mesmo quadro guarda o lugar, invisível: sem
  // isso o cabeçalho cresce depois e empurra a ficha inteira.
  const poderNaTela = carregado ? poder : 0;
  const nivelNaTela = carregado ? nivel : referenciaId && !ocultarNivel ? 1 : null;
  const faixa = faixaParaNivelAmeaca(nivelNaTela);
  if (poderNaTela === null && faixa === null) return null;

  return (
    <div className={`ficha-ameaca${carregado ? '' : ' ficha-ameaca--reserva'}`} data-faixa={faixa?.chave}>
      {faixa && nivelNaTela !== null && (
        <span className="ficha-ameaca__rotulo">
          <small>Nível de ameaça</small>
          <BrasaoAmeaca nivel={nivelNaTela} tamanho="grande" nome={nome} referenciaId={referenciaId} />
        </span>
      )}
      {poderNaTela !== null && (
        <span className="ficha-ameaca__poder">
          Poder total <strong>{formatarInteiro(poderNaTela)}</strong>
        </span>
      )}
    </div>
  );
}
