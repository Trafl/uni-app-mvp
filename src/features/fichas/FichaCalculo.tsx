import { useCallback, useEffect, useState } from 'react';
import { buscarAtributos, type AtributoFicha } from './atributos';
import {
  buscarBonus,
  buscarEfeitosAtivos,
  buscarFichaSistema,
  buscarMaestriasResumo,
  montarVisaoCalculo,
  type BonusFicha,
  type EfeitoEquipamento,
  type FichaSistema,
  type MaestriaResumo,
} from './calculo';
import { BlocoRecursos } from './BlocoRecursos';
import { BlocoPassivos } from './BlocoPassivos';
import { BlocoEnergia } from './BlocoEnergia';
import { EditorCaminhos } from './EditorCaminhos';
import { EditorAtributos } from './EditorAtributos';
import { useVersaoItens } from './versaoItens';

type Props = {
  personagemId: string;
};

type Dados = {
  atributos: AtributoFicha[];
  sistema: FichaSistema | null;
  bonus: BonusFicha[];
  maestrias: MaestriaResumo[];
  efeitos: EfeitoEquipamento[];
};

// Container da parte de sistema da ficha (spec 5.11): recursos, atributos e
// passivos compartilham o mesmo estado para o cálculo reagir na hora.
export function FichaCalculo({ personagemId }: Props) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);

  const versaoItens = useVersaoItens(personagemId);
  const recarregar = useCallback(() => setRecarga((v) => v + 1), []);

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
        if (ativo) setDados({ atributos, sistema, bonus, maestrias, efeitos });
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, recarga, versaoItens]);

  if (!dados) {
    return (
      <section>
        <h2>Recursos e passivos</h2>
        {erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}
      </section>
    );
  }

  if (!dados.sistema) {
    return (
      <section>
        <h2>Recursos e passivos</h2>
        <p role="alert">Ficha de sistema não encontrada para este personagem.</p>
      </section>
    );
  }

  const visao = montarVisaoCalculo({
    sistema: dados.sistema,
    atributos: dados.atributos,
    bonus: dados.bonus,
    maestrias: dados.maestrias,
    efeitos: dados.efeitos,
  });

  function mesclarSistema(campos: Partial<FichaSistema>) {
    setDados((atual) =>
      atual?.sistema ? { ...atual, sistema: { ...atual.sistema, ...campos } } : atual,
    );
  }

  return (
    <>
      <BlocoRecursos
        personagemId={personagemId}
        sistema={dados.sistema}
        visao={visao}
        onSalvo={mesclarSistema}
      />
      <EditorAtributos
        personagemId={personagemId}
        atributos={dados.atributos}
        passivos={visao.passivos}
        comEquipamento={visao.atributos}
        onSalvo={(atributos) => setDados((atual) => (atual ? { ...atual, atributos } : atual))}
      />
      <BlocoPassivos
        personagemId={personagemId}
        visao={visao}
        bonus={dados.bonus}
        onBonusMudou={recarregar}
      />
      <BlocoEnergia
        personagemId={personagemId}
        sistema={dados.sistema}
        energia={visao.energia}
        onSalvo={mesclarSistema}
      />
      <EditorCaminhos personagemId={personagemId} />
    </>
  );
}
