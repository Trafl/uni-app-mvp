import type { ReactNode } from 'react';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { SeloMorto } from './SeloMorto';
import { CorAmeacaChip } from './CorAmeaca';
import './Personagens.css';

type Props = {
  personagem: { id: string; nome: string };
  /** Segunda linha: o dono, no lado do mestre. */
  detalhe?: ReactNode;
  /** Nome do botão para o leitor de tela; sem isto, vale o texto da linha. */
  rotuloAbrir?: string;
  /** Conteúdo entre a linha e os botões. */
  extra?: ReactNode;
  semAmeaca?: boolean;
  /** Ícone sem cor, selo "Morto" e nenhum brasão de ameaça (F17.1). */
  morto?: boolean;
  /** Texto ao lado do selo (ex.: "Seu personagem", "2 itens na ficha"). */
  notaMorto?: string;
  referenciaAmeacaId?: string;
  /** Classe extra do botão. */
  className?: string;
  onAbrir: () => void;
  /** Botões da linha, fora do botão que abre a ficha. */
  acoes?: ReactNode;
};

// Uma linha por personagem nas listas de PC: ícone, nome e, à direita, a
// ameaça de quem está vivo.
export function LinhaPersonagem({
  personagem,
  detalhe,
  rotuloAbrir,
  extra,
  semAmeaca = false,
  morto = false,
  notaMorto,
  referenciaAmeacaId,
  className,
  onAbrir,
  acoes,
}: Props) {
  const icone = <ImagemFichaOuPadrao personagemId={personagem.id} papel="icone" />;
  const marcas = morto && (
    <span className="ficha-item__marcas">
      <SeloMorto />
      {notaMorto && <span>{notaMorto}</span>}
    </span>
  );
  const botao = (
    <button
      type="button"
      className={`ficha-item ficha-item--com-icone ficha-item--linha${className ? ` ${className}` : ''}`}
      onClick={onAbrir}
      aria-label={rotuloAbrir}
    >
      {morto ? <span className="imagem-morto">{icone}</span> : icone}
      <span className="ficha-item__texto">
        <strong>{personagem.nome}</strong>
        {detalhe && <span>{detalhe}</span>}
        {marcas}
      </span>
      {!morto && !semAmeaca && <CorAmeacaChip alvoId={personagem.id} referenciaId={referenciaAmeacaId} />}
      <span className="ficha-item__seta" aria-hidden="true" />
    </button>
  );
  if (!acoes && !extra) return botao;
  return (
    <div className="ficha-cartao">
      {botao}
      {extra}
      {acoes && <div className="ficha-cartao__acoes">{acoes}</div>}
    </div>
  );
}
