import { type PainelProps } from './registro';
import { EditorBonus } from '../EditorBonus';
import { buscarBonus } from '../calculo';
import { useEffect, useState } from 'react';

export function PainelBonus({ personagemId, tipoPersonagem, papel, onRecarregar, recarga }: PainelProps) {
  const [bonus, setBonus] = useState<any[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarBonus(personagemId)
      .then((data) => { if (ativo) setBonus(data); })
      .catch((falha: unknown) => { if (ativo) setErro(falha instanceof Error ? falha.message : String(falha)); });
    return () => { ativo = false; };
  }, [personagemId, recarga]);

  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  return (
    <section className="painel">
      {erro && <p role="alert">{erro}</p>}
      <EditorBonus
        personagemId={personagemId}
        bonus={bonus}
        onMudou={onRecarregar ?? (() => {})}
        readOnly={!podeEditar}
        mostrarTitulo={false}
      />
    </section>
  );
}