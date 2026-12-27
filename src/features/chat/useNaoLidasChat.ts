import { useEffect, useState } from 'react';
import { contarNaoLidas, ouvirHistoricoChat } from './historico';

// F9.3 — contador de mensagens não lidas do chat (Dexie local),
// atualizado a cada gravação/leitura sem recarregar.
export function useNaoLidasChat(): number {
  const [naoLidas, setNaoLidas] = useState(0);

  useEffect(() => {
    let ativo = true;
    const atualizar = () => {
      void contarNaoLidas().then((total) => {
        if (ativo) setNaoLidas(total);
      });
    };
    atualizar();
    const cancelar = ouvirHistoricoChat(atualizar);
    return () => {
      ativo = false;
      cancelar();
    };
  }, []);

  return naoLidas;
}
