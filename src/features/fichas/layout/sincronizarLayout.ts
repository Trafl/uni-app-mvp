import type { PainelLayout, SubAbaId } from '../widgets/registro';

// UI.6 — persistência do layout da Ficha (spec de interface, seção 6).
// Fonte: tabela preferencias_layout. Cache offline e fila de escrita ficam no
// aparelho (Dexie). Esta camada não conhece Dexie nem Supabase: recebe os dois
// por interface, para ser testada sem banco.
//
// Layout `null` = padrão do registro = sem linha no banco ("Restaurar padrão"
// apaga a linha, spec 5.5).

export type LayoutGravado = PainelLayout[] | null;

export type ChaveLayout = { email: string; personagemId: string; aba: SubAbaId };

export type RegistroLayout = ChaveLayout & { layout: LayoutGravado };

/** Gravação pendente. `versao` cresce a cada nova gravação da mesma chave. */
export type ItemFila = RegistroLayout & { versao: number };

/** Armazenamento do aparelho (Dexie em produção). */
export interface ArmazemLocal {
  lerCache(email: string, personagemId: string): Promise<RegistroLayout[]>;
  gravarCache(registro: RegistroLayout): Promise<void>;
  lerFila(email: string): Promise<ItemFila[]>;
  /** Põe na fila, substituindo a gravação pendente da mesma chave. */
  enfileirar(registro: RegistroLayout): Promise<ItemFila>;
  /** Tira da fila só se ainda for a mesma versão (não perde gravação mais nova). */
  tirarDaFila(item: ItemFila): Promise<void>;
}

/** Banco (Supabase em produção). Erro = exceção. */
export interface BancoLayout {
  ler(email: string, personagemId: string): Promise<{ aba: SubAbaId; layout: unknown }[]>;
  gravar(registro: RegistroLayout & { layout: PainelLayout[] }): Promise<void>;
  apagar(chave: ChaveLayout): Promise<void>;
}

export type LayoutsCarregados = Partial<Record<SubAbaId, LayoutGravado>>;

function mesmaChave(a: ChaveLayout, b: ChaveLayout): boolean {
  return a.email === b.email && a.personagemId === b.personagemId && a.aba === b.aba;
}

export function criarSincronizador(local: ArmazemLocal, banco: BancoLayout) {
  // Uma fila por vez: duas chamadas seguidas não enviam o mesmo item duas vezes.
  let envioEmCurso: Promise<boolean> | null = null;

  /** Envia a fila do usuário. Devolve true se ela ficou vazia. */
  function enviarFila(email: string): Promise<boolean> {
    if (envioEmCurso) {
      // Espera o envio atual e tenta de novo, para pegar o que entrou depois.
      return envioEmCurso.then(() => enviarFila(email));
    }
    envioEmCurso = (async () => {
      let tudoEnviado = true;
      for (const item of await local.lerFila(email)) {
        try {
          if (item.layout === null) await banco.apagar(item);
          else await banco.gravar({ ...item, layout: item.layout });
          await local.tirarDaFila(item);
        } catch {
          tudoEnviado = false;
        }
      }
      return tudoEnviado;
    })().finally(() => {
      envioEmCurso = null;
    });
    return envioEmCurso;
  }

  /** Grava no aparelho, põe na fila e tenta enviar. Devolve true se chegou ao banco. */
  async function gravar(registro: RegistroLayout): Promise<boolean> {
    await local.gravarCache(registro);
    await local.enfileirar(registro);
    return enviarFila(registro.email);
  }

  /** Lê só o cache do aparelho (abre rápido e funciona offline). */
  async function carregarCache(email: string, personagemId: string): Promise<LayoutsCarregados> {
    const resultado: LayoutsCarregados = {};
    for (const r of await local.lerCache(email, personagemId)) resultado[r.aba] = r.layout;
    return resultado;
  }

  /**
   * Envia a fila e lê o banco. Aba com gravação ainda pendente fica com a
   * versão do aparelho. Aba sem linha no banco volta ao padrão. Sem rede,
   * devolve null e o cache continua valendo.
   */
  async function carregarBanco(
    email: string,
    personagemId: string,
    abas: SubAbaId[],
  ): Promise<LayoutsCarregados | null> {
    await enviarFila(email);
    let linhas: { aba: SubAbaId; layout: unknown }[];
    try {
      linhas = await banco.ler(email, personagemId);
    } catch {
      return null;
    }
    const pendentes = (await local.lerFila(email)).filter((i) => i.personagemId === personagemId);
    const doBanco = new Map(linhas.map((l) => [l.aba, l.layout]));
    const resultado: LayoutsCarregados = {};
    for (const aba of abas) {
      const chave = { email, personagemId, aba };
      if (pendentes.some((p) => mesmaChave(p, chave))) continue;
      const layout = doBanco.has(aba) ? (doBanco.get(aba) as LayoutGravado) : null;
      resultado[aba] = Array.isArray(layout) ? layout : null;
      await local.gravarCache({ ...chave, layout: resultado[aba] ?? null });
    }
    return resultado;
  }

  return { gravar, enviarFila, carregarCache, carregarBanco };
}

export type SincronizadorLayout = ReturnType<typeof criarSincronizador>;
