import { useEffect } from 'react';
import type { Papel } from '../auth/papel';
import { gravarMaximos, passaRecursos } from './divisaoVinculo';
import type { VinculosDaFicha } from './familiares';
import { useVersaoItens } from './versaoItens';

const avisar = (falha: unknown) => console.error('Não foi possível atualizar a divisão de status.', falha);

type Entrada = {
  personagemId: string;
  papel: Papel;
  vinculos: VinculosDaFicha;
  /** Sobe a cada mudança salva na ficha. */
  recarga: number;
  /** O máximo de quem dá a esta ficha mudou no banco. */
  onMudou: () => void;
};

/**
 * Mantém em dia os máximos de Vida, Estamina e PM que os vínculos dividem
 * (F17.10): os desta ficha, a cada mudança salva; e, para o mestre, os de quem dá
 * a ela, ao abrir. Sem recurso marcado em nenhum vínculo, não faz nada.
 */
export function useMaximosDivisao({ personagemId, papel, vinculos, recarga, onMudou }: Entrada) {
  const { familiares, ligadoA } = vinculos;
  const versaoItens = useVersaoItens(personagemId);
  const estaDa =
    (ligadoA !== null && passaRecursos(ligadoA.divisao, 'familiar')) ||
    familiares.some((f) => passaRecursos(f.divisao, 'dono'));
  const quemDa =
    papel === 'mestre'
      ? [
          ...(ligadoA && passaRecursos(ligadoA.divisao, 'dono') ? [ligadoA.id] : []),
          ...familiares.filter((f) => passaRecursos(f.divisao, 'familiar')).map((f) => f.id),
        ].join(' ')
      : '';

  useEffect(() => {
    if (estaDa) gravarMaximos(personagemId).catch(avisar);
  }, [estaDa, personagemId, recarga, versaoItens]);

  useEffect(() => {
    if (!quemDa) return;
    let ativo = true;
    Promise.all(quemDa.split(' ').map(gravarMaximos))
      .then((mudou) => {
        if (ativo && mudou.includes(true)) onMudou();
      })
      .catch(avisar);
    return () => {
      ativo = false;
    };
  }, [quemDa, onMudou]);
}
