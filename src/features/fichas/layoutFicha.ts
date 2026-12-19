import { layoutPadraoSubAba, SUB_ABAS, type PainelLayout, type SubAbaId } from './widgets/registro';

// Layout da grade da Ficha por sub-aba (spec de interface 5.3 a 5.5).
// Guarda só id, ordem, tamanho e recolhido; nunca dado da ficha.
// UI.5: em memória. UI.6 grava em preferencias_layout.

export type Tamanho = PainelLayout['tamanho'];
export type LayoutEstado = Record<SubAbaId, PainelLayout[]>;

export type AcaoLayout =
  /** Arrasto: o painel `ativo` passa a ocupar a posição de `sobre`. */
  | { tipo: 'mover'; subAba: SubAbaId; ativo: string; sobre: string }
  | { tipo: 'redimensionar'; subAba: SubAbaId; id: string; tamanho: Tamanho }
  | { tipo: 'definirRecolhido'; subAba: SubAbaId; id: string; recolhido: boolean }
  | { tipo: 'definirTodosRecolhidos'; subAba: SubAbaId; recolhido: boolean }
  | { tipo: 'restaurarPadrao'; subAba: SubAbaId };

export function layoutInicial(): LayoutEstado {
  return Object.fromEntries(SUB_ABAS.map((s) => [s.id, layoutPadraoSubAba(s.id)])) as LayoutEstado;
}

function renumerar(painis: PainelLayout[]): PainelLayout[] {
  return painis.map((p, i) => (p.ordem === i ? p : { ...p, ordem: i }));
}

function alterarPainel(
  estado: LayoutEstado,
  subAba: SubAbaId,
  id: string,
  mudar: (p: PainelLayout) => PainelLayout,
): LayoutEstado {
  const painis = estado[subAba];
  const indice = painis.findIndex((p) => p.id === id);
  if (indice === -1) return estado;
  const novo = mudar(painis[indice]);
  if (novo === painis[indice]) return estado;
  const lista = [...painis];
  lista[indice] = novo;
  return { ...estado, [subAba]: lista };
}

/** Reducer do layout. Ação sem efeito devolve o mesmo objeto de estado. */
export function reducerLayout(estado: LayoutEstado, acao: AcaoLayout): LayoutEstado {
  switch (acao.tipo) {
    case 'mover': {
      const painis = estado[acao.subAba];
      const de = painis.findIndex((p) => p.id === acao.ativo);
      const para = painis.findIndex((p) => p.id === acao.sobre);
      if (de === -1 || para === -1 || de === para) return estado;
      const lista = [...painis];
      const [movido] = lista.splice(de, 1);
      lista.splice(para, 0, movido);
      return { ...estado, [acao.subAba]: renumerar(lista) };
    }
    case 'redimensionar':
      return alterarPainel(estado, acao.subAba, acao.id, (p) =>
        p.tamanho === acao.tamanho ? p : { ...p, tamanho: acao.tamanho },
      );
    case 'definirRecolhido':
      return alterarPainel(estado, acao.subAba, acao.id, (p) =>
        p.recolhido === acao.recolhido ? p : { ...p, recolhido: acao.recolhido },
      );
    case 'definirTodosRecolhidos': {
      const painis = estado[acao.subAba];
      if (painis.every((p) => p.recolhido === acao.recolhido)) return estado;
      return {
        ...estado,
        [acao.subAba]: painis.map((p) => (p.recolhido === acao.recolhido ? p : { ...p, recolhido: acao.recolhido })),
      };
    }
    case 'restaurarPadrao':
      return { ...estado, [acao.subAba]: layoutPadraoSubAba(acao.subAba) };
  }
}

/**
 * Vizinho de `id` na lista visível, para os botões "subir" e "descer".
 * Usa a lista visível (e não a do estado) para pular painéis sem acesso.
 */
export function vizinho(ids: string[], id: string, direcao: 'cima' | 'baixo'): string | null {
  const i = ids.indexOf(id);
  if (i === -1) return null;
  const j = direcao === 'cima' ? i - 1 : i + 1;
  return j >= 0 && j < ids.length ? ids[j] : null;
}

/** 5 minutos sem interação no modo liberado: o cadeado volta a travar (spec 5.3). */
export const TEMPO_TRAVA_MS = 5 * 60 * 1000;

/**
 * Temporizador da trava automática. `interagiu` reinicia a contagem; ao fim
 * dela, `onTravar` é chamado uma vez. `parar` cancela sem travar.
 */
export function criarTravaAutomatica(onTravar: () => void, tempoMs = TEMPO_TRAVA_MS) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  function parar() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }
  function interagiu() {
    parar();
    timer = setTimeout(() => {
      timer = null;
      onTravar();
    }, tempoMs);
  }
  return { interagiu, parar };
}
