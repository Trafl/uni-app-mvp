import { useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { AvisosRealtime } from './AvisosRealtime';
import { TOPICO_AVISOS_MESTRE } from './avisos';

// Avisos em tempo real do mestre (spec 5.4 e 6.4): assina `afinidade:<id>`
// de cada PC e o canal único `avisos:mestre` das transferências de itens.
// O RLS de realtime.messages garante que só o mestre recebe esses canais.
// (Antes a transferência usava um canal por par de PCs — N² canais
// estouravam o limite do Realtime.)
export function AvisosMestre() {
  const [topicos, setTopicos] = useState<string[]>([]);

  useEffect(() => {
    let ativo = true;
    supabase
      .from('personagens')
      .select('id')
      .eq('tipo', 'PC')
      .then(({ data, error }) => {
        if (!ativo || error || !data) return;
        setTopicos([...data.map((p) => `afinidade:${p.id}`), TOPICO_AVISOS_MESTRE]);
      });
    return () => {
      ativo = false;
    };
  }, []);

  return <AvisosRealtime topicos={topicos} />;
}
