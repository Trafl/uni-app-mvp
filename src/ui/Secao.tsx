import { type ReactNode } from 'react';
import './Secao.css';

export type VarianteSecao =
  | 'padrao'
  | 'destaque'
  | 'suave'
  | 'borda'
  | 'cartao'
  | 'invisivel';

export type TamanhoSecao = 'pequeno' | 'medio' | 'grande' | 'fluido';

export type PropsSecao = {
  /** Título da seção (opcional) */
  titulo?: string;
  /** Subtítulo ou descrição (opcional) */
  descricao?: string;
  /** Conteúdo principal */
  children: ReactNode;
  /** Variante visual */
  variante?: VarianteSecao;
  /** Tamanho do espaçamento interno */
  tamanho?: TamanhoSecao;
  /** Se deve ter largura total (quebrar container) */
  larguraTotal?: boolean;
  /** ID para ancoragem/acessibilidade */
  id?: string;
  /** ARIA label quando não há título visível */
  ariaLabel?: string;
  /** Classes CSS adicionais */
  className?: string;
  /** Ações no cabeçalho (botões, links) */
  acoes?: ReactNode;
  /** Se a seção é recolhível */
  recolhivel?: boolean;
  /** Estado inicial recolhido (quando recolhivel=true) */
  recolhidaPadrao?: boolean;
  /** Callback ao alternar recolhimento */
  onAlternar?: (recolhida: boolean) => void;
};

/** Seção genérica com variantes visuais, acessibilidade e recolhimento opcional */
export function Secao({
  titulo,
  descricao,
  children,
  variante = 'padrao',
  tamanho = 'medio',
  larguraTotal = false,
  id,
  ariaLabel,
  className = '',
  acoes,
  recolhivel = false,
  recolhidaPadrao = false,
  onAlternar,
}: PropsSecao) {
  const [recolhida, setRecolhida] = useState(recolhidaPadrao);
  const secaoId = id ?? `secao-${Math.random().toString(36).slice(2, 9)}`;
  const tituloId = `${secaoId}-titulo`;
  const conteudoId = `${secaoId}-conteudo`;
  const descricaoId = `${secaoId}-descricao`;

  function handleAlternar() {
    const nova = !recolhida;
    setRecolhida(nova);
    onAlternar?.(nova);
  }

  const classes = [
    'secao',
    `secao--${variante}`,
    `secao--${tamanho}`,
    larguraTotal ? 'secao--largura-total' : '',
    recolhivel ? 'secao--recolhivel' : '',
    recolhida ? 'secao--recolhida' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const temTitulo = Boolean(titulo);
  const labelledBy = [temTitulo ? tituloId : null, descricao ? descricaoId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <section
      id={secaoId}
      className={classes}
      aria-labelledby={labelledBy}
      aria-label={ariaLabel}
    >
      {(temTitulo || acoes || recolhivel) && (
        <header className="secao__cabecalho">
          <div className="secao__titulos">
            {temTitulo && (
              <h2
                id={tituloId}
                className="secao__titulo"
                tabIndex={recolhivel ? 0 : undefined}
                onClick={recolhivel ? handleAlternar : undefined}
                onKeyDown={
                  recolhivel
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleAlternar();
                        }
                      }
                    : undefined
                }
                role={recolhivel ? 'button' : undefined}
                aria-expanded={recolhivel ? !recolhida : undefined}
                aria-controls={recolhivel ? conteudoId : undefined}
              >
                {titulo}
              </h2>
            )}
            {descricao && (
              <p id={descricaoId} className="secao__descricao">
                {descricao}
              </p>
            )}
          </div>
          {(acoes || recolhivel) && (
            <div className="secao__acoes" role="group" aria-label={temTitulo ? `Ações de ${titulo}` : 'Ações da seção'}>
              {recolhivel && (
                <button
                  type="button"
                  className="secao__botao-recolher"
                  aria-label={recolhida ? 'Expandir seção' : 'Recolher seção'}
                  aria-expanded={!recolhida}
                  onClick={handleAlternar}
                >
                  <span className="secao__icone-recolher" aria-hidden="true">
                    {recolhida ? '▶' : '▼'}
                  </span>
                  <span className="secao__sr">{recolhida ? 'Expandir' : 'Recolher'}</span>
                </button>
              )}
              {acoes}
            </div>
          )}
        </header>
      )}
      <div
        id={conteudoId}
        className="secao__conteudo"
        hidden={recolhida}
        role={recolhivel ? 'region' : undefined}
        aria-labelledby={temTitulo ? tituloId : undefined}
      >
        {children}
      </div>
    </section>
  );
}

// Import useState
import { useState } from 'react';

/** Sub-seção simples (sem header, apenas espaçamento consistente) */
export function SubSecao({
  children,
  classe = '',
  id,
}: { children: ReactNode; classe?: string; id?: string }) {
  return (
    <div id={id} className={`secao__subsecao ${classe}`.trim()}>
      {children}
    </div>
  );
}

/** Divisor visual entre seções */
export function DivisorSecao({ classe = '' }: { classe?: string }) {
  return <hr className={`secao__divisor ${classe}`.trim()} aria-hidden="true" />;
}