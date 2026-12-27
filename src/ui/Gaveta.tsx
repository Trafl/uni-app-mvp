import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './Gaveta.css';

export type LadoGaveta = 'direita' | 'esquerda' | 'baixo' | 'cima';
export type TamanhoGaveta = 'pequeno' | 'medio' | 'grande' | 'total' | 'auto';

export type PropsGaveta = {
  aberta: boolean;
  onFechar: () => void;
  children: ReactNode;
  lado?: LadoGaveta;
  tamanho?: TamanhoGaveta;
  titulo?: string;
  fecharNoBackdrop?: boolean;
  fecharNoEscape?: boolean;
  modal?: boolean;
  idGatilho?: string;
  className?: string;
  portal?: boolean;
  zIndex?: number;
  onAbrir?: () => void;
  onFechada?: () => void;
};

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
  const tituloId = `gaveta-titulo-${useId().replace(/:/g, '')}`;
  const refAnterior = useRef<HTMLElement | null>(null);
  const animacaoRef = useRef<number>();

  useEffect(() => {
    if (!aberta) return;

    refAnterior.current = document.activeElement as HTMLElement;

    // Não modal: o resto da página continua em uso, então a rolagem não trava.
    if (modal) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;
    }

    // A gaveta só fica visível no quadro em que ganha `gaveta--aberta` (efeito abaixo).
    // Elemento com visibility: hidden não recebe foco, então espera dois quadros.
    let quadro = requestAnimationFrame(() => {
      quadro = requestAnimationFrame(() => {
        ref.current?.focus({ preventScroll: true });
      });
    });

    anunciar('aberta');

    return () => {
      cancelAnimationFrame(quadro);
      if (modal) {
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
      }

      if (idGatilho) {
        const gatilho = document.getElementById(idGatilho);
        gatilho?.focus({ preventScroll: true });
      } else if (refAnterior.current) {
        refAnterior.current.focus({ preventScroll: true });
      }

      anunciar('fechada');
    };
  }, [aberta, idGatilho, modal]);

  useEffect(() => {
    if (!aberta || !fecharNoEscape) return;

    function handleKeyDown(e: KeyboardEvent) {
      // Não modal: o Esc de um campo ou diálogo da página não fecha a gaveta.
      if (!modal && !ref.current?.contains(e.target as Node)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onFechar();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [aberta, fecharNoEscape, modal, onFechar]);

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
      aria-labelledby={titulo ? tituloId : undefined}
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
            <h2 id={tituloId} className="gaveta__titulo">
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

export function useGaveta(inicial = false) {
  const [aberta, setAberta] = useState(inicial);

  const abrir = () => setAberta(true);
  const fechar = () => setAberta(false);
  const alternar = () => setAberta((a) => !a);

  return { aberta, abrir, fechar, alternar, setAberta };
}