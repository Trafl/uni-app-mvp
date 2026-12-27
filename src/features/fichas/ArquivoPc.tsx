import { useEffect, useState } from 'react';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import {
  apagarPc,
  contarItensPc,
  desarquivarPc,
  itensNaFicha,
  itensVoltaram,
  marcarMortePc,
  type FichaPcResumo,
} from './fichasMestre';
import { useVersaoItens } from './versaoItens';
import './Personagens.css';

// Arquivo de PCs do mestre (F17.1): marcar como morto, desarquivar e apagar.

export type GrupoFichas = 'ativas' | 'arquivadas';
export type AcaoArquivo = 'morte' | 'desarquivar' | 'apagar';
export type PedidoArquivo = {
  acao: AcaoArquivo;
  ficha: FichaPcResumo;
  /** PC vivo do mesmo jogador: impede desarquivar. */
  pcAtivo?: FichaPcResumo;
};

// Dentro da ficha aberta: as mesmas ações da linha das Arquivadas, ou "Marcar
// como morto" para quem está vivo.
export function CartaoArquivoPc({
  ficha,
  onPedir,
}: {
  ficha: FichaPcResumo;
  onPedir: (acao: AcaoArquivo) => void;
}) {
  // O mestre pode retirar itens com a ficha aberta.
  const versaoItens = useVersaoItens(ficha.id);
  const [itens, setItens] = useState(ficha.itens);

  useEffect(() => {
    if (ficha.ativo) return;
    let ativo = true;
    contarItensPc(ficha.id)
      .then((total) => {
        if (ativo) setItens(total);
      })
      .catch(() => {
        // Fica o número da lista; o diálogo conta de novo antes de agir.
      });
    return () => {
      ativo = false;
    };
  }, [ficha.id, ficha.ativo, versaoItens]);

  if (ficha.ativo) {
    return (
      <section className="ficha-arquivo" aria-label="Arquivar a ficha">
        <p>
          Marcar como morto arquiva a ficha: ela sai da lista dos vivos, ganha a marca de morto e fica só para
          leitura do jogador.
        </p>
        <div className="ficha-arquivo__acoes">
          <button type="button" className="botao--perigo" aria-haspopup="dialog" onClick={() => onPedir('morte')}>
            Marcar como morto
          </button>
        </div>
      </section>
    );
  }
  return (
    <section className="ficha-arquivo" aria-label="Ficha arquivada">
      <p>Ficha arquivada. {itensNaFicha(itens)}.</p>
      <div className="ficha-arquivo__acoes">
        <button type="button" className="botao--secundario" aria-haspopup="dialog" onClick={() => onPedir('desarquivar')}>
          Desarquivar
        </button>
        <button type="button" className="botao--perigo" aria-haspopup="dialog" onClick={() => onPedir('apagar')}>
          Apagar
        </button>
      </div>
    </section>
  );
}

export function DialogosArquivoPc({
  pedido,
  onFechar,
  onConcluir,
}: {
  pedido: PedidoArquivo | null;
  onFechar: () => void;
  /** A lista em que a ação foi feita e o que aconteceu. */
  onConcluir: (grupo: GrupoFichas, mensagem: string) => void;
}) {
  if (!pedido) return null;
  const { acao, ficha, pcAtivo } = pedido;
  const { id, nome, itens } = ficha;

  if (acao === 'morte') {
    const marcar = async (decisao?: 'retirar' | 'deixar') => {
      const total = await marcarMortePc(id, decisao);
      let mensagem = `A ficha de ${nome} foi para as Arquivadas, com a marca de morto.`;
      if (total > 0 && decisao === 'retirar') mensagem += ` ${itensVoltaram(total)}`;
      if (total > 0 && decisao === 'deixar') {
        mensagem += total === 1 ? ' O item ficou na ficha.' : ` Os ${total} itens ficaram na ficha.`;
      }
      onConcluir('ativas', mensagem);
    };
    return (
      <DialogoConfirmacao
        aberto
        titulo={`Marcar ${nome} como morto?`}
        saidas={
          itens > 0
            ? [
                {
                  rotulo: 'Marcar como morto e devolver os itens ao armazém',
                  rotuloOcupado: 'Marcando...',
                  onConfirmar: () => marcar('retirar'),
                },
                {
                  rotulo: 'Marcar como morto e deixar os itens na ficha',
                  rotuloOcupado: 'Marcando...',
                  onConfirmar: () => marcar('deixar'),
                },
              ]
            : [{ rotulo: 'Marcar como morto', rotuloOcupado: 'Marcando...', onConfirmar: () => marcar() }]
        }
        onFechar={onFechar}
      >
        <p>A ficha vai para as Arquivadas e fica só para leitura do jogador.</p>
        <p>
          {itens === 0
            ? `${nome} não tem itens.`
            : itens === 1
              ? `${nome} tem 1 item. O que fazer com ele?`
              : `${nome} tem ${itens} itens. O que fazer com eles?`}
        </p>
      </DialogoConfirmacao>
    );
  }

  if (acao === 'desarquivar') {
    if (pcAtivo) {
      return (
        <DialogoConfirmacao
          aberto
          titulo={`Não dá para desarquivar ${nome}`}
          saidas={[]}
          rotuloCancelar="Entendi"
          onFechar={onFechar}
        >
          <p>
            {ficha.donoEmail} já tem um PC ativo: <strong>{pcAtivo.nome}</strong>. Marque {pcAtivo.nome} como morto
            antes.
          </p>
        </DialogoConfirmacao>
      );
    }
    return (
      <DialogoConfirmacao
        aberto
        titulo={`Desarquivar ${nome}?`}
        rotuloConfirmar="Desarquivar"
        rotuloOcupado="Desarquivando..."
        perigo={false}
        onConfirmar={async () => {
          await desarquivarPc(id);
          onConcluir('arquivadas', `${nome} voltou para as fichas ativas.`);
        }}
        onFechar={onFechar}
      >
        <p>A ficha volta para as ativas, a marca de morto some e o jogador volta a editar.</p>
        <p className="dialogo__aviso">
          Os itens que voltaram ao armazém não retornam sozinhos: entregue de novo.
        </p>
      </DialogoConfirmacao>
    );
  }

  return (
    <DialogoConfirmacao
      aberto
      titulo={`Apagar ${nome} de vez?`}
      rotuloConfirmar="Apagar de vez"
      rotuloOcupado="Apagando..."
      nomeParaConfirmar={nome}
      onConfirmar={async () => {
        const total = await apagarPc(id);
        onConcluir('arquivadas', `A ficha de ${nome} foi apagada.${total > 0 ? ` ${itensVoltaram(total)}` : ''}`);
      }}
      onFechar={onFechar}
    >
      <p className="dialogo__aviso">Não tem volta: a ficha, as anotações e as versões somem.</p>
      {itens > 0 && (
        <p>{itens === 1 ? 'O item da ficha volta ao armazém.' : `Os ${itens} itens da ficha voltam ao armazém.`}</p>
      )}
    </DialogoConfirmacao>
  );
}
