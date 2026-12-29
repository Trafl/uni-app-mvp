import { useEffect, useState } from 'react';
import { buscarVinculosDaFicha, type VinculosDaFicha } from './familiares';

const SEM_VINCULOS: VinculosDaFicha = { familiares: [], ligadoA: null };

/** Familiares da ficha e a quem ela está ligada. Se a leitura falhar, a ficha abre sem eles. */
export function useVinculosFicha(personagemId: string) {
  const [vinculos, setVinculos] = useState<VinculosDaFicha>(SEM_VINCULOS);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let ativo = true;
    buscarVinculosDaFicha(personagemId)
      .then((dados) => {
        if (ativo) setVinculos(dados);
      })
      .catch((falha: unknown) => {
        console.error('Não foi possível carregar os familiares.', falha);
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, recarga]);

  return { ...vinculos, recarregar: () => setRecarga((valor) => valor + 1) };
}
