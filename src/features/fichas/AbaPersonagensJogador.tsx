import { useEffect, useState } from 'react';
import { ListaPaginada } from '../../shared/ListaPaginada';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { FichaNpcLeitura } from './FichaNpcLeitura';
import { FichaPcLiberada } from './FichaPcLiberada';
import { CorAmeacaChip } from './CorAmeaca';
import { listarNpcsJogador, listarPcsJogador, type NpcListaItem } from './npcsJogador';

type TipoPersonagem = 'jogadores' | 'npcs';

export function AbaPersonagensJogador({ email }: { email: string }) {
  const [aba, setAba] = useState<TipoPersonagem>('jogadores');
  const [npcs, setNpcs] = useState<NpcListaItem[] | null>(null);
  const [pcs, setPcs] = useState<NpcListaItem[] | null>(null);
  const [selecionado, setSelecionado] = useState<{ item: NpcListaItem; tipo: TipoPersonagem } | null>(null);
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
    listarPcsJogador()
      .then((lista) => {
        if (ativo) setPcs(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, []);

  if (selecionado) {
    const ficha = { id: selecionado.item.id, nome: selecionado.item.nome };
    return selecionado.tipo === 'npcs' ? (
      <FichaNpcLeitura personagem={ficha} onVoltar={() => setSelecionado(null)} />
    ) : (
      <FichaPcLiberada personagem={ficha} emailVisitante={email} onVoltar={() => setSelecionado(null)} />
    );
  }

  const carregando = aba === 'jogadores' ? pcs === null : npcs === null;
  const itens = aba === 'jogadores' ? (pcs ?? []) : (npcs ?? []);

  if (carregando) {
    return (
      <section className="aba-fichas">
        <p>Carregando personagens...</p>
        {erro && <p role="alert">{erro}</p>}
      </section>
    );
  }

  return (
    <section className="aba-fichas">
      <nav className="abas-mestre abas-mestre--interno" aria-label="Tipos de personagem">
        <button
          type="button"
          className={aba === 'jogadores' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => setAba('jogadores')}
        >
          Jogadores
        </button>
        <button
          type="button"
          className={aba === 'npcs' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => setAba('npcs')}
        >
          NPCs
        </button>
      </nav>
      {erro && <p role="alert">{erro}</p>}
      <ListaPaginada
        itens={itens}
        chave={(item) => item.id}
        renderizarItem={(item) => (
          <button
            type="button"
            className={aba === 'npcs' ? 'ficha-item ficha-item--npc' : 'ficha-item'}
            onClick={() => setSelecionado({ item, tipo: aba })}
          >
            <ImagemFichaOuPadrao personagemId={item.id} papel="icone" />
            <strong>{item.nome}</strong>
            <CorAmeacaChip alvoId={item.id} />
          </button>
        )}
      />
    </section>
  );
}
