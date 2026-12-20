import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../shared/supabase';
import {
  conectarChat,
  enviarMensagemChat,
  type ConexaoChat,
} from './chat';
import {
  carregarHistoricoChat,
  marcarTudoLido,
  ouvirMensagensChat,
  registrarChatAberto,
  salvarMensagemChat,
  type MensagemChatLocal,
} from './historico';
import {
  alternarPush,
  estadoPush,
  notificarNovaMensagemChat,
  pushDisponivel,
  type EstadoPush,
} from './push';

// F9.1/F9.2 — chat da mesa: mensagens ao vivo para todos os conectados,
// histórico local por aparelho (Dexie) que sobrevive a recarregamentos.
// O envio usa um canal próprio; o recebimento/gravação é do OuvinteChat
// global, que alimenta esta tela via Dexie.

const MAX_MENSAGENS = 200;

export function AbaChat({ email }: { email: string }) {
  const [mensagens, setMensagens] = useState<MensagemChatLocal[]>([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [conectado, setConectado] = useState(false);
  const [notificacao, setNotificacao] = useState<EstadoPush | null>(null);
  const [processandoPush, setProcessandoPush] = useState(false);
  const [erroPush, setErroPush] = useState('');
  const conexao = useRef<ConexaoChat | null>(null);
  const fimRef = useRef<HTMLLIElement>(null);

  // Carrega o histórico local e passa a receber as mensagens novas que o
  // OuvinteChat grava no Dexie.
  useEffect(() => {
    let ativo = true;
    void carregarHistoricoChat().then((historico) => {
      if (ativo) setMensagens(historico.slice(-MAX_MENSAGENS));
    });
    const desregistrar = registrarChatAberto();
    const cancelarOuvinte = ouvirMensagensChat((mensagem) => {
      setMensagens((atuais) => {
        if (atuais.some((m) => m.id === mensagem.id)) return atuais;
        return [...atuais, mensagem].slice(-MAX_MENSAGENS);
      });
    });
    void marcarTudoLido(email);
    return () => {
      ativo = false;
      desregistrar();
      cancelarOuvinte();
    };
  }, [email]);

  // Canal próprio só para envio (o recebimento é do OuvinteChat).
  useEffect(() => {
    let ativo = true;
    let c: ConexaoChat | null = null;
    void (async () => {
      const { data: sessao } = await supabase.auth.getSession();
      if (sessao.session?.access_token) {
        await supabase.realtime.setAuth(sessao.session.access_token);
      }
      if (!ativo) return;
      c = conectarChat(
        () => {},
        () => setConectado(true),
        () => setConectado(false),
      );
      conexao.current = c;
    })();
    return () => {
      ativo = false;
      c?.desconectar();
      conexao.current = null;
    };
  }, []);

  // F9.6 — estado inicial do toggle de notificações push.
  useEffect(() => {
    if (!pushDisponivel()) return;
    let ativo = true;
    void estadoPush().then((estado) => {
      if (ativo) setNotificacao(estado);
    });
    return () => {
      ativo = false;
    };
  }, []);

  const alternarNotificacao = async () => {
    if (notificacao === null || processandoPush) return;
    setProcessandoPush(true);
    setErroPush('');
    try {
      const novo = await alternarPush(email, notificacao !== 'ativo');
      setNotificacao(novo);
    } catch (e) {
      setErroPush(
        e instanceof Error ? e.message : 'Não foi possível alterar as notificações.',
      );
    } finally {
      setProcessandoPush(false);
    }
  };

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: 'end' });
  }, [mensagens]);

  const enviar = async () => {
    const conteudo = texto.trim();
    if (!conteudo) return;
    setErro('');
    try {
      // Mostra a própria mensagem na hora. Se o eco do Realtime chegar depois,
      // a lista deduplica pelo id, então não aparece duplicada.
      const enviada = await enviarMensagemChat(email, conteudo);
      setTexto('');
      await salvarMensagemChat(enviada, email);
      void notificarNovaMensagemChat();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível enviar a mensagem.');
    }
  };

  return (
    <section className="aba-chat">
      <h2>Chat da mesa</h2>
      <p className="texto-suave">
        Mensagens ao vivo para todos na campanha. O histórico fica só
        neste aparelho — nada é gravado no servidor.
      </p>
      {!conectado && <p role="status" className="texto-suave">Chat desconectado. Tentando reconectar...</p>}
      {erro && <p role="alert">{erro}</p>}
      <ul className="chat-mensagens" aria-live="polite">
        {mensagens.length === 0 && (
          <li className="texto-suave">Nenhuma mensagem ainda.</li>
        )}
        {mensagens.map((mensagem) => (
          <li
            key={mensagem.id}
            className={
              mensagem.de === email ? 'chat-msg chat-msg--propria' : 'chat-msg'
            }
          >
            <span className="chat-msg__de">{mensagem.de}</span>
            <span className="chat-msg__texto">{mensagem.texto}</span>
            <span className="chat-msg__hora">
              {new Date(mensagem.em).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </li>
        ))}
        {/* Âncora de rolagem: um <li> vazio, para a lista só ter itens (axe "list"). */}
        <li ref={fimRef} className="chat-mensagens__fim" aria-hidden="true" />
      </ul>
      <form
        className="chat-form"
        onSubmit={(evento) => {
          evento.preventDefault();
          void enviar();
        }}
      >
        <input
          type="text"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          placeholder={
            conectado ? 'Escreva uma mensagem para a mesa' : 'Conectando...'
          }
          aria-label="Mensagem do chat"
          maxLength={500}
          disabled={!conectado}
        />
        <button
          type="submit"
          className="botao--primario"
          disabled={!conectado || !texto.trim()}
        >
          Enviar
        </button>
      </form>
      {pushDisponivel() && (
        <div className="chat-push">
          <label>
            <input
              type="checkbox"
              checked={notificacao === 'ativo'}
              disabled={processandoPush || notificacao === 'sem_permissao'}
              onChange={() => void alternarNotificacao()}
            />{' '}
            Receber notificações neste aparelho
          </label>
          {notificacao === 'sem_permissao' && (
            <p className="texto-suave">
              Notificações bloqueadas pelo navegador — libere nas
              configurações do site para receber avisos com o app fechado.
            </p>
          )}
          {erroPush && <p role="alert">{erroPush}</p>}
        </div>
      )}
    </section>
  );
}
