import { useState, useCallback, useLayoutEffect, useRef, type ReactNode } from 'react';
import { CabecalhoFicha } from './CabecalhoFicha';
import { SubAbasFicha } from './SubAbasFicha';
import { GradePainel } from './GradePainel';
import { PainelLiberacaoNpc } from './PainelLiberacaoNpc';
import { PainelLiberacaoPc } from './PainelLiberacaoPc';
import { ResumoAmeaca } from './ResumoAmeaca';
import { CitadoEm } from '../links/CitadoEm';
import { EditorSecoes } from './EditorSecoes';
import { EditorVersoes } from './EditorVersoes';
import { EditorImagensFicha } from './EditorImagensFicha';
import {
  type SubAbaId,
  type PainelLayout,
  layoutPadraoSubAba,
  obterPainelsComLayout,
} from './widgets/registro';
import type { Papel } from '../auth/papel';
import type { PainelProps } from './widgets/registro';
import './FichaCompleta.css';

type Props = {
  personagem: { id: string; nome: string };
  tipoPersonagem: 'PC' | 'NPC';
  papel: Papel;
  email: string;
  /** Linha abaixo do cabeçalho (ex.: dono do PC, se o NPC está liberado). */
  subtitulo?: string;
  /** Ações do mestre sobre a ficha (marcar morte do PC, apagar NPC). */
  acoes?: ReactNode;
  /** PC de referência da cor de ameaça (spec 5.8); escolhido fora da ficha. */
  referenciaAmeacaId?: string;
};

// Estado de layout por sub-aba (em memória para UI.4; UI.6 adiciona persistência)
type LayoutEstado = Record<SubAbaId, PainelLayout[]>;

export function FichaCompleta({
  personagem,
  tipoPersonagem,
  papel,
  email,
  subtitulo,
  acoes,
  referenciaAmeacaId,
}: Props) {
  const [layoutEstado, setLayoutEstado] = useState<LayoutEstado>({
    resumo: layoutPadraoSubAba('resumo'),
    habilidades: layoutPadraoSubAba('habilidades'),
    itens: layoutPadraoSubAba('itens'),
    anotacoes: layoutPadraoSubAba('anotacoes'),
    versoes: layoutPadraoSubAba('versoes'),
  });
  const [subAbaAtiva, setSubAbaAtiva] = useState<SubAbaId>('resumo');
  const [layoutLiberado, setLayoutLiberado] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [primeiraVezLayout, setPrimeiraVezLayout] = useState(true);
  const fichaRef = useRef<HTMLDivElement>(null);
  const cabecalhoRef = useRef<HTMLDivElement>(null);
  const subAbasRef = useRef<HTMLDivElement>(null);
  const marcadorRef = useRef<HTMLDivElement>(null);
  // Página rolada além do cabeçalho: no celular ele vira uma faixa compacta (spec 5.1).
  const [cabecalhoCompacto, setCabecalhoCompacto] = useState(false);

  // Altura do cabeçalho como aparece na tela (cheio ou compacto).
  function alturaCabecalhoVisivel(): number {
    const cabecalho = cabecalhoRef.current?.firstElementChild;
    return cabecalho instanceof HTMLElement ? cabecalho.offsetHeight : 0;
  }

  // Ao trocar de sub-aba com a barra já grudada, a aba nova começa logo abaixo
  // dela; sem isso a página fica no meio (ou depois) do conteúdo novo.
  const handleMudarSubAba = useCallback((id: string) => {
    setSubAbaAtiva(id as SubAbaId);
    const bloco = subAbasRef.current;
    if (!bloco) return;
    const inicio = bloco.getBoundingClientRect().top + window.scrollY - alturaCabecalhoVisivel();
    if (window.scrollY > inicio) {
      requestAnimationFrame(() => window.scrollTo({ top: inicio }));
    }
  }, []);

  // A barra de sub-abas gruda logo abaixo do cabeçalho fixo. A altura do
  // cabeçalho muda com a tela, o conteúdo e o modo compacto, então é medida.
  // A altura cheia também é guardada: no modo compacto o bloco reserva esse
  // espaço, para a página não pular quando o cabeçalho encolhe.
  useLayoutEffect(() => {
    const ficha = fichaRef.current;
    const bloco = cabecalhoRef.current;
    if (!ficha || !bloco || typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(() => atualizar());
    let observado: Element | null = null;
    function atualizar() {
      const cabecalho = bloco!.firstElementChild;
      if (cabecalho && cabecalho !== observado) {
        observador.observe(cabecalho);
        observado = cabecalho;
      }
      ficha!.style.setProperty('--altura-cabecalho-ficha', `${alturaCabecalhoVisivel()}px`);
      if (!bloco!.classList.contains('ficha-completa__cabecalho--compacto')) {
        ficha!.style.setProperty('--altura-cabecalho-cheio', `${bloco!.offsetHeight}px`);
      }
    }
    atualizar();
    observador.observe(bloco);
    return () => observador.disconnect();
  }, []);

  // O marcador fica logo acima do cabeçalho: saiu da tela por cima, a página
  // foi rolada além do cabeçalho.
  useLayoutEffect(() => {
    const marcador = marcadorRef.current;
    if (!marcador || typeof IntersectionObserver === 'undefined') return;
    const observador = new IntersectionObserver(([entrada]) => {
      setCabecalhoCompacto(!entrada.isIntersecting && entrada.boundingClientRect.top < 0);
    });
    observador.observe(marcador);
    return () => observador.disconnect();
  }, []);

  // Recarregar dados (chamado pelos painéis após salvar)
  const handleRecarregar = useCallback(() => {
    setRecarga((v) => v + 1);
  }, []);

  // Toggle de recolhimento de painel
  const handleToggleRecolher = useCallback((painelId: string) => {
    setLayoutEstado((prev) => {
      const subAba = subAbaAtiva;
      const painis = prev[subAba].map((p) =>
        p.id === painelId ? { ...p, recolhido: !p.recolhido } : p
      );
      return { ...prev, [subAba]: painis };
    });
  }, [subAbaAtiva]);

  // Mover painel (cima/baixo)
  const handleMover = useCallback((painelId: string, direcao: 'cima' | 'baixo') => {
    setLayoutEstado((prev) => {
      const subAba = subAbaAtiva;
      const painis = [...prev[subAba]];
      const idx = painis.findIndex((p) => p.id === painelId);
      if (idx === -1) return prev;

      const novoIdx = direcao === 'cima' ? idx - 1 : idx + 1;
      if (novoIdx < 0 || novoIdx >= painis.length) return prev;

      [painis[idx], painis[novoIdx]] = [painis[novoIdx], painis[idx]];
      // Reordenar índices
      painis.forEach((p, i) => { p.ordem = i; });

      return { ...prev, [subAba]: painis };
    });
  }, [subAbaAtiva]);

  // Redimensionar painel
  const handleRedimensionar = useCallback((painelId: string, tamanho: 'S' | 'M' | 'L') => {
    setLayoutEstado((prev) => {
      const subAba = subAbaAtiva;
      const painis = prev[subAba].map((p) =>
        p.id === painelId ? { ...p, tamanho } : p
      );
      return { ...prev, [subAba]: painis };
    });
  }, [subAbaAtiva]);

  // Toggle layout liberado/travado
  const handleToggleLayout = useCallback(() => {
    setLayoutLiberado((v) => !v);
    if (primeiraVezLayout) {
      setPrimeiraVezLayout(false);
      // Aqui poderia mostrar uma dica (toast) na primeira vez
    }
  }, [primeiraVezLayout]);

  // Expandir/recolher tudo
  const handleExpandirTudo = useCallback(() => {
    setLayoutEstado((prev) => {
      const subAba = subAbaAtiva;
      const painis = prev[subAba].map((p) => ({ ...p, recolhido: false }));
      return { ...prev, [subAba]: painis };
    });
  }, [subAbaAtiva]);

  const handleRecolherTudo = useCallback(() => {
    setLayoutEstado((prev) => {
      const subAba = subAbaAtiva;
      const painis = prev[subAba].map((p) => ({ ...p, recolhido: true }));
      return { ...prev, [subAba]: painis };
    });
  }, [subAbaAtiva]);

  // Obter painéis da sub-aba ativa com layout
  const filtros = { tipoPersonagem, papel };
  const painisComLayout = obterPainelsComLayout(subAbaAtiva, layoutEstado[subAbaAtiva], filtros);

  // Preparar props para os painéis
  const painisRender = painisComLayout.map((p) => ({
    id: p.id,
    titulo: p.titulo,
    Componente: p.componente,
    props: {
      personagemId: personagem.id,
      tipoPersonagem,
      papel,
      email,
      onRecarregar: handleRecarregar,
      recarga,
      referenciaAmeacaId,
    } as PainelProps,
    layout: p.layout,
  }));

  return (
    <div className="ficha-completa" ref={fichaRef}>

      {/* Cabeçalho fixo da ficha; a altura dele posiciona a barra de sub-abas. */}
      <div className="ficha-completa__marcador" ref={marcadorRef} aria-hidden="true" />
      <div
        className={`ficha-completa__cabecalho${cabecalhoCompacto ? ' ficha-completa__cabecalho--compacto' : ''}`}
        ref={cabecalhoRef}
      >
        <CabecalhoFicha
          personagemId={personagem.id}
          nome={personagem.nome}
          tipoPersonagem={tipoPersonagem}
          papel={papel}
          onRecarregar={handleRecarregar}
          recarga={recarga}
        />
      </div>

      {/* Conteúdo principal */}
      <main className="ficha-completa__main">
        {/* Liberação / ameaça / imagens */}
        <div className="ficha-completa__topo">
          {subtitulo && <p className="ficha-subtitulo">{subtitulo}</p>}
          {acoes}
          <ResumoAmeaca
            key={`ameaca-${recarga}`}
            personagemId={personagem.id}
            referenciaId={referenciaAmeacaId}
          />
          {tipoPersonagem === 'NPC' && papel === 'mestre' && (
            <PainelLiberacaoNpc personagemId={personagem.id} />
          )}
          {tipoPersonagem === 'PC' && <PainelLiberacaoPc personagemId={personagem.id} />}
          <EditorImagensFicha
            key={`imagens-${recarga}`}
            personagemId={personagem.id}
            tipoPersonagem={tipoPersonagem}
            papel={papel}
            email={email}
          />
        </div>

        {/* Sub-abas + Grade de painéis */}
        <div ref={subAbasRef}>
          <SubAbasFicha
            subAbaAtiva={subAbaAtiva}
            onMudarSubAba={handleMudarSubAba}
            onExpandirTudo={handleExpandirTudo}
            onRecolherTudo={handleRecolherTudo}
            temLayoutLiberado={layoutLiberado}
            onToggleLayout={handleToggleLayout}
          >
            <GradePainel
              painis={painisRender}
              layoutLiberado={layoutLiberado}
              onToggleRecolher={handleToggleRecolher}
              onMover={handleMover}
              onRedimensionar={handleRedimensionar}
            />
          </SubAbasFicha>
        </div>

        {/* Secões extras (Cola de mesa, Seções, Versões, Citado em) */}
        <div className="ficha-completa__extras">
          <EditorSecoes key={`secoes-${recarga}`} personagemId={personagem.id} email={email} papel={papel} />
          {tipoPersonagem === 'PC' && (papel === 'jogador' || papel === 'mestre') && (
            <CitadoEm personagemId={personagem.id} />
          )}
          <EditorVersoes
            personagemId={personagem.id}
            onRestaurado={handleRecarregar}
          />
        </div>
      </main>
    </div>
  );
}