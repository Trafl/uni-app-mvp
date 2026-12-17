import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './Gaveta.css';

export type LadoGaveta = 'direita' | 'esquerda' | 'baixo' | 'cima';
export type TamanhoGaveta = 'pequeno' | 'medio' | 'grande' | 'total' | 'auto';

export type PropsGaveta = {
  /** Se a gaveta está aberta */
  aberta: boolean;
  /** Callback ao fechar */
  onFechar: () => void;
  /** Conteúdo da gaveta */
  children: ReactNode;
  /** Lado de onde a gaveta desliza */
  lado?: LadoGaveta;
  /** Tamanho da gaveta */
  tamanho?: TamanhoGaveta;
  /** Título da gaveta (para acessibilidade) */
  titulo?: string;
  /** Se deve fechar ao clicar no backdrop */
  fecharNoBackdrop?: boolean;
  /** Se deve fechar com Escape */
  fecharNoEscape?: boolean;
  /** Se deve travar foco dentro da gaveta (modal) */
  modal?: boolean;
  /** ID do elemento que abriu a gaveta (para retornar foco) */
  idGatilho?: string;
  /** Classes CSS adicionais */
  className?: string;
  /** Renderizar no portal (padrão: true) */
  portal?: boolean;
  /** z-index do backdrop */
  zIndex?: number;
  /** Callback ao terminar animação de abertura */
  onAbrir?: () => void;
  /** Callback ao terminar animação de fechamento */
  onFechada?: () => void;
};

/**
 * Gaveta (Drawer/Sheet) acessível - desliza da borda da tela
 * Suporta 4 lados, 5 tamanhos, modo modal/non-modal, portal opcional
 */
export function Gaveta({
  aberta,
  onFechar,
  children,
  lado = 'direita',
  tamanho = 'medio',
  titulo,
  fecharNoBackdrop = true,
  fecharNoEscape = true,
  modal = true,
  idGatilho,
  className = '',
  portal = true,
  zIndex = 1000,
  onAbrir,
  onFechada,
}: PropsGaveta) {
  const ref = useRef<HTMLDivElement>(null);
  const refAnterior = useRef<HTMLElement | null>(null);
  const animacaoRef = useRef<number>();

  // Gerenciar foco e body scroll
  useEffect(() => {
    if (!aberta) return;

    // Salvar elemento focado anteriormente
    refAnterior.current = document.activeElement as HTMLElement;

    // Travar scroll do body
    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;

    // Focar na gaveta ou primeiro elemento focável
    setTimeout(() => {
      const alvo = ref.current;
      if (alvo) {
        alvo.focus({ preventScroll: true });
      }
    }, 0);

    // Anunciar abertura para leitores de tela
    anunciar('aberta');

    return () => {
      // Restaurar scroll
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';

      // Retornar foco ao gatilho
      if (idGatilho) {
        const gatilho = document.getElementById(idGatilho);
        gatilho?.focus({ preventScroll: true });
      } else if (refAnterior.current) {
        refAnterior.current.focus({ preventScroll: true });
      }

      anunciar('fechada');
    };
  }, [aberta, idGatilho]);

  // Escape para fechar
  useEffect(() => {
    if (!aberta || !fecharNoEscape) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFechar();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [aberta, fecharNoEscape, onFechar]);

  // Trap de foco (modal)
  useEffect(() => {
    if (!aberta || !modal || !ref.current) return;

    const elemento = ref.current;
    const elementosFocaveis = elemento.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );

    const primeiro = elementosFocaveis[0];
    const ultimo = elementosFocaveis[elementosFocaveis.length - 1];

    function handleTab(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === primeiro) {
          e.preventDefault();
          ultimo?.focus();
        }
      } else {
        if (document.activeElement === ultimo) {
          e.preventDefault();
          primeiro?.focus();
        }
      }
    }

    elemento.addEventListener('keydown', handleTab);
    return () => elemento.removeEventListener('keydown', handleTab);
  }, [aberta, modal]);

  // Animação de entrada/saída
  useEffect(() => {
    if (!ref.current) return;

    const elemento = ref.current;

    if (aberta) {
      elemento.classList.add('gaveta--abrindo');
      elemento.classList.remove('gaveta--fechando');

      animacaoRef.current = requestAnimationFrame(() => {
        elemento.classList.add('gaveta--aberta');
        elemento.classList.remove('gaveta--abrindo');
        onAbrir?.();
      });
    } else {
      elemento.classList.add('gaveta--fechando');
      elemento.classList.remove('gaveta--aberta');

      // Aguardar animação terminar
      const handleEnd = () => {
        elemento.classList.remove('gaveta--fechando');
        onFechada?.();
        elemento.removeEventListener('transitionend', handleEnd);
      };

      elemento.addEventListener('transitionend', handleEnd);
    }

    return () => {
      if (animacaoRef.current) cancelAnimationFrame(animacaoRef.current);
    };
  }, [aberta, onAbrir, onFechada]);

  if (!aberta && !ref.current?.classList.contains('gaveta--fechando')) {
    return null;
  }

  const classes = [
    'gaveta',
    `gaveta--${lado}`,
    `gaveta--${tamanho}`,
    modal ? 'gaveta--modal' : '',
    className,
  ].join(' ');

  const estilos: React.CSSProperties = {
    zIndex,
    '--gaveta-lado': lado,
  } as React.CSSProperties;

  const conteudo = (
    <div
      ref={ref}
      className={classes}
      style={estilos}
      role={modal ? 'dialog' : 'complementary'}
      aria-modal={modal ? 'true' : 'false'}
      aria-labelledby={titulo ? 'gaveta-titulo' : undefined}
      tabIndex={-1}
      onClick={(e) => e.stopPropagation()}
    >
      {fecharNoBackdrop && modal && (
        <div
          className="gaveta__backdrop"
          onClick={onFechar}
          aria-hidden="true"
        />
      )}

      <div className="gaveta__container">
        {titulo && (
          <header className="gaveta__cabecalho">
            <h2 id="gaveta-titulo" className="gaveta__titulo">
              {titulo}
            </h2>
            <button
              type="button"
              className="gaveta__botao-fechar"
              onClick={onFechar}
              aria-label="Fechar gaveta"
            >
              <span aria-hidden="true">×</span>
              <span className="gaveta__sr">Fechar</span>
            </button>
          </header>
        )}

        <div className="gaveta__conteudo" role="document">
          {children}
        </div>
      </div>
    </div>
  );

  return portal ? createPortal(conteudo, document.body) : conteudo;
}

function anunciar(mensagem: 'aberta' | 'fechada') {
  const live = document.createElement('div');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.className = 'gaveta__sr';
  live.textContent = mensagem === 'aberta' ? 'Gaveta aberta' : 'Gaveta fechada';
  document.body.appendChild(live);
  setTimeout(() => live.remove(), 1000);
}

/** Hook para usar gaveta com estado interno */
export function useGaveta(inicial = false) {
  const [aberta, setAberta] = useState(inicial);

  const abrir = () => setAberta(true);
  const fechar = () => setAberta(false);
  const alternar = () => setAberta((a) => !a);

  return { aberta, abrir, fechar, alternar, setAberta };
}

import { useState } from 'react';