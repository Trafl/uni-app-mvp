import { useState, useEffect, type ReactNode } from 'react';
import { ROTULO_ERA } from '../features/aparencia/aparencia';
import { useAparenciaAtual } from '../features/aparencia/useAparenciaAtual';
import { useNaoLidasChat } from '../features/chat/useNaoLidasChat';
import type { Papel } from '../features/auth/papel';
import { CeuDeFundo } from './CeuDeFundo';
import { classesFaixa, FaixaAba, FimAba, fundoDaAba } from './FundoAba';
import { IconePixel } from './IconePixel';
import type { NomePixelArte } from './pixelArte';
import './Shell.css';

import {
  DESTINOS_JOGADOR,
  DESTINOS_MESTRE,
  MAIS_JOGADOR,
  MAIS_MESTRE,
  type Destino,
} from './destinos';

export { TODOS_DESTINOS_JOGADOR, TODOS_DESTINOS_MESTRE } from './destinos';
export type { Destino, DestinoJogador, DestinoMestre } from './destinos';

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
  faccoes: 'Facções',
  biblioteca: 'Biblioteca',
};

const ICONE_TOGGLE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12h18M8 7l4 5-4 5" />
  </svg>
);

// Ícones pixel (spec 3.2). Cada destino de um mesmo menu tem o seu. Itens é o
// baú aberto; dentro da ficha, a aba Itens usa "equipamento" (F16.12).
const ICONE_PIXEL_DESTINO: Record<Destino, NomePixelArte> = {
  ficha: 'ficha',
  itens: 'itens',
  conhecimentos: 'conhecimentos',
  chat: 'chat',
  relacoes: 'relacoes',
  anotacoes: 'anotacoes',
  personagens: 'personagens',
  sistema: 'mais',
  fichas: 'ficha',
  lore: 'lore',
  guia: 'guia',
  armazem: 'armazem',
  faccoes: 'faccoes',
  biblioteca: 'biblioteca',
};

// O destino atual no dourado do Sol; os outros, no violeta da Lua (F16.4).
function getIcone(destino: Destino, ativo: boolean): ReactNode {
  return <IconePixel nome={ICONE_PIXEL_DESTINO[destino]} familia={ativo ? 'sol' : 'lua'} tamanho={24} />;
}

function EraAtual() {
  const { era } = useAparenciaAtual();
  return <p className="shell__era">Era {ROTULO_ERA[era].toLowerCase()}</p>;
}

type Props = {
  papel: Papel;
  destinoAtual: Destino;
  onNavegar: (destino: Destino) => void;
  children: ReactNode;
};

export function Shell({ papel, destinoAtual, onNavegar, children }: Props) {
  const [sidebarAberta, setSidebarAberta] = useState(true);
  const [mostraMais, setMostraMais] = useState(false);
  const [larguraTela, setLarguraTela] = useState(typeof window !== 'undefined' ? window.innerWidth : 1280);
  const naoLidasChat = useNaoLidasChat();

  useEffect(() => {
    const handleResize = () => setLarguraTela(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isDesktop = larguraTela >= 1024;
  const isTablet = larguraTela >= 768 && larguraTela < 1024;

  const destinosPrincipais = papel === 'jogador' ? DESTINOS_JOGADOR : DESTINOS_MESTRE;
  const destinosMais = papel === 'jogador' ? MAIS_JOGADOR : MAIS_MESTRE;
  const maisAtivo = destinosMais.some((destino) => destino === destinoAtual);

  function handleNavegar(destino: Destino) {
    onNavegar(destino);
    // O menu "Mais" (tablet e celular) fecha ao escolher um destino.
    if (!isDesktop) setMostraMais(false);
  }

  function handleToggleSidebar() {
    setSidebarAberta(!sidebarAberta);
  }

  function handleToggleMais() {
    setMostraMais(!mostraMais);
  }

  // Fecha o menu "Mais" ao clicar fora (tablet e celular)
  useEffect(() => {
    if (!mostraMais || isDesktop) return;
    function handleClickFora(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (!target.closest('.shell__mais-wrapper')) {
        setMostraMais(false);
      }
    }
    document.addEventListener('click', handleClickFora);
    return () => document.removeEventListener('click', handleClickFora);
  }, [mostraMais, isDesktop]);

  const seloChat = naoLidasChat > 0 && (
    <span
      className="shell__badge"
      aria-label={`${naoLidasChat} ${naoLidasChat === 1 ? 'mensagem não lida' : 'mensagens não lidas'}`}
    >
      {naoLidasChat > 9 ? '9+' : naoLidasChat}
    </span>
  );
  // No Chat, a conversa ocupa a tela: só a lista de mensagens rola (F18.3).
  const classeChat = destinoAtual === 'chat' ? ' shell--chat' : '';

  // O céu fica atrás de tudo; a arte da aba rola com a página, dentro do <main>.
  const aparencia = useAparenciaAtual();
  const fundo = fundoDaAba(destinoAtual, aparencia);
  const ceu = <CeuDeFundo margens={destinoAtual === 'ficha' && aparencia.era === 'cosmico'} />;
  const principal = (
    <main className={`shell__main${classesFaixa(fundo, destinoAtual)}`} role="main">
      <FaixaAba fundo={fundo} destino={destinoAtual} />
      {children}
      <FimAba fundo={fundo} destino={destinoAtual} />
    </main>
  );

  const renderItem = (destino: Destino, ativo: boolean, classNameExtra = '') => (
    <button
      key={destino}
      type="button"
      className={`shell__item ${ativo ? 'shell__item--ativo' : ''} ${classNameExtra}`}
      onClick={() => handleNavegar(destino)}
      aria-current={ativo ? 'page' : undefined}
      aria-label={ROTULOS[destino]}
      title={isDesktop && !sidebarAberta ? ROTULOS[destino] : undefined}
    >
      <span className="shell__icone" aria-hidden="true">
        {getIcone(destino, ativo)}
      </span>
      <span className="shell__rotulo">{ROTULOS[destino]}</span>
      {destino === 'chat' && seloChat}
    </button>
  );

  const desenho = isDesktop
    ? `shell--desktop${sidebarAberta ? '' : ' shell--menu-fechado'}`
    : isTablet
      ? 'shell--tablet'
      : 'shell--mobile';

  // Um só retorno para os três desenhos: o <main> fica sempre na mesma posição da árvore.
  // Em outra posição, o React montaria a aba de novo ao girar o aparelho ou redimensionar
  // a janela, e o que estava sendo digitado se perderia.
  return (
    <div className={`shell ${desenho}${classeChat}`}>
      {ceu}
      {isDesktop && (
        <aside className="shell__sidebar" aria-label="Navegação principal">
          <div className="shell__marca" aria-hidden="true">
            <img src="/icon.svg" alt="" width={40} height={40} />
            <span className="shell__marca-nome">UniPolaris</span>
          </div>
          <nav className="shell__nav" aria-label="Destinos principais">
            {destinosPrincipais.map((destino) => renderItem(destino, destinoAtual === destino))}
            {/* Desktop: todas as abas ficam na sidebar (sem menu "Mais"). */}
            {destinosMais.map((destino) => renderItem(destino, destinoAtual === destino))}
          </nav>
          <EraAtual />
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
      )}
      {isTablet && (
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
              <span className="shell__icone" aria-hidden="true"><IconePixel nome="mais" familia={mostraMais || maisAtivo ? 'sol' : 'lua'} tamanho={24} /></span>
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
                    <span className="shell__icone" aria-hidden="true">{getIcone(destino, destinoAtual === destino)}</span>
                    <span>{ROTULOS[destino]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}
      {principal}
      {!isDesktop && !isTablet && (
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
              <span className="shell__icone" aria-hidden="true">{getIcone(destino, destinoAtual === destino)}</span>
              <span className="shell__rotulo">{ROTULOS[destino]}</span>
              {destino === 'chat' && seloChat}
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
              <span className="shell__icone" aria-hidden="true"><IconePixel nome="mais" familia={mostraMais || maisAtivo ? 'sol' : 'lua'} tamanho={24} /></span>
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
                    <span className="shell__icone" aria-hidden="true">{getIcone(destino, destinoAtual === destino)}</span>
                    <span>{ROTULOS[destino]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
