import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { IconePixel } from '../../ui/IconePixel';
import type { Papel } from '../auth/papel';
import { SeloMorto } from '../fichas/SeloMorto';
import { AUTOR_MESTRE, conectarChat, enviarMensagemChat, type ConexaoChat } from './chat';
import { horaDaMensagem, montarConversa } from './conversa';
import {
  carregarHistoricoChat,
  marcarTudoLido,
  ouvirHistoricoChat,
  registrarChatAberto,
  salvarMensagemChat,
  type MensagemChatLocal,
} from './historico';
import { IconeAutor } from './IconeAutor';
import { buscarIdentidadeChat, type IdentidadeChat } from './identidade';
import {
  alternarPush,
  estadoPush,
  notificarNovaMensagemChat,
  pushDisponivel,
  type EstadoPush,
} from './push';
import './Chat.css';

// F9.1/F9.2 — chat da mesa: mensagens ao vivo para todos os conectados,
// histórico local por aparelho (Dexie) que sobrevive a recarregamentos.
// O envio usa um canal próprio; o recebimento/gravação é do OuvinteChat
// global, que alimenta esta tela via Dexie.

const SEM_AUTORES: ReadonlySet<string> = new Set();

export function AbaChat({ email, papel }: { email: string; papel: Papel }) {
  const [mensagens, setMensagens] = useState<MensagemChatLocal[] | null>(null);
  const [identidade, setIdentidade] = useState<IdentidadeChat | null>(null);
  const [falhaIdentidade, setFalhaIdentidade] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [conectado, setConectado] = useState(false);
  const [notificacao, setNotificacao] = useState<EstadoPush | null>(null);
  const [processandoPush, setProcessandoPush] = useState(false);
  const [erroPush, setErroPush] = useState('');
  const listaRef = useRef<HTMLUListElement>(null);

  // Quem fala neste aparelho: o personagem do jogador, ou o Mestre.
  useEffect(() => {
    let ativo = true;
    setFalhaIdentidade(false);
    buscarIdentidadeChat(email, papel, true)
      .then((nova) => {
        if (ativo) setIdentidade(nova);
      })
      .catch(() => {
        if (ativo) setFalhaIdentidade(true);
      });
    return () => {
      ativo = false;
    };
  }, [email, papel, tentativa]);

  // Lê o histórico local e relê quando o OuvinteChat grava ou apaga mensagens.
  useEffect(() => {
    let ativo = true;
    const ler = () => {
      void carregarHistoricoChat().then((historico) => {
        if (ativo) setMensagens(historico);
      });
    };
    ler();
    const fecharChat = registrarChatAberto();
    const cancelarOuvinte = ouvirHistoricoChat(ler);
    void marcarTudoLido();
    return () => {
      ativo = false;
      fecharChat();
      cancelarOuvinte();
    };
  }, []);

  // Canal próprio só para envio (o recebimento é do OuvinteChat).
  useEffect(() => {
    let ativo = true;
    let conexao: ConexaoChat | null = null;
    void (async () => {
      const { data: sessao } = await supabase.auth.getSession();
      if (sessao.session?.access_token) {
        await supabase.realtime.setAuth(sessao.session.access_token);
      }
      if (!ativo) return;
      conexao = conectarChat(
        () => {},
        () => setConectado(true),
        () => setConectado(false),
      );
    })();
    return () => {
      ativo = false;
      conexao?.desconectar();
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

  const meus = identidade?.meus ?? SEM_AUTORES;
  const conversa = useMemo(() => montarConversa(mensagens ?? [], meus), [mensagens, meus]);

  // Vai para o fim quando chega mensagem, e não quando as vencidas saem.
  const ultima = mensagens?.[mensagens.length - 1]?.id;
  useEffect(() => {
    const lista = listaRef.current;
    if (lista) lista.scrollTop = lista.scrollHeight;
  }, [ultima, identidade]);

  const eu = identidade?.eu ?? null;
  const podeEscrever = conectado && eu !== null;

  const enviar = async () => {
    const conteudo = texto.trim();
    if (!conteudo || !eu) return;
    setErro('');
    try {
      // Mostra a própria mensagem na hora. O eco do Realtime tem o mesmo id,
      // então não aparece duplicada.
      const enviada = await enviarMensagemChat(eu, conteudo);
      setTexto('');
      await salvarMensagemChat(enviada, true);
      void notificarNovaMensagemChat();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível enviar a mensagem.');
    }
  };

  return (
    <section className="aba-chat">
      <h2 className="aba-chat__titulo">
        <IconePixel nome="estrela-polar" tamanho={32} />
        Chat da mesa
      </h2>
      <p className="aba-chat__frase">
        Mensagens ao vivo para todos na campanha. O histórico fica só neste aparelho e some depois
        de 2 dias.
      </p>
      <div className="aba-chat__moldura moldura-joias">
        {!conectado && (
          <p role="status" className="aba-chat__estado">Chat desconectado. Tentando reconectar...</p>
        )}
        <ul
          ref={listaRef}
          className="chat-mensagens"
          aria-label="Mensagens"
          aria-live="polite"
          tabIndex={0}
        >
          {mensagens?.length === 0 && (
            <li className="chat-mensagens__vazio">Nenhuma mensagem nos últimos 2 dias.</li>
          )}
          {conversa.map((item) => {
            if (item.tipo === 'dia') {
              return (
                <li key={item.chave} className="chat-dia">
                  <span>{item.rotulo}</span>
                </li>
              );
            }
            const { mensagem, propria, segue } = item;
            const comNome = !propria && !segue;
            const classes = [
              'chat-msg',
              propria ? 'chat-msg--propria' : 'chat-msg--outro',
              mensagem.autor === AUTOR_MESTRE ? 'chat-msg--mestre' : '',
              segue ? 'chat-msg--segue' : '',
            ];
            return (
              <li key={item.chave} className={classes.filter(Boolean).join(' ')}>
                {comNome && <IconeAutor autor={mensagem.autor} morto={mensagem.morto} />}
                <div className="chat-msg__corpo">
                  {comNome && (
                    <p className="chat-msg__de">
                      <span className="chat-msg__nome">{mensagem.nome}</span>
                      {mensagem.morto && <SeloMorto />}
                    </p>
                  )}
                  <div className="chat-msg__balao">
                    {/* Quem não vê a tela ouve de quem é, mesmo sem o nome escrito. */}
                    {!comNome && (
                      <span className="visually-hidden">{propria ? 'Você' : mensagem.nome}: </span>
                    )}
                    <p className="chat-msg__texto">{mensagem.texto}</p>
                    <time className="chat-msg__hora" dateTime={mensagem.em}>
                      {horaDaMensagem(mensagem.em)}
                    </time>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {erro && <p role="alert" className="aba-chat__erro">{erro}</p>}
        {falhaIdentidade && !identidade && (
          <p role="alert" className="aba-chat__erro">
            Não foi possível carregar o seu personagem.{' '}
            <button type="button" onClick={() => setTentativa((valor) => valor + 1)}>
              Tentar de novo
            </button>
          </p>
        )}
        {identidade && !eu ? (
          <p className="aba-chat__sem-personagem">
            Crie seu personagem na aba Ficha para escrever no chat.
          </p>
        ) : (
          <form
            className="chat-form"
            autoComplete="off"
            onSubmit={(evento) => {
              evento.preventDefault();
              void enviar();
            }}
          >
            <input
              type="text"
              value={texto}
              onChange={(evento) => setTexto(evento.target.value)}
              placeholder={podeEscrever ? 'Escreva para a mesa' : 'Conectando...'}
              aria-label="Mensagem do chat"
              maxLength={500}
              disabled={!podeEscrever}
            />
            <button
              type="submit"
              className="botao--primario"
              disabled={!podeEscrever || !texto.trim()}
            >
              Enviar
            </button>
          </form>
        )}
      </div>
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
