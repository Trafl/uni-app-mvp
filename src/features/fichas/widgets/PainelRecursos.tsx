import { type PainelProps } from './registro';
import { BlocoRecursos } from '../BlocoRecursos';
import { buscarFichaSistema } from '../calculo';
import { buscarAtributos } from '../atributos';
import { buscarBonus } from '../calculo';
import { buscarEfeitosAtivos, buscarMaestriasResumo, montarVisaoCalculo, type VisaoCalculo } from '../calculo';
import { useEffect, useState } from 'react';
import { useVersaoItens } from '../versaoItens';

export function PainelRecursos({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [sistema, setSistema] = useState<any>(null);
  const [visao, setVisao] = useState<VisaoCalculo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const versaoItens = useVersaoItens(personagemId);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarFichaSistema(personagemId),
      buscarAtributos(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
      buscarEfeitosAtivos(personagemId),
    ])
      .then(([sistemaData, atributos, bonus, maestrias, efeitos]) => {
        if (!ativo) return;
        setSistema(sistemaData);
        if (sistemaData) {
          setVisao(montarVisaoCalculo({ sistema: sistemaData, atributos, bonus, maestrias, efeitos }));
        }
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => { ativo = false; };
  }, [personagemId, recarga, versaoItens]);

  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  if (!sistema || !visao) {
    return <section className="painel">{erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}</section>;
  }

  return (
    <BlocoRecursos
      personagemId={personagemId}
      sistema={sistema}
      visao={visao}
      onSalvo={onRecarregar ?? (() => {})}
      readOnly={!podeEditar}
      mostrarTitulo={false}
    />
  );
}