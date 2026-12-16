import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../shared/supabase';
import {
  conectarChat,
  type ConexaoChat,
  type MensagemChat,
} from './chat';

// F9.1 — chat da mesa: mensagens ao vivo para todos os conectados,
// sem histórico no servidor (o Dexie local entra na F9.2).

const MAX_MENSAGENS = 200;

export function AbaChat({ email }: { email: string }) {
  const [mensagens, setMensagens] = useState<MensagemChat[]>([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [conectado, setConectado] = useState(false);
  const conexao = useRef<ConexaoChat | null>(null);
  const fimRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ativo = true;
    let c: ConexaoChat | null = null;
    void (async () => {
      // Canais privados precisam do token do usuário no Realtime (mesmo
      // ajuste dos avisos da F5.3).
      const { data: sessao } = await supabase.auth.getSession();
      if (sessao.session?.access_token) {
        await supabase.realtime.setAuth(sessao.session.access_token);
      }
      if (!ativo) return;
      c = conectarChat(
        (mensagem) => {
          setMensagens((atuais) => [...atuais, mensagem].slice(-MAX_MENSAGENS));
        },
        () => setConectado(true),
      );
      conexao.current = c;
    })();
    return () => {
      ativo = false;
      c?.desconectar();
      conexao.current = null;
    };
  }, []);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: 'end' });
  }, [mensagens]);

  const enviar = async () => {
    const conteudo = texto.trim();
    if (!conteudo || !conexao.current) return;
    setTexto('');
    try {
      await conexao.current.enviar(email, conteudo);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível enviar a mensagem.');
    }
  };

  return (
    <section className="aba-chat">
      <h2>Chat da mesa</h2>
      <p className="texto-suave">
        Mensagens ao vivo para todos na campanha. Nada fica gravado no
        servidor — o histórico é só deste aparelho.
      </p>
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
        <div ref={fimRef} />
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
    </section>
  );
}
