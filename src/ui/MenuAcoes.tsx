import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import './MenuAcoes.css';

// Menu "⋯" de ações de uma linha (Armazém, itens, árvore do Lore). A linha
// mostra só o que identifica o item e a ação principal; o resto fica aqui,
// em grupos, com a ação de perigo por último. No desktop abre um menu
// suspenso junto do botão; no celular (até 640 px), uma folha que sobe de baixo.

export type ItemMenuAcoes = {
  rotulo: string;
  aoEscolher: () => void;
  perigo?: boolean;
  desabilitado?: boolean;
};

export type GrupoMenuAcoes = {
  titulo?: string;
  // Falso, nulo ou indefinido some: facilita itens condicionais.
  itens: (ItemMenuAcoes | false | null | undefined)[];
};

export type PropsMenuAcoes = {
  // Nome acessível do botão, ex.: "Ações de Tratado de 1204".
  rotulo: string;
  // Cabeçalho da folha no celular.
  titulo?: string;
  subtitulo?: string;
  grupos: GrupoMenuAcoes[];
  className?: string;
};

const CONSULTA_FOLHA = '(max-width: 640px)';
const MARGEM = 8;

export function MenuAcoes({ rotulo, titulo, subtitulo, grupos, className = '' }: PropsMenuAcoes) {
  const [aberto, setAberto] = useState(false);
  const [folha, setFolha] = useState(false);
  const [posicao, setPosicao] = useState<{ top: number; left: number } | null>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const idMenu = `menu-acoes-${useId().replace(/:/g, '')}`;

  const gruposVisiveis = grupos
    .map((grupo) => ({
      titulo: grupo.titulo,
      itens: grupo.itens.filter((item): item is ItemMenuAcoes => Boolean(item)),
    }))
    .filter((grupo) => grupo.itens.length > 0);

  const fechar = useCallback((devolverFoco: boolean) => {
    setAberto(false);
    setPosicao(null);
    if (devolverFoco) gatilho.current?.focus();
  }, []);

  // Posiciona o menu junto do botão (no celular, a folha não precisa).
  const medir = useCallback(() => {
    const ehFolha = typeof window.matchMedia === 'function' && window.matchMedia(CONSULTA_FOLHA).matches;
    setFolha(ehFolha);
    if (ehFolha || !gatilho.current || !painel.current) return;
    const caixa = gatilho.current.getBoundingClientRect();
    const largura = painel.current.offsetWidth;
    const altura = painel.current.offsetHeight;
    let top = caixa.bottom + 4;
    if (top + altura > window.innerHeight - MARGEM && caixa.top - altura - 4 > MARGEM) {
      top = caixa.top - altura - 4;
    }
    // Sem espaço em cima nem embaixo: encosta na tela, sem cortar o menu.
    top = Math.max(MARGEM, Math.min(top, window.innerHeight - altura - MARGEM));
    const left = Math.min(
      Math.max(MARGEM, caixa.right - largura),
      window.innerWidth - largura - MARGEM,
    );
    setPosicao({ top, left });
  }, []);

  // Mede antes de pintar: o painel nasce invisível e ganha a posição aqui.
  useLayoutEffect(() => {
    if (aberto) medir();
  }, [aberto, medir]);

  // Foco no primeiro item quando o painel já está visível (oculto não recebe foco).
  const visivel = aberto && (folha || posicao !== null);
  useEffect(() => {
    if (!visivel) return;
    painel.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus({ preventScroll: true });
  }, [visivel]);

  // Escape fecha de qualquer lugar; ao rolar ou redimensionar, o menu acompanha o botão.
  useEffect(() => {
    if (!aberto) return;
    const aoTeclarDocumento = (evento: globalThis.KeyboardEvent) => {
      if (evento.key === 'Escape') fechar(true);
    };
    const aoRolar = (evento: Event) => {
      if (painel.current && evento.target instanceof Node && painel.current.contains(evento.target)) return;
      medir();
    };
    const aoRedimensionar = () => medir();
    document.addEventListener('keydown', aoTeclarDocumento);
    window.addEventListener('scroll', aoRolar, true);
    window.addEventListener('resize', aoRedimensionar);
    return () => {
      document.removeEventListener('keydown', aoTeclarDocumento);
      window.removeEventListener('scroll', aoRolar, true);
      window.removeEventListener('resize', aoRedimensionar);
    };
  }, [aberto, fechar, medir]);

  function aoTeclar(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key === 'Tab') {
      fechar(false);
      return;
    }
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp' && evento.key !== 'Home' && evento.key !== 'End') return;
    evento.preventDefault();
    const itens = Array.from(
      painel.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
    );
    if (itens.length === 0) return;
    const atual = itens.indexOf(document.activeElement as HTMLButtonElement);
    let proximo = 0;
    if (evento.key === 'End') proximo = itens.length - 1;
    else if (evento.key === 'ArrowDown') proximo = (atual + 1) % itens.length;
    else if (evento.key === 'ArrowUp') proximo = (atual - 1 + itens.length) % itens.length;
    itens[proximo].focus();
  }

  const estiloPainel = folha ? undefined : posicao ? { top: posicao.top, left: posicao.left } : { visibility: 'hidden' as const };

  return (
    <>
      <button
        ref={gatilho}
        type="button"
        className={`menu-acoes__gatilho ${className}`.trim()}
        aria-label={rotulo}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? idMenu : undefined}
        onClick={() => (aberto ? fechar(true) : setAberto(true))}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {aberto &&
        createPortal(
          <div
            className={`menu-acoes__camada${folha ? ' menu-acoes__camada--folha' : ''}`}
            onMouseDown={(evento) => {
              if (evento.target === evento.currentTarget) fechar(true);
            }}
          >
            <div
              ref={painel}
              id={idMenu}
              role="menu"
              aria-label={titulo ?? rotulo}
              className={`menu-acoes__painel${folha ? ' menu-acoes__painel--folha' : ''}`}
              style={estiloPainel}
              onKeyDown={aoTeclar}
            >
              {folha && titulo && (
                <div className="menu-acoes__cabecalho">
                  <strong>{titulo}</strong>
                  {subtitulo && <span>{subtitulo}</span>}
                </div>
              )}
              {gruposVisiveis.map((grupo, indice) => (
                <div
                  key={grupo.titulo ?? `grupo-${indice}`}
                  role="group"
                  aria-label={grupo.titulo}
                  className="menu-acoes__grupo"
                >
                  {grupo.titulo && (
                    <div className="menu-acoes__titulo-grupo" aria-hidden="true">
                      {grupo.titulo}
                    </div>
                  )}
                  {grupo.itens.map((item) => (
                    <button
                      key={item.rotulo}
                      type="button"
                      role="menuitem"
                      className={`menu-acoes__item${item.perigo ? ' menu-acoes__item--perigo' : ''}`}
                      disabled={item.desabilitado}
                      onClick={() => {
                        fechar(false);
                        item.aoEscolher();
                      }}
                    >
                      {item.rotulo}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
