import { useState, useEffect, type ReactNode } from 'react';
import { useNaoLidasChat } from '../features/chat/useNaoLidasChat';
import type { Papel } from '../features/auth/papel';
import './Shell.css';

export type DestinoJogador = 'ficha' | 'itens' | 'conhecimentos' | 'chat' | 'relacoes' | 'anotacoes' | 'sistema';
export type DestinoMestre = 'fichas' | 'lore' | 'chat' | 'guia' | 'armazem' | 'sistema';
export type Destino = DestinoJogador | DestinoMestre;

const DESTINOS_JOGADOR: readonly DestinoJogador[] = ['ficha', 'itens', 'conhecimentos', 'chat'];
const DESTINOS_MESTRE: readonly DestinoMestre[] = ['fichas', 'lore', 'chat', 'guia'];

const MAIS_JOGADOR: readonly DestinoJogador[] = ['relacoes', 'anotacoes', 'sistema'];
const MAIS_MESTRE: readonly DestinoMestre[] = ['armazem', 'sistema'];

const ROTULOS: Record<Destino, string> = {
  ficha: 'Ficha',
  itens: 'Itens',
  conhecimentos: 'Conhecimentos',
  chat: 'Chat',
  relacoes: 'Relações',
  anotacoes: 'Anotações',
  sistema: 'Sistema',
  fichas: 'Fichas',
  lore: 'Lore',
  guia: 'Guia',
  armazem: 'Armazém',
};

// Ícones SVG inline (24x24, stroke 1.5)
const ICONES_SVG: Record<string, React.ReactNode> = {
  ficha: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  itens: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  conhecimentos: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  ),
  chat: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  mais: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  fichas: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="9" rx="1" />
      <rect x="3" y="15" width="7" height="9" rx="1" />
      <rect x="14" y="15" width="7" height="9" rx="1" />
    </svg>
  ),
  lore: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  guia: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
  armazem: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <line x1="3.27" y1="6.96" x2="12" y2="12.01" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  sistema: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  ),
};

const ICONE_TOGGLE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12h18M8 7l4 5-4 5" />
  </svg>
);

function getIcone(destino: Destino): React.ReactNode {
  const mapaIcones: Record<Destino, string> = {
    ficha: 'ficha',
    itens: 'itens',
    conhecimentos: 'conhecimentos',
    chat: 'chat',
    relacoes: 'conhecimentos',
    anotacoes: 'conhecimentos',
    sistema: 'sistema',
    fichas: 'fichas',
    lore: 'lore',
    guia: 'guia',
    armazem: 'armazem',
  };
  return ICONES_SVG[mapaIcones[destino]] ?? ICONES_SVG.ficha;
}

type Props = {
  papel: Papel;
  email: string;
  destinoAtual: Destino;
  onNavegar: (destino: Destino) => void;
  children: ReactNode;
};

export function Shell({ papel, email, destinoAtual, onNavegar, children }: Props) {
  const [sidebarAberta, setSidebarAberta] = useState(false);
  const [mostraMais, setMostraMais] = useState(false);
  const [larguraTela, setLarguraTela] = useState(typeof window !== 'undefined' ? window.innerWidth : 1280);
  const naoLidasChat = useNaoLidasChat(email);

  useEffect(() => {
    const handleResize = () => setLarguraTela(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isDesktop = larguraTela >= 1024;
  const isTablet = larguraTela >= 768 && larguraTela < 1024;
  const isMobile = larguraTela < 768;

  const destinosPrincipais = papel === 'jogador' ? DESTINOS_JOGADOR : DESTINOS_MESTRE;
  const destinosMais = papel === 'jogador' ? MAIS_JOGADOR : MAIS_MESTRE;

  function handleNavegar(destino: Destino) {
    onNavegar(destino);
    if (isMobile) setMostraMais(false);
  }

  function handleToggleSidebar() {
    setSidebarAberta(!sidebarAberta);
  }

  function handleToggleMais() {
    setMostraMais(!mostraMais);
  }

  // Fecha o menu "Mais" ao clicar fora (mobile)
  useEffect(() => {
    if (!mostraMais || !isMobile) return;
    function handleClickFora(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (!target.closest('.shell__mais')) {
        setMostraMais(false);
      }
    }
    document.addEventListener('click', handleClickFora);
    return () => document.removeEventListener('click', handleClickFora);
  }, [mostraMais, isMobile]);

  const renderItem = (destino: Destino, ativo: boolean, classNameExtra = '') => (
    <button
      type="button"
      className={`shell__item ${ativo ? 'shell__item--ativo' : ''} ${classNameExtra}`}
      onClick={() => handleNavegar(destino)}
      aria-current={ativo ? 'page' : undefined}
      aria-label={ROTULOS[destino]}
    >
      <span className="shell__icone" aria-hidden="true">
        {getIcone(destino)}
      </span>
      <span className="shell__rotulo">{ROTULOS[destino]}</span>
      {destino === 'chat' && naoLidasChat > 0 && (
        <span className="shell__badge" aria-label={`${naoLidasChat} mensagens não lidas`}>
          {naoLidasChat > 9 ? '9+' : naoLidasChat}
        </span>
      )}
    </button>
  );

  if (isDesktop) {
    return (
      <div className="shell shell--desktop">
        <aside
          className={`shell__sidebar ${sidebarAberta ? 'shell__sidebar--aberta' : 'shell__sidebar--fechada'}`}
          aria-label="Navegação principal"
        >
          <nav className="shell__nav" aria-label="Destinos principais">
            {destinosPrincipais.map((destino) => renderItem(destino, destinoAtual === destino))}
          </nav>
          <button
            type="button"
            className="shell__toggle"
            onClick={handleToggleSidebar}
            aria-label={sidebarAberta ? 'Recolher menu' : 'Expandir menu'}
            aria-expanded={sidebarAberta}
          >
            <span className="icone-toggle" aria-hidden="true">{ICONE_TOGGLE}</span>
          </button>
        </aside>
        <main className="shell__main" role="main">
          {children}
        </main>
      </div>
    );
  }

  if (isTablet) {
    return (
      <div className="shell shell--tablet">
        <aside className="shell__rail" aria-label="Navegação principal">
          <nav className="shell__nav" aria-label="Destinos principais">
            {destinosPrincipais.map((destino) => renderItem(destino, destinoAtual === destino))}
          </nav>
          <div className="shell__mais-wrapper">
            <button
              type="button"
              className={`shell__mais-trigger ${mostraMais ? 'shell__mais-trigger--ativo' : ''}`}
              onClick={handleToggleMais}
              aria-label="Mais opções"
              aria-expanded={mostraMais}
              aria-haspopup="true"
            >
              <span className="shell__icone" aria-hidden="true">{ICONES_SVG.mais}</span>
              <span className="shell__rotulo">Mais</span>
            </button>
            {mostraMais && (
              <div className="shell__mais-painel" role="menu" aria-label="Opções adicionais">
                {destinosMais.map((destino) => (
                  <button
                    key={destino}
                    type="button"
                    className={`shell__mais-item ${destinoAtual === destino ? 'shell__mais-item--ativo' : ''}`}
                    onClick={() => handleNavegar(destino)}
                    role="menuitem"
                    aria-current={destinoAtual === destino ? 'page' : undefined}
                  >
                    <span className="shell__icone" aria-hidden="true">{getIcone(destino)}</span>
                    <span>{ROTULOS[destino]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
        <main className="shell__main" role="main">
          {children}
        </main>
      </div>
    );
  }

  // Mobile
  return (
    <div className="shell shell--mobile">
      <main className="shell__main" role="main">
        {children}
      </main>
      <nav className="shell__barra-inferior" aria-label="Navegação principal">
        {destinosPrincipais.map((destino) => (
          <button
            key={destino}
            type="button"
            className={`shell__barra-item ${destinoAtual === destino ? 'shell__barra-item--ativo' : ''}`}
            onClick={() => handleNavegar(destino)}
            aria-current={destinoAtual === destino ? 'page' : undefined}
            aria-label={ROTULOS[destino]}
          >
            <span className="shell__icone" aria-hidden="true">{getIcone(destino)}</span>
            <span className="shell__rotulo">{ROTULOS[destino]}</span>
            {destino === 'chat' && naoLidasChat > 0 && (
              <span className="shell__badge" aria-label={`${naoLidasChat} mensagens não lidas`}>
                {naoLidasChat > 9 ? '9+' : naoLidasChat}
              </span>
            )}
          </button>
        ))}
        <div className="shell__mais-wrapper">
          <button
            type="button"
            className={`shell__mais-trigger ${mostraMais ? 'shell__mais-trigger--ativo' : ''}`}
            onClick={handleToggleMais}
            aria-label="Mais opções"
            aria-expanded={mostraMais}
            aria-haspopup="true"
          >
            <span className="shell__icone" aria-hidden="true">{ICONES_SVG.mais}</span>
            <span className="shell__rotulo">Mais</span>
          </button>
          {mostraMais && (
            <div className="shell__mais-painel shell__mais-painel--mobile" role="menu" aria-label="Opções adicionais">
              {destinosMais.map((destino) => (
                <button
                  key={destino}
                  type="button"
                  className={`shell__mais-item ${destinoAtual === destino ? 'shell__mais-item--ativo' : ''}`}
                  onClick={() => handleNavegar(destino)}
                  role="menuitem"
                  aria-current={destinoAtual === destino ? 'page' : undefined}
                >
                  <span className="shell__icone" aria-hidden="true">{getIcone(destino)}</span>
                  <span>{ROTULOS[destino]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}