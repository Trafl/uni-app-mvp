import { type PainelProps } from './registro';
import { EditorAtributos } from '../EditorAtributos';
import { buscarAtributos } from '../atributos';
import { buscarEfeitosAtivos, buscarFichaSistema, buscarBonus, buscarMaestriasResumo, montarVisaoCalculo, type VisaoCalculo } from '../calculo';
import { useEffect, useState } from 'react';
import { useVersaoItens } from '../versaoItens';

export function PainelAtributos({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [visao, setVisao] = useState<VisaoCalculo | null>(null);
  const [atributos, setAtributos] = useState<any[]>([]);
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
      .then(([atributosData, sistema, bonus, maestrias, efeitos]) => {
        if (!ativo) return;
        setAtributos(atributosData);
        if (sistema) {
          const v = montarVisaoCalculo({ sistema, atributos: atributosData, bonus, maestrias, efeitos });
          setVisao(v);
        }
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => { ativo = false; };
  }, [personagemId, recarga, versaoItens]);

  if (!visao || !atributos.length) {
    return <section className="painel">{erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}</section>;
  }

  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  return (
    <section className="painel">
      <EditorAtributos
        personagemId={personagemId}
        atributos={atributos}
        passivos={visao.passivos}
        comEquipamento={visao.atributos}
        onSalvo={(novosAtributos) => {
          setAtributos(novosAtributos);
          onRecarregar?.();
        }}
        readOnly={!podeEditar}
        mostrarTitulo={false}
      />
    </section>
  );
}