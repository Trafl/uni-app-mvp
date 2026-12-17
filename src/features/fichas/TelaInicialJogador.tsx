import { useEffect, useState, type FormEvent } from 'react';
import { buscarPcAtivo, criarPc, type PcAtivo } from './pcAtivo';
import { FichaCompleta } from './FichaCompleta';
import { AbaPersonagensJogador } from './AbaPersonagensJogador';
import { AbaSistema } from '../sistema/AbaSistema';
import { AbaChat } from '../chat/AbaChat';
import { OuvinteChat } from '../chat/OuvinteChat';
import { useNaoLidasChat } from '../chat/useNaoLidasChat';
import { AvisosJogador } from './AvisosJogador';
import { ImagemSelecionadaPreview, type ImagemSelecionada } from '../imagens/SeletorImagens';
import type { Papel } from '../auth/papel';
import { BotaoAjudaAba } from '../ajuda/BotaoAjuda';
import type { ChaveGuiaAba } from '../ajuda/guias';

const GUIA_POR_ABA: Record<string, ChaveGuiaAba> = {
  ficha: 'ficha-jogador',
  npcs: 'npcs-jogador',
  sistema: 'sistema-jogador',
  chat: 'chat-jogador',
};

type EstadoTela =
  | { status: 'carregando' }
  | { status: 'sem_pc' }
  | { status: 'pc_ativo'; personagem: PcAtivo }
  | { status: 'erro'; mensagem: string };

type VisaoProps = {
  estado: EstadoTela;
  papel: Papel;
  email: string;
  nome: string;
  criando: boolean;
  erroCriacao: string | null;
  onNomeChange: (nome: string) => void;
  onCriar: (evento: FormEvent<HTMLFormElement>) => void;
  onTentarNovamente: () => void;
  onSair: () => void;
  onAbrirImagens: () => void;
  imagemSelecionada: ImagemSelecionada | null;
};

function VisaoInicioJogador({
  estado,
  papel,
  email,
  nome,
  criando,
  erroCriacao,
  onNomeChange,
  onCriar,
  onTentarNovamente,
  onSair,
  onAbrirImagens,
  imagemSelecionada,
}: VisaoProps) {
  const [aba, setAba] = useState<'ficha' | 'npcs' | 'sistema' | 'chat'>('ficha');
  const naoLidasChat = useNaoLidasChat(email);
  return (
    <main className="app-shell">
      <header className="app-header app-header--acoes">
        <h1>Campanha RPG</h1>
        <button type="button" onClick={onAbrirImagens}>Biblioteca de imagens</button>
      </header>
      <OuvinteChat email={email} />
      <nav className="abas-mestre" aria-label="Seções do jogador">
        <button
          type="button"
          className={aba === 'ficha' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => setAba('ficha')}
        >
          Minha ficha
        </button>
        <button
          type="button"
          className={aba === 'npcs' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => setAba('npcs')}
        >
          Personagens
        </button>
        <button
          type="button"
          className={aba === 'sistema' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => setAba('sistema')}
        >
          Sistema
        </button>
        <button
          type="button"
          className={aba === 'chat' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => setAba('chat')}
          aria-label="Chat"
        >
          Chat
          {naoLidasChat > 0 && (
            <span className="chat-nao-lidas" aria-hidden="true">
              {naoLidasChat}
            </span>
          )}
        </button>
      </nav>
      <div className="ajuda-aba__topo">
        <BotaoAjudaAba guia={GUIA_POR_ABA[aba] ?? 'ficha-jogador'} />
      </div>
      {aba === 'chat' ? (
        <AbaChat email={email} />
      ) : aba === 'sistema' ? (
        <AbaSistema papel={papel} />
      ) : aba === 'npcs' ? (
        <AbaPersonagensJogador email={email} />
      ) : (
      <>
      {imagemSelecionada && (
        <section className="seletor-imagens__resultado">
          <h2>Prévia temporária</h2>
          <p>Esta imagem ainda não está vinculada a uma ficha.</p>
          <ImagemSelecionadaPreview imagem={imagemSelecionada} />
          <button type="button" onClick={onAbrirImagens}>Escolher outra imagem</button>
        </section>
      )}
      {estado.status === 'carregando' && <p>Carregando sua ficha...</p>}
      {estado.status === 'erro' && (
        <>
          <p role="alert">Não foi possível carregar sua ficha: {estado.mensagem}</p>
          <button type="button" onClick={onTentarNovamente}>Tentar novamente</button>
        </>
      )}
      {estado.status === 'sem_pc' && (
        <>
          <section className="ficha-resumo">
            <h2>Início</h2>
            <h3>Crie seu personagem</h3>
          </section>
          <form onSubmit={onCriar}>
            <label htmlFor="nome-personagem">Nome do personagem</label>
            <input
              id="nome-personagem"
              type="text"
              required
              value={nome}
              onChange={(evento) => onNomeChange(evento.target.value)}
            />
            <button type="submit" disabled={criando}>
              {criando ? 'Criando ficha...' : 'Criar ficha'}
            </button>
            {erroCriacao && <p role="alert">{erroCriacao}</p>}
          </form>
        </>
      )}
      {estado.status === 'pc_ativo' && (
        <>
          <AvisosJogador pcId={estado.personagem.id} />
          <FichaCompleta
            personagem={estado.personagem}
            tipoPersonagem="PC"
            papel={papel}
            email={email}
          />
        </>
      )}
      </>
      )}
      <button className="botao--secundario" type="button" onClick={onSair}>Sair</button>
    </main>
  );
}

export function TelaInicialJogador({
  email,
  papel,
  onSair,
  onAbrirImagens,
  imagemSelecionada,
}: {
  email: string;
  papel: Papel;
  onSair: () => void;
  onAbrirImagens: () => void;
  imagemSelecionada: ImagemSelecionada | null;
}) {
  const [estado, setEstado] = useState<EstadoTela>({ status: 'carregando' });
  const [nome, setNome] = useState('');
  const [criando, setCriando] = useState(false);
  const [erroCriacao, setErroCriacao] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setEstado({ status: 'carregando' });
    buscarPcAtivo(email)
      .then((personagem) => {
        if (!ativo) return;
        setEstado(personagem ? { status: 'pc_ativo', personagem } : { status: 'sem_pc' });
      })
      .catch((erro: unknown) => {
        if (ativo) {
          setEstado({
            status: 'erro',
            mensagem: erro instanceof Error ? erro.message : String(erro),
          });
        }
      });

    return () => {
      ativo = false;
    };
  }, [email, tentativa]);

  async function handleCriar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErroCriacao(null);
    setCriando(true);
    try {
      const personagem = await criarPc(email, nome);
      setEstado({ status: 'pc_ativo', personagem });
    } catch (erro: unknown) {
      setErroCriacao(erro instanceof Error ? erro.message : String(erro));
    } finally {
      setCriando(false);
    }
  }

  return (
    <VisaoInicioJogador
      estado={estado}
      papel={papel}
      email={email}
      nome={nome}
      criando={criando}
      erroCriacao={erroCriacao}
      onNomeChange={setNome}
      onCriar={handleCriar}
      onTentarNovamente={() => setTentativa((valor) => valor + 1)}
      onSair={onSair}
      onAbrirImagens={onAbrirImagens}
      imagemSelecionada={imagemSelecionada}
    />
  );
}

export { VisaoInicioJogador };
