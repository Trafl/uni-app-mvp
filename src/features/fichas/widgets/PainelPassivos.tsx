import { type PainelProps } from './registro';
import { BlocoPassivos } from '../BlocoPassivos';
import { buscarAtributos } from '../atributos';
import { buscarFichaSistema, buscarBonus, buscarMaestriasResumo, montarVisaoCalculo, type VisaoCalculo } from '../calculo';
import { useEffect, useState } from 'react';

export function PainelPassivos({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [visao, setVisao] = useState<VisaoCalculo | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarAtributos(personagemId),
      buscarFichaSistema(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
    ])
      .then(([atributos, sistema, bonus, maestrias]) => {
        if (!ativo) return;
        if (sistema) {
          const v = montarVisaoCalculo({ sistema, atributos, bonus, maestrias });
          setVisao(v);
        }
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => { ativo = false; };
  }, [personagemId, recarga]);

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