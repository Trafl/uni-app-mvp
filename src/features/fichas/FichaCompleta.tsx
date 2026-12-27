import { useState, useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { CabecalhoFicha } from './CabecalhoFicha';
import { SubAbasFicha } from './SubAbasFicha';
import { GradePainel } from './GradePainel';
import { PainelLiberacaoNpc } from './PainelLiberacaoNpc';
import { PainelLiberacaoPc } from './PainelLiberacaoPc';
import { ResumoAmeaca } from './ResumoAmeaca';
import { CitadoEm } from '../links/CitadoEm';
import { EditorSecoes } from './EditorSecoes';
import { EditorImagensFicha } from './EditorImagensFicha';
import { type SubAbaId, obterPainelsComLayout } from './widgets/registro';
import { criarTravaAutomatica, type Tamanho } from './layoutFicha';
import { useLayoutFicha } from './layout/useLayoutFicha';
import { sincronizadorLayout } from './layout/armazemLayout';
import type { Papel } from '../auth/papel';
import type { PainelProps } from './widgets/registro';
import { Gaveta } from '../../ui/Gaveta';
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
  /** PC arquivado: marca de morto no cabeçalho (F17.1). */
  morto?: boolean;
};

// Dica do cadeado: aparece na primeira vez que o layout é liberado (spec 5.3).
const CHAVE_DICA_CADEADO = 'unipolaris:dica-cadeado-vista';

function dicaCadeadoJaVista(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_DICA_CADEADO) === '1';
  } catch {
    return false;
  }
}

function marcarDicaCadeadoVista() {
  try {
    window.localStorage.setItem(CHAVE_DICA_CADEADO, '1');
  } catch {
    // Sem armazenamento: a dica pode reaparecer, sem prejuízo.
  }
}

export function FichaCompleta({
  personagem,
  tipoPersonagem,
  papel,
  email,
  subtitulo,
  acoes,
  referenciaAmeacaId,
  morto,
}: Props) {
  const [subAbaAtiva, setSubAbaAtiva] = useState<SubAbaId>('resumo');
  const [layoutLiberado, setLayoutLiberado] = useState(false);
  // Layout por usuário, ficha e sub-aba (UI.6): grava em preferencias_layout ao travar.
  const {
    layout: layoutEstado,
    despachar,
    erroGravacao,
    tentarDeNovo,
  } = useLayoutFicha(sincronizadorLayout, email, personagem.id, layoutLiberado);
  const [recarga, setRecarga] = useState(0);
  // Pop-up "Imagens da ficha", aberto pelo botão ao lado do nome.
  const [imagensAbertas, setImagensAbertas] = useState(false);
  const [mostrarDica, setMostrarDica] = useState(false);
  const fichaRef = useRef<HTMLDivElement>(null);
  const cabecalhoRef = useRef<HTMLDivElement>(null);
  const subAbasRef = useRef<HTMLDivElement>(null);
  const marcadorRef = useRef<HTMLDivElement>(null);
  // Página rolada além do cabeçalho: no celular ele vira uma faixa compacta (spec 5.1).
  const [cabecalhoCompacto, setCabecalhoCompacto] = useState(false);

  // Altura do cabeçalho como aparece na tela (cheio ou compacto).
  // No celular o cabeçalho cheio rola com a página (só a faixa compacta fica
  // fixa), então nesse caso a barra de sub-abas gruda no topo.
  function alturaCabecalhoVisivel(): number {
    const bloco = cabecalhoRef.current;
    const celular = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px)').matches;
    if (celular && !bloco?.classList.contains('ficha-completa__cabecalho--compacto')) return 0;
    const cabecalho = bloco?.firstElementChild;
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

  // O marcador fica logo abaixo do cabeçalho: saiu da tela por cima, o
  // cabeçalho cheio já saiu inteiro e a faixa compacta entra sem deixar vão.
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

  // Cadeado: começa travado (inclusive ao recarregar) e volta a travar após
  // 5 minutos sem interação no modo liberado.
  const travar = useCallback(() => setLayoutLiberado(false), []);

  useEffect(() => {
    if (!layoutLiberado) return;
    const trava = criarTravaAutomatica(travar);
    const eventos = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll'] as const;
    eventos.forEach((e) => window.addEventListener(e, trava.interagiu, { passive: true, capture: true }));
    trava.interagiu();
    return () => {
      trava.parar();
      eventos.forEach((e) => window.removeEventListener(e, trava.interagiu, { capture: true }));
    };
  }, [layoutLiberado, travar]);

  const handleToggleLayout = useCallback(() => {
    if (!layoutLiberado && !dicaCadeadoJaVista()) {
      setMostrarDica(true);
      marcarDicaCadeadoVista();
    }
    setLayoutLiberado(!layoutLiberado);
  }, [layoutLiberado]);

  useEffect(() => {
    if (!layoutLiberado) setMostrarDica(false);
  }, [layoutLiberado]);

  const handleMover = useCallback(
    (ativo: string, sobre: string) => despachar({ tipo: 'mover', subAba: subAbaAtiva, ativo, sobre }),
    [subAbaAtiva],
  );
  const handleRedimensionar = useCallback(
    (id: string, tamanho: Tamanho) => despachar({ tipo: 'redimensionar', subAba: subAbaAtiva, id, tamanho }),
    [subAbaAtiva],
  );
  const handleDefinirRecolhido = useCallback(
    (id: string, recolhido: boolean) => despachar({ tipo: 'definirRecolhido', subAba: subAbaAtiva, id, recolhido }),
    [subAbaAtiva],
  );
  const handleRestaurarPadrao = useCallback(
    () => despachar({ tipo: 'restaurarPadrao', subAba: subAbaAtiva }),
    [subAbaAtiva],
  );
  const handleExpandirTudo = useCallback(
    () => despachar({ tipo: 'definirTodosRecolhidos', subAba: subAbaAtiva, recolhido: false }),
    [subAbaAtiva],
  );
  const handleRecolherTudo = useCallback(
    () => despachar({ tipo: 'definirTodosRecolhidos', subAba: subAbaAtiva, recolhido: true }),
    [subAbaAtiva],
  );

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
          onEditarImagens={() => setImagensAbertas(true)}
          morto={morto}
        />
      </div>
      <div className="ficha-completa__marcador" ref={marcadorRef} aria-hidden="true" />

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
            // O jogador só abre esta ficha no próprio PC.
            ocultarNivel={papel !== 'mestre' && tipoPersonagem === 'PC'}
          />
        </div>

        <Gaveta
          aberta={imagensAbertas}
          onFechar={() => {
            setImagensAbertas(false);
            // Recarrega para o retrato novo aparecer no cabeçalho.
            handleRecarregar();
          }}
          titulo="Imagens da ficha"
          lado="direita"
          tamanho="medio"
        >
          {imagensAbertas && (
            <EditorImagensFicha
              personagemId={personagem.id}
              tipoPersonagem={tipoPersonagem}
              papel={papel}
              email={email}
              mostrarTitulo={false}
            />
          )}
        </Gaveta>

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
            {mostrarDica && (
              <div className="ficha-completa__dica-cadeado" role="note">
                <p>
                  Layout liberado. Arraste cada painel pela alça à esquerda (ou use Espaço e as setas). Toque em
                  Concluir ou no cadeado para travar.
                </p>
                <button type="button" className="botao botao--pequeno" onClick={() => setMostrarDica(false)}>
                  Entendi
                </button>
              </div>
            )}
            {erroGravacao && (
              <div className="ficha-completa__erro-layout" role="alert">
                <p>Layout não salvo.</p>
                <button type="button" className="botao botao--pequeno" onClick={tentarDeNovo}>
                  Tentar de novo
                </button>
              </div>
            )}
            <GradePainel
              painis={painisRender}
              layoutLiberado={layoutLiberado}
              onMover={handleMover}
              onRedimensionar={handleRedimensionar}
              onDefinirRecolhido={handleDefinirRecolhido}
              onRestaurarPadrao={handleRestaurarPadrao}
              onConcluir={travar}
            />
          </SubAbasFicha>
        </div>

        {/* Seções da ficha e "Citado em": só na sub-aba Anotações. Versões tem
            sub-aba própria e não se repete aqui. */}
        {subAbaAtiva === 'anotacoes' && (
          <div className="ficha-completa__extras">
            <EditorSecoes key={`secoes-${recarga}`} personagemId={personagem.id} email={email} papel={papel} />
            {tipoPersonagem === 'PC' && (papel === 'jogador' || papel === 'mestre') && (
              <CitadoEm personagemId={personagem.id} />
            )}
          </div>
        )}

        {/* Liberação da ficha: a do NPC no fim, depois das sub-abas (pedido do
            dono, 19/12/2026); a do PC só na sub-aba Versões, junto das
            versões (pedido do dono, 20/12/2026). */}
        <div className="ficha-completa__liberacao">
          {tipoPersonagem === 'NPC' && papel === 'mestre' && (
            <PainelLiberacaoNpc personagemId={personagem.id} />
          )}
          {tipoPersonagem === 'PC' && subAbaAtiva === 'versoes' && (
            <PainelLiberacaoPc personagemId={personagem.id} />
          )}
        </div>
      </main>
    </div>
  );
}