import { useEffect } from 'react';
import { supabase } from '../../shared/supabase';
import { conectarChat } from './chat';
import { chatEstaAberto, salvarMensagemChat } from './historico';

// F9.3 — bipe curto via WebAudio quando chega mensagem de outra pessoa
// com o chat fechado. Sem permissão/áudio disponível, falha em silêncio.
let contextoAudio: AudioContext | null = null;

function tocarAvisoChat(): void {
  try {
    contextoAudio ??= new AudioContext();
    const oscilador = contextoAudio.createOscillator();
    const ganho = contextoAudio.createGain();
    oscilador.frequency.value = 880;
    oscilador.type = 'sine';
    ganho.gain.setValueAtTime(0.06, contextoAudio.currentTime);
    ganho.gain.exponentialRampToValueAtTime(
      0.001,
      contextoAudio.currentTime + 0.2,
    );
    oscilador.connect(ganho);
    ganho.connect(contextoAudio.destination);
    oscilador.start();
    oscilador.stop(contextoAudio.currentTime + 0.2);
  } catch {
    // Autoplay bloqueado ou sem áudio: o badge visual já avisa.
  }
}

// F9.2 — ouvinte global do chat: conectado em qualquer aba, grava cada
// mensagem no Dexie do aparelho (nada vai ao servidor). É o que permite
// o histórico sobreviver a recarregamentos e o contador de não lidas
// da F9.3 contar mensagens recebidas com o chat fechado.
export function OuvinteChat({ email }: { email: string }) {
  useEffect(() => {
    let ativo = true;
    let conexao: ReturnType<typeof conectarChat> | null = null;
    void (async () => {
      const { data: sessao } = await supabase.auth.getSession();
      if (sessao.session?.access_token) {
        await supabase.realtime.setAuth(sessao.session.access_token);
      }
      if (!ativo) return;
      conexao = conectarChat((mensagem) => {
        void salvarMensagemChat(mensagem, email);
        if (mensagem.de !== email && !chatEstaAberto()) {
          tocarAvisoChat();
        }
      });
    })();
    return () => {
      ativo = false;
      conexao?.desconectar();
    };
  }, [email]);

  return null;
}
