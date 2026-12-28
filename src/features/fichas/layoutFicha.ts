import { layoutPadraoSubAba, SUB_ABAS, type PainelLayout, type SubAbaId } from './widgets/registro';

// Layout da grade da Ficha por sub-aba (spec de interface 5.3 a 5.5).
// Guarda só id, ordem, tamanho e recolhido; nunca dado da ficha.
// UI.6: gravado em preferencias_layout (ver layout/useLayoutFicha.ts).

export type Tamanho = PainelLayout['tamanho'];
export type LayoutEstado = Record<SubAbaId, PainelLayout[]>;

export type AcaoLayout =
  /** Arrasto: o painel `ativo` passa a ocupar a posição de `sobre`. */
  | { tipo: 'mover'; subAba: SubAbaId; ativo: string; sobre: string }
  | { tipo: 'redimensionar'; subAba: SubAbaId; id: string; tamanho: Tamanho }
  | { tipo: 'definirRecolhido'; subAba: SubAbaId; id: string; recolhido: boolean }
  | { tipo: 'definirTodosRecolhidos'; subAba: SubAbaId; recolhido: boolean }
  | { tipo: 'restaurarPadrao'; subAba: SubAbaId }
  /** Layout gravado chegou (cache ou banco). Sub-aba sem entrada fica como está. */
  | { tipo: 'carregar'; layouts: Partial<Record<SubAbaId, PainelLayout[] | null>> };

export function layoutInicial(): LayoutEstado {
  return Object.fromEntries(SUB_ABAS.map((s) => [s.id, layoutPadraoSubAba(s.id)])) as LayoutEstado;
}

const TAMANHOS_VALIDOS = new Set<Tamanho>(['S', 'M', 'L']);

/**
 * Mescla um layout gravado com o registro (spec 5.5): id desconhecido é
 * ignorado, painel novo entra no fim com o tamanho padrão. Entrada malformada
 * é descartada; o resultado tem exatamente os painéis do registro.
 */
export function mesclarComRegistro(subAba: SubAbaId, salvo: unknown): PainelLayout[] {
  const padrao = layoutPadraoSubAba(subAba);
  if (!Array.isArray(salvo)) return padrao;
  const doRegistro = new Map(padrao.map((p) => [p.id, p]));
  const vistos = new Set<string>();
  const validos = salvo
    .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null)
    .filter((s) => typeof s.id === 'string' && doRegistro.has(s.id) && !vistos.has(s.id) && vistos.add(s.id))
    .map((s, i) => ({ s, i }))
    .sort((a, b) => ordemDe(a.s, a.i) - ordemDe(b.s, b.i) || a.i - b.i)
    .map(({ s }) => {
      const base = doRegistro.get(s.id as string)!;
      return {
        id: base.id,
        ordem: 0,
        tamanho: TAMANHOS_VALIDOS.has(s.tamanho as Tamanho) ? (s.tamanho as Tamanho) : base.tamanho,
        recolhido: typeof s.recolhido === 'boolean' ? s.recolhido : false,
      };
    });
  const novos = padrao.filter((p) => !vistos.has(p.id));
  return renumerar([...validos, ...novos]);
}

function ordemDe(s: Record<string, unknown>, indice: number): number {
  return typeof s.ordem === 'number' && Number.isFinite(s.ordem) ? s.ordem : indice;
}

/** Layout igual ao padrão do registro: não precisa de linha no banco. */
export function ehLayoutPadrao(subAba: SubAbaId, layout: PainelLayout[]): boolean {
  return layoutsIguais(layout, layoutPadraoSubAba(subAba));
}

/** Ordem e tamanhos do padrão, com painéis recolhidos ou não: a grade usa o arranjo do modelo (F16.4). */
export function temArranjoPadrao(subAba: SubAbaId, layout: PainelLayout[]): boolean {
  return ehLayoutPadrao(subAba, layout.map((p) => ({ ...p, recolhido: false })));
}

export function layoutsIguais(a: PainelLayout[], b: PainelLayout[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (p, i) => p.id === b[i].id && p.ordem === b[i].ordem && p.tamanho === b[i].tamanho && p.recolhido === b[i].recolhido,
    )
  );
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
    case 'carregar': {
      let novo = estado;
      for (const subAba of SUB_ABAS.map((s) => s.id)) {
        if (!(subAba in acao.layouts)) continue;
        const lista = mesclarComRegistro(subAba, acao.layouts[subAba]);
        if (layoutsIguais(lista, novo[subAba])) continue;
        novo = { ...novo, [subAba]: lista };
      }
      return novo;
    }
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
