import { useState, useEffect, type ReactNode } from 'react';
import { useNaoLidasChat } from '../features/chat/useNaoLidasChat';
import type { Papel } from '../features/auth/papel';
import { IconePixel } from './IconePixel';
import type { NomePixelArte } from './pixelArte';
import './Shell.css';

export type DestinoJogador =
  | 'ficha'
  | 'itens'
  | 'conhecimentos'
  | 'chat'
  | 'relacoes'
  | 'anotacoes'
  | 'personagens'
  | 'sistema';
export type DestinoMestre = 'fichas' | 'lore' | 'chat' | 'guia' | 'armazem' | 'sistema';
export type Destino = DestinoJogador | DestinoMestre;

const DESTINOS_JOGADOR: readonly DestinoJogador[] = ['ficha', 'itens', 'conhecimentos', 'chat'];
const DESTINOS_MESTRE: readonly DestinoMestre[] = ['fichas', 'lore', 'chat', 'guia'];

// Personagens (PCs e NPCs liberados) fica no "Mais": a spec de produto 5.5
// exige a aba NPC para o jogador (decisão do dono, 19/12/2026).
const MAIS_JOGADOR: readonly DestinoJogador[] = ['relacoes', 'anotacoes', 'personagens', 'sistema'];
const MAIS_MESTRE: readonly DestinoMestre[] = ['armazem', 'sistema'];

export const TODOS_DESTINOS_JOGADOR: readonly DestinoJogador[] = [...DESTINOS_JOGADOR, ...MAIS_JOGADOR];
export const TODOS_DESTINOS_MESTRE: readonly DestinoMestre[] = [...DESTINOS_MESTRE, ...MAIS_MESTRE];

const ROTULOS: Record<Destino, string> = {
  ficha: 'Ficha',
  itens: 'Itens',
  conhecimentos: 'Conhecimentos',
  chat: 'Chat',
  relacoes: 'Relações',
  anotacoes: 'Anotações',
  personagens: 'Personagens',
  sistema: 'Sistema',
  fichas: 'Fichas',
  lore: 'Lore',
  guia: 'Guia',
  armazem: 'Armazém',
};

const ICONE_TOGGLE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12h18M8 7l4 5-4 5" />
  </svg>
);

// Ícones pixel (spec 3.2). Relações e Anotações usam o ícone de Conhecimentos;
// Personagens usa o de Ficha.
const ICONE_PIXEL_DESTINO: Record<Destino, NomePixelArte> = {
  ficha: 'ficha',
  itens: 'itens',
  conhecimentos: 'conhecimentos',
  chat: 'chat',
  relacoes: 'conhecimentos',
  anotacoes: 'conhecimentos',
  personagens: 'ficha',
  sistema: 'mais',
  fichas: 'ficha',
  lore: 'lore',
  guia: 'guia',
  armazem: 'armazem',
};

function getIcone(destino: Destino): ReactNode {
  return <IconePixel nome={ICONE_PIXEL_DESTINO[destino]} tamanho={22} />;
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
      if (!target.closest('.shell__mais-wrapper')) {
        setMostraMais(false);
      }
    }
    document.addEventListener('click', handleClickFora);
    return () => document.removeEventListener('click', handleClickFora);
  }, [mostraMais, isMobile]);

  const renderItem = (destino: Destino, ativo: boolean, classNameExtra = '') => (
    <button
      key={destino}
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
            {/* Desktop: todas as abas ficam na sidebar (sem menu "Mais"). */}
            {destinosMais.map((destino) => renderItem(destino, destinoAtual === destino))}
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
              <span className="shell__icone" aria-hidden="true"><IconePixel nome="mais" tamanho={22} /></span>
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
            <span className="shell__icone" aria-hidden="true"><IconePixel nome="mais" tamanho={22} /></span>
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