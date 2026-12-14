import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { ouvirAvisos, type AvisoPayload } from './avisos';

type Aviso = AvisoPayload & { id: number; topico: string };

const TEMPO_AVISO_MS = 15000;

// Avisos em tempo real do mestre (spec 5.4): o mestre assina o canal
// `afinidade:<id>` de cada PC e mostra as mensagens como avisos temporários.
// O RLS de realtime.messages garante que só o mestre recebe esses canais.
export function AvisosMestre() {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const proximoId = useRef(0);

  useEffect(() => {
    let ativo = true;
    let cancelar: (() => void) | null = null;

    supabase
      .from('personagens')
      .select('id')
      .eq('tipo', 'PC')
      .then(async ({ data, error }) => {
        if (!ativo || error || !data || data.length === 0) return;
        // Garante que o Realtime usa o token do usuário (não a chave anônima).
        const { data: sessao } = await supabase.auth.getSession();
        if (sessao.session?.access_token) {
          await supabase.realtime.setAuth(sessao.session.access_token);
        }
        if (!ativo) return;
        const topicos = data.map((p) => `afinidade:${p.id}`);
        cancelar = ouvirAvisos(topicos, (topico, aviso) => {
          const id = ++proximoId.current;
          setAvisos((atuais) => [...atuais.slice(-4), { ...aviso, id, topico }]);
          setTimeout(() => {
            setAvisos((atuais) => atuais.filter((a) => a.id !== id));
          }, TEMPO_AVISO_MS);
        });
      });

    return () => {
      ativo = false;
      cancelar?.();
    };
  }, []);

  if (avisos.length === 0) return null;

  return (
    <section className="avisos-realtime" aria-label="Avisos em tempo real">
      {avisos.map((aviso) => (
        <p key={aviso.id} className="aviso-realtime" role="status">
          {aviso.mensagem}
          <button
            type="button"
            className="aviso-realtime__fechar"
            aria-label="Fechar aviso"
            onClick={() => setAvisos((atuais) => atuais.filter((a) => a.id !== aviso.id))}
          >
            ×
          </button>
        </p>
      ))}
    </section>
  );
}
