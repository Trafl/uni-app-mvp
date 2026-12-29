import { useCallback, useEffect, useState, type ReactNode } from 'react';
import './Estado.css';

export type TipoEstado =
  | 'carregando'
  | 'vazio'
  | 'erro'
  | 'sucesso'
  | 'aviso'
  | 'info'
  | 'offline'
  | 'sem-permissao';

export type TamanhoEstado = 'pequeno' | 'medio' | 'grande' | 'tela-cheia';

export type AcaoEstado = {
  rotulo: string;
  onClick: () => void;
  variante?: 'primaria' | 'secundaria' | 'perigo' | 'fantasma';
  icone?: ReactNode;
};

export type PropsEstado = {
  tipo: TipoEstado;
  titulo?: string;
  mensagem?: string;
  acoes?: AcaoEstado[];
  icone?: ReactNode;
  tamanho?: TamanhoEstado;
  centralizado?: boolean;
  className?: string;
  id?: string;
  ariaLive?: 'polite' | 'assertive' | 'off';
  onAcaoPrimaria?: () => void;
  mostrarSpinner?: boolean;
};

export function Estado({
  tipo,
  titulo,
  mensagem,
  acoes = [],
  icone,
  tamanho = 'medio',
  centralizado = false,
  className = '',
  id,
  ariaLive = 'polite',
  onAcaoPrimaria,
  mostrarSpinner = true,
}: PropsEstado) {
  const config = ESTADOS[tipo];
  const tituloFinal = titulo ?? config.titulo;
  const mensagemFinal = mensagem ?? config.mensagem;
  const iconeFinal = icone ?? config.icone;

  const classes = [
    'estado',
    `estado--${tipo}`,
    `estado--${tamanho}`,
    centralizado ? 'estado--centralizado' : '',
    className,
  ].join(' ');

  return (
    <div
      id={id}
      className={classes}
      role={ariaLive !== 'off' ? (tipo === 'erro' ? 'alert' : 'status') : undefined}
      aria-live={ariaLive}
      aria-atomic="true"
    >
      <div className="estado__container">
        <div className="estado__icone-wrapper" aria-hidden="true">
          {tipo === 'carregando' && mostrarSpinner ? (
            <span className="estado__spinner" />
          ) : (
            <span className="estado__icone">{iconeFinal}</span>
          )}
        </div>

        {tituloFinal && (
          <h2 className="estado__titulo" id={`${id}-titulo`}>
            {tituloFinal}
          </h2>
        )}

        {mensagemFinal && (
          <p className="estado__mensagem" id={`${id}-mensagem`}>
            {mensagemFinal}
          </p>
        )}

        {acoes.length > 0 && (
          <div className="estado__acoes" role="group" aria-label={tituloFinal ? `Ações para ${tituloFinal}` : 'Ações'}>
            {acoes.map((acao, i) => (
              <button
                key={acao.rotulo + i}
                type="button"
                className={`botao botao--${acao.variante ?? 'secundaria'} estado__botao`}
                onClick={() => {
                  acao.onClick();
                  if (acao.variante === 'primaria') onAcaoPrimaria?.();
                }}
                disabled={tipo === 'carregando'}
              >
                {acao.icone && <span className="estado__botao-icone" aria-hidden="true">{acao.icone}</span>}
                <span>{acao.rotulo}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const ICONES: Record<TipoEstado, ReactNode> = {
  carregando: (
    <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="31.4 31.4">
        <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite" />
      </circle>
    </svg>
  ),
  vazio: (
    <svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" fill="currentColor" />
    </svg>
  ),
  erro: (
    <svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" fill="currentColor" />
    </svg>
  ),
  sucesso: (
    <svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor" />
    </svg>
  ),
  aviso: (
    <svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true">
      <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill="currentColor" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm0-4h-2V7h2v8z" fill="currentColor" />
    </svg>
  ),
  offline: (
    <svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true">
      <path d="M16.72 11.06L12 15.78V8.22L16.72 11.06M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" fill="currentColor" />
    </svg>
  ),
  'sem-permissao': (
    <svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" fill="currentColor" />
    </svg>
  ),
};

const ESTADOS: Record<TipoEstado, { titulo: string; mensagem: string; icone: ReactNode }> = {
  carregando: {
    titulo: 'Carregando...',
    mensagem: 'Aguarde enquanto preparamos tudo para você.',
    icone: ICONES.carregando,
  },
  vazio: {
    titulo: 'Nada por aqui',
    mensagem: 'Não há conteúdo para exibir no momento.',
    icone: ICONES.vazio,
  },
  erro: {
    titulo: 'Ops, algo deu errado',
    mensagem: 'Não foi possível carregar. Tente novamente mais tarde.',
    icone: ICONES.erro,
  },
  sucesso: {
    titulo: 'Concluído!',
    mensagem: 'A operação foi realizada com sucesso.',
    icone: ICONES.sucesso,
  },
  aviso: {
    titulo: 'Atenção',
    mensagem: 'Algo precisa da sua atenção antes de continuar.',
    icone: ICONES.aviso,
  },
  info: {
    titulo: 'Informação',
    mensagem: 'Aqui está um detalhe importante para você.',
    icone: ICONES.info,
  },
  offline: {
    titulo: 'Você está offline',
    mensagem: 'Verifique sua conexão e tente novamente. As alterações serão sincronizadas quando voltar.',
    icone: ICONES.offline,
  },
  'sem-permissao': {
    titulo: 'Acesso restrito',
    mensagem: 'Você não tem permissão para acessar este conteúdo.',
    icone: ICONES['sem-permissao'],
  },
};

export function EstadoCarregando({ mensagem, tamanho = 'pequeno', inline = false }: { mensagem?: string; tamanho?: TamanhoEstado; inline?: boolean }) {
  return (
    <div className={`estado estado--carregando estado--${tamanho} ${inline ? 'estado--inline' : ''}`} role="status" aria-live="polite">
      <span className="estado__spinner" aria-hidden="true" />
      {mensagem && <span className="estado__mensagem-inline">{mensagem}</span>}
    </div>
  );
}

export function EstadoVazioInline({ titulo, mensagem, acao, icone }: { titulo?: string; mensagem?: string; acao?: AcaoEstado; icone?: ReactNode }) {
  return (
    <div className="estado estado--vazio estado--inline">
      <div className="estado__icone-wrapper">
        <span className="estado__icone">{icone ?? ICONES.vazio}</span>
      </div>
      {titulo && <h3 className="estado__titulo">{titulo}</h3>}
      {mensagem && <p className="estado__mensagem">{mensagem}</p>}
      {acao && (
        <button
          type="button"
          className={`botao botao--${acao.variante ?? 'primaria'} estado__botao`}
          onClick={acao.onClick}
        >
          {acao.icone && <span className="estado__botao-icone" aria-hidden="true">{acao.icone}</span>}
          {acao.rotulo}
        </button>
      )}
    </div>
  );
}

export type PropsToast = {
  id: string;
  tipo: 'sucesso' | 'erro' | 'aviso' | 'info';
  titulo: string;
  mensagem?: string;
  duracao?: number;
  onFechar: (id: string) => void;
  acao?: AcaoEstado;
  /** No lugar do ícone do tipo. */
  icone?: ReactNode;
  /** Com isto, o corpo inteiro vira botão: abre e fecha o aviso. */
  onAbrir?: () => void;
  /** O que o corpo faz, para o leitor de tela (vem depois do texto). */
  rotuloAbrir?: string;
  className?: string;
};

export function Toast({
  id,
  tipo,
  titulo,
  mensagem,
  duracao = 5000,
  onFechar,
  acao,
  icone,
  onAbrir,
  rotuloAbrir,
  className,
}: PropsToast) {
  const [visivel, setVisivel] = useState(true);

  // Esconde o aviso e avisa o pai, para que ele remova o item da lista.
  // (Antes, o retorno null impedia o onAnimationEnd e onFechar nunca era chamado.)
  const fechar = useCallback(() => {
    setVisivel(false);
    onFechar(id);
  }, [id, onFechar]);

  useEffect(() => {
    if (duracao > 0) {
      const timer = setTimeout(fechar, duracao);
      return () => clearTimeout(timer);
    }
  }, [duracao, fechar]);

  if (!visivel) return null;

  const iconeFinal = icone ?? ICONES[tipo];

  return (
    <div
      className={`toast toast--${tipo}${className ? ` ${className}` : ''}`}
      role={tipo === 'erro' ? 'alert' : 'status'}
      aria-live={tipo === 'erro' ? 'assertive' : 'polite'}
    >
      {onAbrir ? (
        // Dentro de um botão só cabem elementos de linha: spans, e não div e p.
        <button type="button" className="toast__abrir" onClick={() => { onAbrir(); fechar(); }}>
          <span className="toast__icone" aria-hidden="true">{iconeFinal}</span>
          <span className="toast__conteudo">
            <strong className="toast__titulo">{titulo}</strong>
            {mensagem && <span className="toast__mensagem">{mensagem}</span>}
            {rotuloAbrir && <span className="visually-hidden"> {rotuloAbrir}</span>}
          </span>
        </button>
      ) : (
        <>
          <div className="toast__icone" aria-hidden="true">{iconeFinal}</div>
          <div className="toast__conteudo">
            <strong className="toast__titulo">{titulo}</strong>
            {mensagem && <p className="toast__mensagem">{mensagem}</p>}
          </div>
        </>
      )}
      <button
        type="button"
        className="toast__botao-fechar"
        onClick={fechar}
        aria-label="Fechar notificação"
      >
        ×
      </button>
      {acao && (
        <button
          type="button"
          className={`botao botao--${acao.variante ?? 'fantasma'} toast__acao`}
          onClick={() => { acao.onClick(); fechar(); }}
        >
          {acao.rotulo}
        </button>
      )}
    </div>
  );
}