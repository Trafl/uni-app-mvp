import { type PainelProps } from './registro';
import { BlocoPassivos } from '../BlocoPassivos';
import { buscarCalculo, type VisaoCalculo } from '../calculo';
import { useEffect, useState } from 'react';
import { useVersaoItens } from '../versaoItens';

export function PainelPassivos({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [visao, setVisao] = useState<VisaoCalculo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const versaoItens = useVersaoItens(personagemId);

  useEffect(() => {
    let ativo = true;
    buscarCalculo(personagemId)
      .then((dados) => {
        if (ativo && dados) setVisao(dados.visao);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => { ativo = false; };
  }, [personagemId, recarga, versaoItens]);

  if (!visao) {
    return <section className="painel">{erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}</section>;
  }

  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  return (
    <section className="painel">
      <BlocoPassivos
        personagemId={personagemId}
        visao={visao}
        bonus={[]}
        onBonusMudou={onRecarregar ?? (() => {})}
        readOnly={!podeEditar}
        comBonus={false}
        variante="cartoes"
      />
    </section>
  );
}