import { useEffect, useState } from 'react';

// Evento disparado quando os itens de um personagem mudam (detail: personagemId).
export const EVENTO_ITENS_ALTERADOS = 'uni:itens-alterados';

// Contador que sobe a cada mudança nos itens do personagem: entra nas
// dependências das leituras do cálculo para a ficha refazer a conta quando um
// equipamento é ativado, desativado, transferido ou tem os efeitos editados.
export function useVersaoItens(personagemId: string): number {
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    const aoMudar = (evento: Event) => {
      if ((evento as CustomEvent<string>).detail === personagemId) setVersao((v) => v + 1);
    };
    window.addEventListener(EVENTO_ITENS_ALTERADOS, aoMudar);
    return () => window.removeEventListener(EVENTO_ITENS_ALTERADOS, aoMudar);
  }, [personagemId]);
  return versao;
}
