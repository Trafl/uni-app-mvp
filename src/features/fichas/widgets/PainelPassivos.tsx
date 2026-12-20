import { type PainelProps } from './registro';
import { BlocoPassivos } from '../BlocoPassivos';
import { buscarAtributos } from '../atributos';
import { buscarEfeitosAtivos, buscarFichaSistema, buscarBonus, buscarMaestriasResumo, montarVisaoCalculo, type VisaoCalculo } from '../calculo';
import { useEffect, useState } from 'react';
import { useVersaoItens } from '../versaoItens';

export function PainelPassivos({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [visao, setVisao] = useState<VisaoCalculo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const versaoItens = useVersaoItens(personagemId);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarAtributos(personagemId),
      buscarFichaSistema(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
      buscarEfeitosAtivos(personagemId),
    ])
      .then(([atributos, sistema, bonus, maestrias, efeitos]) => {
        if (!ativo) return;
        if (sistema) {
          const v = montarVisaoCalculo({ sistema, atributos, bonus, maestrias, efeitos });
          setVisao(v);
        }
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