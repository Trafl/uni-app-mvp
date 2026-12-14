import { useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { AvisosRealtime } from './AvisosRealtime';
import { topicoTransferencia } from './avisos';

// Avisos de transferência do jogador (spec 6.4): ele recebe nos canais
// `transferencia:<meuPc>:<outro>` e `transferencia:<outro>:<meuPc>` de
// todos os outros PCs. O RLS só libera a leitura para o mestre e para os
// donos dos dois PCs do par.
export function AvisosJogador({ pcId }: { pcId: string }) {
  const [topicos, setTopicos] = useState<string[]>([]);

  useEffect(() => {
    let ativo = true;
    supabase
      .from('personagens')
      .select('id')
      .eq('tipo', 'PC')
      .then(({ data, error }) => {
        if (!ativo || error || !data) return;
        const ids = data.map((p) => p.id).filter((id) => id !== pcId);
        setTopicos(ids.flatMap((outro) => [
          topicoTransferencia(pcId, outro),
          topicoTransferencia(outro, pcId),
        ]));
      });
    return () => {
      ativo = false;
    };
  }, [pcId]);

  return <AvisosRealtime topicos={topicos} />;
}
