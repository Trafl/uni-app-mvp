import { type PainelProps } from './registro';
import { BlocoEnergia } from '../BlocoEnergia';
import { buscarAtributos } from '../atributos';
import {
  buscarBonus,
  buscarEfeitosAtivos,
  buscarFichaSistema,
  buscarMaestriasResumo,
  montarVisaoCalculo,
  type EnergiaCalculada,
  type FichaSistema,
} from '../calculo';
import { useVersaoItens } from '../versaoItens';
import { useEffect, useState } from 'react';

export function PainelEnergia({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [dados, setDados] = useState<{ sistema: FichaSistema; energia: EnergiaCalculada } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const versaoItens = useVersaoItens(personagemId);

  useEffect(() => {
    let ativo = true;
    // O excedente depende do PM, que vem dos atributos, do equipamento e dos bônus.
    Promise.all([
      buscarFichaSistema(personagemId),
      buscarAtributos(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
      buscarEfeitosAtivos(personagemId),
    ])
      .then(([sistema, atributos, bonus, maestrias, efeitos]) => {
        if (!ativo || !sistema) return;
        setDados({ sistema, energia: montarVisaoCalculo({ sistema, atributos, bonus, maestrias, efeitos }).energia });
      })
      .catch((falha: unknown) => { if (ativo) setErro(falha instanceof Error ? falha.message : String(falha)); });
    return () => { ativo = false; };
  }, [personagemId, recarga, versaoItens]);

  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  if (!dados) {
    return <section className="painel">{erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}</section>;
  }

  return (
    <section className="painel">
      <BlocoEnergia
        personagemId={personagemId}
        sistema={dados.sistema}
        energia={dados.energia}
        onSalvo={() => { onRecarregar?.(); }}
        readOnly={!podeEditar}
        mostrarTitulo={false}
      />
    </section>
  );
}