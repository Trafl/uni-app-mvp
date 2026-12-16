import { useEffect, useState } from 'react';
import { contarNaoLidas, ouvirMudancaNaoLidas } from './historico';

// F9.3 — contador de mensagens não lidas do chat (Dexie local),
// atualizado a cada gravação/leitura sem recarregar.
export function useNaoLidasChat(email: string): number {
  const [naoLidas, setNaoLidas] = useState(0);

  useEffect(() => {
    let ativo = true;
    const atualizar = () => {
      void contarNaoLidas(email).then((total) => {
        if (ativo) setNaoLidas(total);
      });
    };
    atualizar();
    const cancelar = ouvirMudancaNaoLidas(atualizar);
    return () => {
      ativo = false;
      cancelar();
    };
  }, [email]);

  return naoLidas;
}
