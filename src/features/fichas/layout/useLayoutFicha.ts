import { useCallback, useEffect, useState } from 'react';
import { SUB_ABAS, type SubAbaId } from '../widgets/registro';
import {
  ehLayoutPadrao,
  layoutInicial,
  layoutsIguais,
  mesclarComRegistro,
  reducerLayout,
  type AcaoLayout,
  type LayoutEstado,
} from '../layoutFicha';
import type { LayoutsCarregados, SincronizadorLayout } from './sincronizarLayout';

// UI.6 — layout da Ficha por usuário, personagem e sub-aba (spec 5.3 a 6).
// Abre com o cache do aparelho, depois confere o banco. Grava ao travar o
// cadeado (Concluir, cadeado ou trava automática) e, com o layout travado, a
// cada recolher ou expandir. Sem rede, a gravação fica na fila e sai quando a
// conexão volta.

type Estado = {
  /** `email|personagemId` a que este layout pertence. */
  dono: string;
  layout: LayoutEstado;
  /** O que já foi mandado gravar (ou veio do cache/banco), por sub-aba. */
  persistido: LayoutEstado;
};

const ABAS: SubAbaId[] = SUB_ABAS.map((s) => s.id);

function estadoInicial(dono: string): Estado {
  const layout = layoutInicial();
  return { dono, layout, persistido: layout };
}

/** Aplica um layout carregado. Aba com mudança local ainda não gravada mantém a mudança. */
export function aplicarCarregado(estado: Estado, layouts: LayoutsCarregados): Estado {
  let layout = estado.layout;
  let persistido = estado.persistido;
  for (const aba of ABAS) {
    if (!(aba in layouts)) continue;
    const carregado = mesclarComRegistro(aba, layouts[aba]);
    const semMudancaLocal = layoutsIguais(layout[aba], persistido[aba]);
    persistido = { ...persistido, [aba]: carregado };
    if (semMudancaLocal && !layoutsIguais(layout[aba], carregado)) {
      layout = reducerLayout(layout, { tipo: 'carregar', layouts: { [aba]: layouts[aba] } });
    }
  }
  return { ...estado, layout, persistido };
}

/** Sub-abas cujo layout mudou desde a última gravação. */
export function abasAlteradas(estado: Estado): SubAbaId[] {
  return ABAS.filter((aba) => !layoutsIguais(estado.layout[aba], estado.persistido[aba]));
}

export function useLayoutFicha(
  sincronizador: SincronizadorLayout,
  email: string,
  personagemId: string,
  layoutLiberado: boolean,
) {
  const dono = `${email}|${personagemId}`;
  const [guardado, setEstado] = useState<Estado>(() => estadoInicial(dono));
  const [erroGravacao, setErroGravacao] = useState(false);
  // Trocou de ficha sem desmontar: começa do padrão até o layout dela chegar.
  const estado = guardado.dono === dono ? guardado : estadoInicial(dono);

  const despachar = useCallback(
    (acao: AcaoLayout) =>
      setEstado((s) => {
        const atual = s.dono === dono ? s : estadoInicial(dono);
        return { ...atual, layout: reducerLayout(atual.layout, acao) };
      }),
    [dono],
  );

  // Carregar: cache do aparelho primeiro, depois o banco.
  useEffect(() => {
    let ativo = true;
    const aplicar = (layouts: LayoutsCarregados | null) => {
      if (!ativo || !layouts) return;
      setEstado((s) => aplicarCarregado(s.dono === dono ? s : estadoInicial(dono), layouts));
    };
    (async () => {
      try {
        aplicar(await sincronizador.carregarCache(email, personagemId));
      } catch {
        // Sem IndexedDB: segue só com o banco.
      }
      try {
        aplicar(await sincronizador.carregarBanco(email, personagemId, ABAS));
      } catch {
        // Sem banco nem cache: fica o padrão do registro.
      }
    })();
    return () => {
      ativo = false;
    };
  }, [sincronizador, dono, email, personagemId]);

  // Gravar: só com o cadeado travado, e só as sub-abas que mudaram.
  // A chave leva o conteúdo: duas mudanças seguidas na mesma aba gravam as duas.
  const alteradas = layoutLiberado || estado.dono !== guardado.dono ? [] : abasAlteradas(estado);
  const aGravar = alteradas.length
    ? JSON.stringify(Object.fromEntries(alteradas.map((aba) => [aba, estado.layout[aba]])))
    : '';
  useEffect(() => {
    if (!aGravar) return;
    const layouts = JSON.parse(aGravar) as Partial<LayoutEstado>;
    setEstado((s) => (s.dono === dono ? { ...s, persistido: { ...s.persistido, ...layouts } } : s));
    Promise.all(
      (Object.keys(layouts) as SubAbaId[]).map((aba) => {
        const layout = layouts[aba]!;
        return sincronizador
          .gravar({ email, personagemId, aba, layout: ehLayoutPadrao(aba, layout) ? null : layout })
          .catch(() => false);
      }),
    ).then((resultados) => setErroGravacao(!resultados.every(Boolean)));
  }, [aGravar, sincronizador, dono, email, personagemId]);

  const tentarDeNovo = useCallback(() => {
    sincronizador
      .enviarFila(email)
      .catch(() => false)
      .then((ok) => setErroGravacao(!ok));
  }, [sincronizador, email]);

  // Conexão voltou: envia o que ficou na fila.
  useEffect(() => {
    const aoVoltar = () => tentarDeNovo();
    window.addEventListener('online', aoVoltar);
    return () => window.removeEventListener('online', aoVoltar);
  }, [tentarDeNovo]);

  return { layout: estado.layout, despachar, erroGravacao, tentarDeNovo };
}
