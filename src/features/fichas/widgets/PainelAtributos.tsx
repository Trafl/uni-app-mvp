import { type PainelProps } from './registro';
import { EditorAtributos } from '../EditorAtributos';
import { buscarAtributos } from '../atributos';
import { buscarFichaSistema, buscarBonus, buscarMaestriasResumo, montarVisaoCalculo, type VisaoCalculo } from '../calculo';
import { useEffect, useState } from 'react';

export function PainelAtributos({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [visao, setVisao] = useState<VisaoCalculo | null>(null);
  const [atributos, setAtributos] = useState<any[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarAtributos(personagemId),
      buscarFichaSistema(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
    ])
      .then(([atributosData, sistema, bonus, maestrias]) => {
        if (!ativo) return;
        setAtributos(atributosData);
        if (sistema) {
          const v = montarVisaoCalculo({ sistema, atributos: atributosData, bonus, maestrias });
          setVisao(v);
        }
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => { ativo = false; };
  }, [personagemId, recarga]);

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