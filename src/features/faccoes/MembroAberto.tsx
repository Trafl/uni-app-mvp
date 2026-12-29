import { useEffect, useRef, useState } from 'react';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import type { Papel } from '../auth/papel';
import { FichaCompleta } from '../fichas/FichaCompleta';
import { FichaNpcLeitura } from '../fichas/FichaNpcLeitura';
import { FichaPcLiberada } from '../fichas/FichaPcLiberada';
import { textoDataNo } from '../lore/lore';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { buscarDocumento, mensagemErro, type DocumentoAberto, type MembroFaccao } from './faccoes';

type Props = {
  membro: MembroFaccao;
  rotuloVoltar: string;
  papel: Papel;
  email: string;
  onVoltar: () => void;
};

/** O documento ou a ficha, aberto a partir da facção. */
export function MembroAberto({ membro, rotuloVoltar, papel, email, onVoltar }: Props) {
  const { personagem } = membro;
  if (!personagem) return <Documento membro={membro} rotuloVoltar={rotuloVoltar} onVoltar={onVoltar} />;
  const ficha = { id: personagem.id, nome: personagem.nome };
  if (papel === 'mestre') {
    return (
      <>
        <button type="button" className="botao--secundario faccoes__voltar" onClick={onVoltar}>
          {rotuloVoltar}
        </button>
        <FichaCompleta
          personagem={ficha}
          tipoPersonagem={personagem.tipo}
          papel="mestre"
          email={email}
          morto={personagem.tipo === 'PC' && !personagem.ativo}
        />
      </>
    );
  }
  return personagem.tipo === 'NPC' ? (
    <FichaNpcLeitura personagem={ficha} rotuloVoltar={rotuloVoltar} onVoltar={onVoltar} />
  ) : (
    <FichaPcLiberada personagem={ficha} emailVisitante={email} rotuloVoltar={rotuloVoltar} onVoltar={onVoltar} />
  );
}

function Documento({ membro, rotuloVoltar, onVoltar }: Pick<Props, 'membro' | 'rotuloVoltar' | 'onVoltar'>) {
  const [documento, setDocumento] = useState<DocumentoAberto | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const voltarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => voltarRef.current?.focus(), []);

  useEffect(() => {
    let ativo = true;
    setErro(null);
    buscarDocumento(membro.id)
      .then((dados) => {
        if (ativo) setDocumento(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(mensagemErro(falha));
      });
    return () => {
      ativo = false;
    };
  }, [membro.id, tentativa]);

  const detalhes = documento && [membro.detalhe, textoDataNo(documento)].filter(Boolean).join(' · ');

  return (
    <>
      <button type="button" className="botao--secundario faccoes__voltar" ref={voltarRef} onClick={onVoltar}>
        {rotuloVoltar}
      </button>
      <article className="moldura-joias">
        <h2 className="faccao-aberta__nome">{documento?.titulo ?? membro.nome}</h2>
        {detalhes && <p className="texto-suave">{detalhes}</p>}
        {erro ? (
          <Estado
            tipo="erro"
            titulo=""
            tamanho="pequeno"
            mensagem={`Não foi possível abrir o documento: ${erro}`}
            acoes={[{ rotulo: 'Tentar de novo', onClick: () => setTentativa((valor) => valor + 1) }]}
          />
        ) : !documento ? (
          <EstadoCarregando mensagem="Carregando documento..." />
        ) : documento.conteudo_md.trim() ? (
          <MarkdownTexto>{documento.conteudo_md}</MarkdownTexto>
        ) : (
          <p className="texto-suave">Este documento ainda não tem texto.</p>
        )}
      </article>
    </>
  );
}
