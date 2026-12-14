import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { ouvirAvisos, type AvisoPayload } from './avisos';

type Aviso = AvisoPayload & { id: number; topico: string };

const TEMPO_AVISO_MS = 15000;

// Lista de avisos em tempo real (spec 5.4 e 6.4): assina os tópicos
// recebidos e mostra cada mensagem como toast temporário. O RLS de
// realtime.messages decide quem pode assinar cada canal.
export function AvisosRealtime({ topicos }: { topicos: string[] }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const proximoId = useRef(0);
  const chaveTopicos = topicos.join('|');

  useEffect(() => {
    if (topicos.length === 0) return;
    let ativo = true;
    let cancelar: (() => void) | null = null;

    void (async () => {
      // Garante que o Realtime usa o token do usuário (não a chave anônima).
      const { data: sessao } = await supabase.auth.getSession();
      if (sessao.session?.access_token) {
        await supabase.realtime.setAuth(sessao.session.access_token);
      }
      if (!ativo) return;
      cancelar = ouvirAvisos(topicos, (topico, aviso) => {
        const id = ++proximoId.current;
        setAvisos((atuais) => [...atuais.slice(-4), { ...aviso, id, topico }]);
        setTimeout(() => {
          setAvisos((atuais) => atuais.filter((a) => a.id !== id));
        }, TEMPO_AVISO_MS);
      });
    })();

    return () => {
      ativo = false;
      cancelar?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveTopicos]);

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
