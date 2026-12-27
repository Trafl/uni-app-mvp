import { useEffect, useId, useState } from 'react';
import { ListaPaginada } from '../../shared/ListaPaginada';
import { AbasSimples, type Aba as AbaUi } from '../../ui/Abas';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { FichaNpcLeitura } from './FichaNpcLeitura';
import { FichaPcLiberada } from './FichaPcLiberada';
import { CorAmeacaChip } from './CorAmeaca';
import { listarNpcsJogador, listarPcsJogador, type NpcListaItem, type PcListaItem } from './npcsJogador';
import './Personagens.css';

type TipoPersonagem = 'jogadores' | 'npcs';

const ROTULOS: Record<TipoPersonagem, string> = { jogadores: 'Jogadores', npcs: 'NPCs' };

export function AbaPersonagensJogador({ email }: { email: string }) {
  const [aba, setAba] = useState<TipoPersonagem>('jogadores');
  const [npcs, setNpcs] = useState<NpcListaItem[] | null>(null);
  const [pcs, setPcs] = useState<PcListaItem[] | null>(null);
  const [selecionado, setSelecionado] = useState<{ item: NpcListaItem; tipo: TipoPersonagem } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const prefixo = `personagens-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    let ativo = true;
    listarNpcsJogador()
      .then((lista) => {
        if (ativo) setNpcs(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    listarPcsJogador(email)
      .then((lista) => {
        if (ativo) setPcs(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [recarga, email]);

  if (selecionado) {
    const ficha = { id: selecionado.item.id, nome: selecionado.item.nome };
    return selecionado.tipo === 'npcs' ? (
      <FichaNpcLeitura personagem={ficha} onVoltar={() => setSelecionado(null)} />
    ) : (
      <FichaPcLiberada personagem={ficha} emailVisitante={email} onVoltar={() => setSelecionado(null)} />
    );
  }

  const carregando = aba === 'jogadores' ? pcs === null : npcs === null;
  const itens: (NpcListaItem & Partial<PcListaItem>)[] = aba === 'jogadores' ? (pcs ?? []) : (npcs ?? []);

  function tentarDeNovo() {
    setErro(null);
    setNpcs(null);
    setPcs(null);
    setRecarga((valor) => valor + 1);
  }

  let conteudo;
  if (erro) {
    conteudo = (
      <Estado
        tipo="erro"
        titulo=""
        tamanho="pequeno"
        mensagem={`Não foi possível carregar os personagens: ${erro}`}
        acoes={[{ rotulo: 'Tentar de novo', onClick: tentarDeNovo }]}
      />
    );
  } else if (carregando) {
    conteudo = <EstadoCarregando mensagem="Carregando personagens..." />;
  } else {
    conteudo = (
      <ListaPaginada
        itens={itens}
        chave={(item) => item.id}
        mensagemVazia={aba === 'jogadores' ? 'Nenhum outro personagem ainda.' : undefined}
        renderizarItem={(item) => (
          <button
            type="button"
            className={`ficha-item ficha-item--com-icone${aba === 'npcs' ? ' ficha-item--npc' : ''}`}
            onClick={() => setSelecionado({ item, tipo: aba })}
          >
            <ImagemFichaOuPadrao personagemId={item.id} papel="icone" />
            <strong>{item.nome}</strong>
            {/* O jogador não vê a ameaça do próprio PC (F17.2). */}
            {!item.proprio && <CorAmeacaChip alvoId={item.id} />}
          </button>
        )}
      />
    );
  }

  const abas: AbaUi[] = (Object.keys(ROTULOS) as TipoPersonagem[]).map((valor) => ({
    id: `${prefixo}-${valor}`,
    rotulo: ROTULOS[valor],
    conteudo,
  }));

  return (
    <section className="aba-fichas">
      <h2 className="aba-fichas__titulo">
        <IconePixel nome="ficha" tamanho={24} />
        Personagens
      </h2>
      <div className="aba-fichas__abas">
        <AbasSimples
          abas={abas}
          ativa={`${prefixo}-${aba}`}
          onMudar={(id) => setAba(id.endsWith('-npcs') ? 'npcs' : 'jogadores')}
          variante="pills"
          tamanho="pequeno"
        />
      </div>
    </section>
  );
}
