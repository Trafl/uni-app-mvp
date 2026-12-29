import { lazy, Suspense, useState, useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { CabecalhoFicha } from './CabecalhoFicha';
import { SubAbasFicha } from './SubAbasFicha';
import { GradePainel } from './GradePainel';
import { PainelLiberacaoNpc } from './PainelLiberacaoNpc';
import { PainelLiberacaoPc } from './PainelLiberacaoPc';
import { ResumoAmeaca } from './ResumoAmeaca';
import { CitadoEm } from '../links/CitadoEm';
import { EditorSecoes } from './EditorSecoes';
import { EditorImagensFicha } from './EditorImagensFicha';
import { AbaFamiliares } from './AbaFamiliares';
import { DivisaoLeitura, DivisaoStatus } from './DivisaoStatus';
import { FichaFamiliarLeitura } from './FichaFamiliarLeitura';
import { VinculoFicha } from './VinculoFicha';
import type { Familiar, VinculosDaFicha } from './familiares';
import { useMaximosDivisao } from './useMaximosDivisao';
import { useVinculosFicha } from './useVinculosFicha';
import { type AbaFichaId, type SubAbaId, obterPainelsComLayout } from './widgets/registro';
import { criarTravaAutomatica, temArranjoPadrao, type Tamanho } from './layoutFicha';
import { useLayoutFicha } from './layout/useLayoutFicha';
import { sincronizadorLayout } from './layout/armazemLayout';
import type { Papel } from '../auth/papel';
import type { PainelProps } from './widgets/registro';
import { Gaveta } from '../../ui/Gaveta';
import { BotaoCalculos, GavetaCalculos } from './Calculos';
import './FichaCompleta.css';

// Só o mestre abre: o jogador não baixa.
const FaccoesDoConteudo = lazy(() =>
  import('../faccoes/FaccoesDoConteudo').then((m) => ({ default: m.FaccoesDoConteudo })),
);

type Props = {
  personagem: { id: string; nome: string };
  tipoPersonagem: 'PC' | 'NPC';
  papel: Papel;
  email: string;
  /** Linha abaixo do cabeçalho (ex.: dono do PC, se o NPC está liberado). */
  subtitulo?: string;
  /** Ações do mestre sobre a ficha (marcar morte do PC, apagar NPC). */
  acoes?: ReactNode;
  /** PC de referência do nível de ameaça (spec 5.8); escolhido fora da ficha. */
  referenciaAmeacaId?: string;
  /** PC arquivado: marca de morto no cabeçalho (F17.1). */
  morto?: boolean;
  /** Ficha aberta a partir da de quem o familiar está ligado: volta para ela. */
  onVoltarAoDono?: () => void;
  /** Sobe a cada pedido de abrir a sub-aba Familiares, vindo do aviso (F17.10). */
  pedidoFamiliares?: number;
};

type PropsPrincipal = Props & {
  vinculos: VinculosDaFicha;
  recarregarVinculos: () => void;
  abaInicial: AbaFichaId;
  /** Familiar cuja ficha acabou de fechar. */
  focarFamiliar?: string;
  onAbrirFamiliar: (familiar: Familiar) => void;
};

// Dica do cadeado: aparece na primeira vez que o layout é liberado (spec 5.3).
const CHAVE_DICA_CADEADO = 'unipolaris:dica-cadeado-vista';

// Altura aproximada da faixa compacta: no celular ela não tem o ajuste rápido.
function alturaFaixa(): number {
  return typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 768px)').matches ? 112 : 60;
}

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

// A ficha e, no lugar dela, a de um familiar aberto pela aba Familiares (spec
// 5.14): o mestre edita, o jogador lê. Um familiar pode ter os próprios.
export function FichaCompleta(props: Props) {
  const { personagem, papel, morto, pedidoFamiliares } = props;
  const { familiares, ligadoA, recarregar } = useVinculosFicha(personagem.id);
  const [aberto, setAberto] = useState<Familiar | null>(null);
  const [ultimoAberto, setUltimoAberto] = useState<string>();
  const voltarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    window.scrollTo({ top: 0 });
    voltarRef.current?.focus({ preventScroll: true });
  }, [aberto]);

  // O aviso pode falar de um vínculo que a ficha aberta ainda não conhece.
  useEffect(() => {
    if (!pedidoFamiliares) return;
    setAberto(null);
    recarregar();
  }, [pedidoFamiliares]);

  function voltar() {
    setAberto(null);
    recarregar();
  }

  if (aberto && papel !== 'mestre') {
    return (
      <FichaFamiliarLeitura
        familiar={aberto}
        dono={{ nome: personagem.nome, vivo: !morto }}
        onVoltar={voltar}
      />
    );
  }
  if (aberto) {
    return (
      <>
        <button ref={voltarRef} type="button" className="botao--secundario familiar__voltar" onClick={voltar}>
          Voltar para {personagem.nome}
        </button>
        <FichaCompleta
          key={aberto.id}
          personagem={{ id: aberto.id, nome: aberto.nome }}
          tipoPersonagem={aberto.tipo}
          papel={papel}
          email={props.email}
          referenciaAmeacaId={props.referenciaAmeacaId}
          morto={!aberto.ativo}
          onVoltarAoDono={voltar}
        />
      </>
    );
  }
  return (
    <FichaPrincipal
      {...props}
      vinculos={{ familiares, ligadoA }}
      recarregarVinculos={recarregar}
      abaInicial={ultimoAberto ? 'familiares' : 'resumo'}
      focarFamiliar={ultimoAberto}
      onAbrirFamiliar={(familiar) => {
        setUltimoAberto(familiar.id);
        setAberto(familiar);
      }}
    />
  );
}

function FichaPrincipal({
  personagem,
  tipoPersonagem,
  papel,
  email,
  subtitulo,
  acoes,
  referenciaAmeacaId,
  morto,
  onVoltarAoDono,
  pedidoFamiliares,
  vinculos,
  recarregarVinculos,
  abaInicial,
  focarFamiliar,
  onAbrirFamiliar,
}: PropsPrincipal) {
  const [abaEscolhida, setSubAbaAtiva] = useState<AbaFichaId>(abaInicial);
  useEffect(() => {
    if (pedidoFamiliares) setSubAbaAtiva('familiares');
  }, [pedidoFamiliares]);
  const { familiares, ligadoA } = vinculos;
  const temFamiliares = familiares.length > 0;
  // Sem o último familiar, a aba some e a ficha volta ao Resumo.
  const abaAtiva: AbaFichaId = abaEscolhida === 'familiares' && !temFamiliares ? 'resumo' : abaEscolhida;
  // Familiares não tem painéis nem layout; o resto da ficha não a conhece.
  const naAbaFamiliares = abaAtiva === 'familiares';
  const subAbaAtiva: SubAbaId = abaAtiva === 'familiares' ? 'resumo' : abaAtiva;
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
  // Gaveta "Cálculos" (F17.7), só do mestre: fica aberta enquanto ele edita.
  const [calculosAbertos, setCalculosAbertos] = useState(false);
  const fecharCalculos = useCallback(() => setCalculosAbertos(false), []);
  const [mostrarDica, setMostrarDica] = useState(false);
  const fichaRef = useRef<HTMLDivElement>(null);
  const cabecalhoRef = useRef<HTMLDivElement>(null);
  const subAbasRef = useRef<HTMLDivElement>(null);
  const marcadorRef = useRef<HTMLDivElement>(null);
  // Página rolada além do cabeçalho: no celular ele vira uma faixa compacta (spec 5.1).
  const [cabecalhoCompacto, setCabecalhoCompacto] = useState(false);

  // Altura do cabeçalho fixo. O cheio rola com a página e só a faixa compacta
  // gruda; antes dela, a barra de sub-abas gruda no topo.
  function alturaCabecalhoVisivel(): number {
    const bloco = cabecalhoRef.current;
    if (!bloco?.classList.contains('ficha-completa__cabecalho--compacto')) return 0;
    const cabecalho = bloco?.firstElementChild;
    return cabecalho instanceof HTMLElement ? cabecalho.offsetHeight : 0;
  }

  // Ao trocar de sub-aba com a barra já grudada, a aba nova começa logo abaixo
  // dela; sem isso a página fica no meio (ou depois) do conteúdo novo.
  const handleMudarSubAba = useCallback((id: string) => {
    setSubAbaAtiva(id as AbaFichaId);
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
    // Ao trocar de modo, mede de novo antes de pintar: a barra de sub-abas já
    // nasce logo abaixo da faixa.
  }, [cabecalhoCompacto]);

  // Abre do alto: com a rolagem da lista ou da aba anterior, a ficha começaria
  // já na faixa compacta, sem o retrato, a facção e o poder total.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  // O marcador fica logo abaixo do cabeçalho: quando ele chega à altura da
  // faixa, ela cobre o fim do cabeçalho cheio, sem vão e sem empurrar as abas.
  // Para baixo a área não tem fim: em janela baixa o marcador começa fora da
  // tela, e um salto de rolagem o levaria de "fora embaixo" a "fora em cima" sem
  // o observador avisar.
  useLayoutEffect(() => {
    const marcador = marcadorRef.current;
    if (!marcador || typeof IntersectionObserver === 'undefined') return;
    const altura = alturaFaixa();
    const observador = new IntersectionObserver((entradas) => {
      // Com a página ocupada pode vir mais de uma: vale a última.
      setCabecalhoCompacto(!entradas[entradas.length - 1].isIntersecting);
    }, { rootMargin: `-${altura}px 0px 1000000px 0px` });
    observador.observe(marcador);
    return () => observador.disconnect();
  }, []);

  // Recarregar dados (chamado pelos painéis após salvar)
  const handleRecarregar = useCallback(() => {
    setRecarga((v) => v + 1);
  }, []);

  useMaximosDivisao({ personagemId: personagem.id, papel, vinculos, recarga, onMudou: handleRecarregar });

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
      familiar: ligadoA !== null,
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
          calculos={
            papel === 'mestre' && (
              <BotaoCalculos aberta={calculosAbertos} onAlternar={() => setCalculosAbertos((aberta) => !aberta)} />
            )
          }
          morto={morto}
          poder={
            <ResumoAmeaca
              personagemId={personagem.id}
              nome={personagem.nome}
              referenciaId={referenciaAmeacaId}
              // O jogador só abre esta ficha no próprio PC.
              ocultarNivel={papel !== 'mestre' && tipoPersonagem === 'PC'}
              recarga={recarga}
            />
          }
          vinculo={
            ligadoA && (
              <VinculoFicha
                dono={ligadoA.nome}
                afinidade={ligadoA.afinidade}
                nota={ligadoA.nota}
                onVoltar={onVoltarAoDono}
              />
            )
          }
        />
      </div>
      <div className="ficha-completa__marcador" ref={marcadorRef} aria-hidden="true" />

      {/* Conteúdo principal */}
      <main className="ficha-completa__main">
        {/* Liberação / ameaça / imagens */}
        <div className="ficha-completa__topo">
          {subtitulo && <p className="ficha-subtitulo">{subtitulo}</p>}
          {acoes}
          {ligadoA &&
            (papel === 'mestre' ? (
              <DivisaoStatus
                key={ligadoA.id}
                familiar={personagem}
                dono={ligadoA}
                divisao={ligadoA.divisao}
                onMudou={() => {
                  recarregarVinculos();
                  handleRecarregar();
                }}
              />
            ) : (
              <DivisaoLeitura familiar={personagem.nome} dono={ligadoA.nome} divisao={ligadoA.divisao} />
            ))}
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

        {papel === 'mestre' && (
          <GavetaCalculos
            aberta={calculosAbertos}
            onFechar={fecharCalculos}
            personagemId={personagem.id}
            referenciaAmeacaId={referenciaAmeacaId}
            recarga={recarga}
            nome={personagem.nome}
            vinculos={vinculos}
          />
        )}

        {/* Sub-abas + Grade de painéis */}
        <div ref={subAbasRef}>
          <SubAbasFicha
            subAbaAtiva={abaAtiva}
            temFamiliares={temFamiliares}
            onMudarSubAba={handleMudarSubAba}
            onExpandirTudo={naAbaFamiliares ? undefined : handleExpandirTudo}
            onRecolherTudo={naAbaFamiliares ? undefined : handleRecolherTudo}
            temLayoutLiberado={layoutLiberado}
            onToggleLayout={naAbaFamiliares ? undefined : handleToggleLayout}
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
            {naAbaFamiliares ? (
              <AbaFamiliares
                donoId={personagem.id}
                donoNome={personagem.nome}
                recarga={recarga}
                familiares={familiares}
                papel={papel}
                donoVivo={!morto}
                focarId={focarFamiliar}
                onAbrir={onAbrirFamiliar}
                onMudou={recarregarVinculos}
              />
            ) : (
              <GradePainel
                painis={painisRender}
                layoutLiberado={layoutLiberado}
                // Com o cadeado aberto valem os tamanhos reais, que são os que se arrastam e se mudam.
                arranjo={
                  !layoutLiberado && subAbaAtiva === 'resumo' && temArranjoPadrao(subAbaAtiva, layoutEstado[subAbaAtiva])
                    ? 'resumo'
                    : undefined
                }
                onMover={handleMover}
                onRedimensionar={handleRedimensionar}
                onDefinirRecolhido={handleDefinirRecolhido}
                onRestaurarPadrao={handleRestaurarPadrao}
                onConcluir={travar}
              />
            )}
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

        {papel === 'mestre' && !naAbaFamiliares && subAbaAtiva === 'resumo' && (
          <Suspense fallback={null}>
            <FaccoesDoConteudo tipo="personagem" id={personagem.id} />
          </Suspense>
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