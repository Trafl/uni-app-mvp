import { type PainelProps } from './registro';
import { BlocoEnergia } from '../BlocoEnergia';
import { buscarFichaSistema } from '../calculo';
import { useEffect, useState } from 'react';

export function PainelEnergia({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [sistema, setSistema] = useState<any>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarFichaSistema(personagemId)
      .then((data) => { if (ativo) setSistema(data); })
      .catch((falha: unknown) => { if (ativo) setErro(falha instanceof Error ? falha.message : String(falha)); });
    return () => { ativo = false; };
  }, [personagemId, recarga]);

  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  if (!sistema) {
    return <section className="painel">{erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}</section>;
  }

  return (
    <section className="painel">
      <BlocoEnergia
        personagemId={personagemId}
        sistema={sistema}
        onSalvo={() => { onRecarregar?.(); }}
        readOnly={!podeEditar}
        mostrarTitulo={false}
      />
    </section>
  );
}