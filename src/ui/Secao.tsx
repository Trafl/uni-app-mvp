import { useId, useState, type ReactNode } from 'react';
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
  titulo?: string;
  descricao?: string;
  children: ReactNode;
  variante?: VarianteSecao;
  tamanho?: TamanhoSecao;
  larguraTotal?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
  acoes?: ReactNode;
  recolhivel?: boolean;
  recolhidaPadrao?: boolean;
  /** Controlado: quando informado, manda no estado (e `recolhidaPadrao` é ignorado). */
  recolhida?: boolean;
  onAlternar?: (recolhida: boolean) => void;
  /** Nível do título (padrão 2), para seções dentro de outra com título. */
  nivelTitulo?: 2 | 3 | 4;
};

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
  recolhida: recolhidaControlada,
  onAlternar,
  nivelTitulo = 2,
}: PropsSecao) {
  const Titulo = `h${nivelTitulo}` as const;
  const [recolhidaInterna, setRecolhida] = useState(recolhidaPadrao);
  const recolhida = recolhidaControlada ?? recolhidaInterna;
  const gerado = useId();
  const secaoId = id ?? `secao-${gerado.replace(/:/g, '')}`;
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
              <Titulo id={tituloId} className="secao__titulo">
                {recolhivel ? (
                  <button
                    type="button"
                    className="secao__botao-titulo"
                    aria-expanded={!recolhida}
                    aria-controls={conteudoId}
                    onClick={handleAlternar}
                  >
                    {titulo}
                  </button>
                ) : (
                  titulo
                )}
              </Titulo>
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

export function DivisorSecao({ classe = '' }: { classe?: string }) {
  return <hr className={`secao__divisor ${classe}`.trim()} aria-hidden="true" />;
}