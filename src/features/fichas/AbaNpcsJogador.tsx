import { useEffect, useState } from 'react';
import { ListaPaginada } from '../../shared/ListaPaginada';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { FichaNpcLeitura } from './FichaNpcLeitura';
import { CorAmeacaChip } from './CorAmeaca';
import { listarNpcsJogador, type NpcListaItem } from './npcsJogador';

export function AbaNpcsJogador() {
  const [npcs, setNpcs] = useState<NpcListaItem[] | null>(null);
  const [selecionado, setSelecionado] = useState<NpcListaItem | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    listarNpcsJogador()
      .then((lista) => {
        if (ativo) setNpcs(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, []);

  if (selecionado) {
    return (
      <FichaNpcLeitura
        personagem={{ id: selecionado.id, nome: selecionado.nome }}
        onVoltar={() => setSelecionado(null)}
      />
    );
  }

  if (npcs === null) {
    return <section className="aba-fichas"><p>Carregando NPCs...</p>{erro && <p role="alert">{erro}</p>}</section>;
  }

  return (
    <section className="aba-fichas">
      {erro && <p role="alert">{erro}</p>}
      <ListaPaginada
        itens={npcs}
        chave={(npc) => npc.id}
        renderizarItem={(npc) => (
          <button type="button" className="ficha-item ficha-item--npc" onClick={() => setSelecionado(npc)}>
            <ImagemFichaOuPadrao personagemId={npc.id} papel="icone" />
            <strong>{npc.nome}</strong>
            <CorAmeacaChip alvoId={npc.id} />
          </button>
        )}
      />
    </section>
  );
}
