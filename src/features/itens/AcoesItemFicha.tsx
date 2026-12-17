import { useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import {
  enviarAviso,
  enviarAvisoMestre,
  fraseAvisoTransferencia,
  topicoTransferencia,
} from '../fichas/avisos';
import {
  entregarItem,
  listarDestinosEntrega,
  listarPcsDestino,
  retirarItem,
  transferirItem,
  type PcDestino,
} from './itens';

type Modo = 'transferir' | 'retirar' | 'entregar';

const ROTULOS: Record<Modo, { acao: string; confirmar: string }> = {
  transferir: { acao: 'Transferir', confirmar: 'Confirmar transferência' },
  retirar: { acao: 'Retirar', confirmar: 'Retirar' },
  entregar: { acao: 'Entregar', confirmar: 'Confirmar entrega' },
};

// Ações de item por papel (spec 6.4/6.5/6.7):
// - transferir: jogador passa item da própria ficha para outro PC ativo;
// - retirar: só o mestre, o item volta ao armazém;
// - entregar: só o mestre, item do armazém/NPC vai para PC ativo ou NPC
//   (simula loot; entrega a PC arquivado continua recusada pela RPC).
export function AcoesItemFicha({
  itemId,
  modo,
  excluirPcId,
  aoConcluir,
}: {
  itemId: string;
  modo: Modo;
  // PC de origem não aparece como destino (transferência para si mesmo).
  excluirPcId?: string;
  aoConcluir: () => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [pcs, setPcs] = useState<(PcDestino & { tipo?: 'PC' | 'NPC' })[] | null>(null);
  const [destino, setDestino] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!aberto || modo === 'retirar' || pcs !== null) return;
    let ativo = true;
    const carregar = modo === 'entregar' ? listarDestinosEntrega : () => listarPcsDestino(excluirPcId);
    carregar()
      .then((lista) => {
        if (ativo) setPcs(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [aberto, modo, pcs, excluirPcId]);

  async function executar() {
    setErro(null);
    setEnviando(true);
    try {
      if (modo === 'retirar') {
        await retirarItem(itemId);
      } else if (modo === 'transferir') {
        await transferirItem(itemId, destino);
        // Aviso da spec 6.4: mestre e os dois PCs recebem "X mandou algo
        // para Y." — sem nomear o item, por canal privado.
        const nomeDestino = pcs?.find((pc) => pc.id === destino)?.nome;
        if (excluirPcId && nomeDestino) {
          const { data: origem } = await supabase
            .from('personagens')
            .select('nome')
            .eq('id', excluirPcId)
            .single();
          const mensagem = fraseAvisoTransferencia(
            origem?.nome ?? 'Alguém',
            nomeDestino,
          );
          // O par recebe no canal privado; o mestre, no canal único
          // 'avisos:mestre' (um canal por par estouraria o limite do
          // Realtime conforme a campanha cresce).
          void enviarAviso(
            topicoTransferencia(excluirPcId, destino),
            mensagem,
          ).catch(() => {});
          void enviarAvisoMestre(excluirPcId, destino, mensagem).catch(() => {});
        }
      } else {
        await entregarItem(itemId, destino);
      }
      aoConcluir();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setEnviando(false);
    }
  }

  if (modo === 'retirar') {
    return (
      <span className="acoes-item">
        <button
          type="button"
          className="botao--secundario botao--pequeno"
          disabled={enviando}
          onClick={() => void executar()}
        >
          {enviando ? 'Retirando...' : ROTULOS.retirar.acao}
        </button>
        {erro && <span role="alert">{erro}</span>}
      </span>
    );
  }

  if (!aberto) {
    return (
      <button
        type="button"
        className="botao--secundario botao--pequeno"
        onClick={() => setAberto(true)}
      >
        {ROTULOS[modo].acao}
      </button>
    );
  }

  return (
    <span className="acoes-item acoes-item--aberto">
      <select
        aria-label={`Destino para ${ROTULOS[modo].acao.toLowerCase()}`}
        value={destino}
        onChange={(evento) => setDestino(evento.target.value)}
      >
        <option value="">{modo === 'entregar' ? 'Escolher PC ou NPC...' : 'Escolher PC...'}</option>
        {(pcs ?? []).map((pc) => (
          <option key={pc.id} value={pc.id}>
            {pc.nome}
            {pc.tipo === 'NPC' ? ' (NPC)' : ''}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="botao--primario botao--pequeno"
        disabled={enviando || destino === ''}
        onClick={() => void executar()}
      >
        {enviando ? 'Enviando...' : ROTULOS[modo].confirmar}
      </button>
      <button
        type="button"
        className="botao--secundario botao--pequeno"
        disabled={enviando}
        onClick={() => {
          setAberto(false);
          setDestino('');
          setErro(null);
        }}
      >
        Cancelar
      </button>
      {erro && <span role="alert">{erro}</span>}
    </span>
  );
}
