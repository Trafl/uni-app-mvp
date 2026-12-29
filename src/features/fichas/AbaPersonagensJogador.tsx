import { useEffect, useId, useState } from 'react';
import { ListaPaginada, LISTA_INICIAL } from '../../shared/ListaPaginada';
import type { NomeDaLista } from '../../shared/paginacaoLista';
import { AbasSimples, type Aba as AbaUi } from '../../ui/Abas';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { FichaNpcLeitura } from './FichaNpcLeitura';
import { FichaPcLiberada } from './FichaPcLiberada';
import { BotaoLegendaAmeaca } from './LegendaAmeaca';
import { LinhaPersonagem } from './LinhaPersonagem';
import { listarNpcsJogador, listarPcsJogador, type NpcListaItem, type PcListaItem } from './npcsJogador';
import './Personagens.css';

type TipoPersonagem = 'jogadores' | 'npcs' | 'arquivados';

const ROTULOS: Record<TipoPersonagem, string> = { jogadores: 'Jogadores', npcs: 'NPCs', arquivados: 'Arquivados' };
const NOME_DA_LISTA: Record<TipoPersonagem, NomeDaLista> = {
  jogadores: { um: 'jogador', varios: 'jogadores' },
  npcs: { um: 'NPC', varios: 'NPCs' },
  arquivados: { um: 'arquivado', varios: 'arquivados' },
};
const LISTA_VAZIA: Record<TipoPersonagem, string> = {
  jogadores: 'Nenhum outro personagem ainda.',
  npcs: 'Nenhum NPC liberado ainda.',
  arquivados: 'Nenhum personagem arquivado.',
};

export function AbaPersonagensJogador({ email }: { email: string }) {
  const [aba, setAba] = useState<TipoPersonagem>('jogadores');
  // Fica aqui para continuar igual ao abrir uma ficha e voltar (F17.8).
  const [lista, setLista] = useState(LISTA_INICIAL);
  const [npcs, setNpcs] = useState<NpcListaItem[] | null>(null);
  const [pcs, setPcs] = useState<PcListaItem[] | null>(null);
  const [selecionado, setSelecionado] = useState<{ item: NpcListaItem; tipo: TipoPersonagem } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const prefixo = `personagens-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    let ativo = true;
    listarNpcsJogador()
      .then((itens) => {
        if (ativo) setNpcs(itens);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    listarPcsJogador(email)
      .then((itens) => {
        if (ativo) setPcs(itens);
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
      <FichaPcLiberada
        personagem={ficha}
        emailVisitante={email}
        rotuloVoltar="Voltar para Personagens"
        onVoltar={() => setSelecionado(null)}
      />
    );
  }

  const carregando = aba === 'npcs' ? npcs === null : pcs === null;
  const itens: (NpcListaItem & Partial<PcListaItem>)[] =
    aba === 'npcs' ? (npcs ?? []) : (pcs ?? []).filter((pc) => pc.ativo === (aba === 'jogadores'));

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
        estado={lista}
        onMudar={setLista}
        nome={NOME_DA_LISTA[aba]}
        chave={(item) => item.id}
        mensagemVazia={LISTA_VAZIA[aba]}
        renderizarItem={(item) => (
          // O PC vivo de quem olha não está aqui, e o morto não leva brasão: a
          // ameaça do próprio PC nunca aparece (F17.2).
          <LinhaPersonagem
            personagem={item}
            morto={aba === 'arquivados'}
            notaMorto={item.proprio ? 'Seu personagem' : undefined}
            className={aba === 'npcs' ? 'ficha-item--npc' : undefined}
            onAbrir={() => setSelecionado({ item, tipo: aba })}
          />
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
        <IconePixel nome="personagens" tamanho={24} />
        Personagens
      </h2>
      <BotaoLegendaAmeaca />
      <div className="aba-fichas__abas">
        <AbasSimples
          abas={abas}
          ativa={`${prefixo}-${aba}`}
          onMudar={(id) => {
            setAba(id.slice(prefixo.length + 1) as TipoPersonagem);
            // Cada aba começa com a busca vazia, na primeira página.
            setLista(LISTA_INICIAL);
          }}
          variante="pills"
          tamanho="pequeno"
        />
      </div>
    </section>
  );
}
