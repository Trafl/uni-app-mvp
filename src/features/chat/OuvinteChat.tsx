import { useEffect } from 'react';
import { supabase } from '../../shared/supabase';
import { conectarChat } from './chat';
import { salvarMensagemChat } from './historico';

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
      });
    })();
    return () => {
      ativo = false;
      conexao?.desconectar();
    };
  }, [email]);

  return null;
}
