import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../shared/supabase';
import { Toast } from '../../ui/Estado';
import type { Papel } from '../auth/papel';
import { AUTOR_MESTRE, buscarMensagensGuardadas, conectarChat, type MensagemChat } from './chat';
import { comecoDaMensagem } from './conversa';
import { apagarVencidas, chatEstaAberto, guardarPerdidas, salvarMensagemChat } from './historico';
import { IconeAutor } from './IconeAutor';
import { buscarIdentidadeChat } from './identidade';
import './Chat.css';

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

const LIMPEZA_MS = 60 * 60 * 1000;
const DURACAO_AVISO_MS = 6000;

type Props = {
  email: string;
  papel: Papel;
  /** A aba Chat está na tela: abrir o Chat tira o aviso. */
  chatNaTela: boolean;
  onAbrirChat: () => void;
};

// F9.2 — ouvinte global do chat: conectado em qualquer aba, grava cada
// mensagem no Dexie do aparelho. É o que permite
// o histórico sobreviver a recarregamentos e o contador de não lidas
// da F9.3 contar mensagens recebidas com o chat fechado.
// F18.3 — também apaga o que passou dos 2 dias (ao abrir o app, a cada
// mensagem e de hora em hora) e mostra o aviso de mensagem nova.
// F21.2 — a cada conexão, e quando o app volta à tela, busca no servidor o que
// chegou com o app fechado ou sem conexão. Essas entram no contador, sem som.
export function OuvinteChat({ email, papel, chatNaTela, onAbrirChat }: Props) {
  // Um por vez: a mensagem mais nova troca o aviso anterior.
  const [aviso, setAviso] = useState<MensagemChat | null>(null);
  const fecharAviso = useCallback(() => setAviso(null), []);

  useEffect(() => {
    if (chatNaTela) setAviso(null);
  }, [chatNaTela]);

  useEffect(() => {
    void apagarVencidas();
    const relogio = setInterval(() => void apagarVencidas(), LIMPEZA_MS);
    return () => clearInterval(relogio);
  }, []);

  useEffect(() => {
    let ativo = true;
    let conexao: ReturnType<typeof conectarChat> | null = null;

    // Sem saber quem é a pessoa (sem rede), a mensagem conta como de outro.
    const buscarMeus = () =>
      buscarIdentidadeChat(email, papel).then(
        (identidade) => identidade.meus,
        () => null,
      );

    async function recuperar() {
      try {
        const [mensagens, meus] = await Promise.all([buscarMensagensGuardadas(), buscarMeus()]);
        await guardarPerdidas(mensagens, ({ autor }) => meus?.has(autor) ?? false);
      } catch {
        // Sem rede: a próxima conexão, ou a volta à tela, tenta de novo.
      }
    }
    // O celular pode ter parado o app sem derrubar a conexão.
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') void recuperar();
    };
    document.addEventListener('visibilitychange', aoVoltar);

    async function receber(mensagem: MensagemChat) {
      const meus = await buscarMeus();
      const propria = meus?.has(mensagem.autor) ?? false;
      await salvarMensagemChat(mensagem, propria);
      void apagarVencidas();
      if (ativo && !propria && !chatEstaAberto()) {
        tocarAvisoChat();
        setAviso(mensagem);
      }
    }

    void (async () => {
      const { data: sessao } = await supabase.auth.getSession();
      if (sessao.session?.access_token) {
        await supabase.realtime.setAuth(sessao.session.access_token);
      }
      if (!ativo) return;
      // Buscar só depois de conectar: o que chegar no meio-tempo vem pelo canal.
      conexao = conectarChat(
        (mensagem) => void receber(mensagem),
        () => void recuperar(),
      );
    })();
    return () => {
      ativo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
      conexao?.desconectar();
    };
  }, [email, papel]);

  if (!aviso) return null;
  // Fora da tela atual, para nenhuma aba prender ou cobrir o aviso.
  return createPortal(
    <Toast
      key={aviso.id}
      id={aviso.id}
      tipo="info"
      titulo={aviso.nome}
      mensagem={comecoDaMensagem(aviso.texto)}
      duracao={DURACAO_AVISO_MS}
      icone={<IconeAutor autor={aviso.autor} morto={aviso.morto} />}
      className={`aviso-chat${aviso.autor === AUTOR_MESTRE ? ' aviso-chat--mestre' : ''}`}
      onAbrir={onAbrirChat}
      rotuloAbrir="Abrir o chat"
      onFechar={fecharAviso}
    />,
    document.body,
  );
}
