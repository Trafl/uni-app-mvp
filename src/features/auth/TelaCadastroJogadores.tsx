import { useEffect, useState, type FormEvent } from 'react';
import { cadastrarJogador } from './usuariosAutorizados';
import { ImagemSelecionadaPreview, type ImagemSelecionada } from '../imagens/SeletorImagens';
import { buscarEspacoUsadoStorage, formatarEspacoUsado, LIMITE_STORAGE_BYTES } from '../../shared/espacoStorage';
import { buscarPendenciasAbertas, decidirPendenciaItens, rotuloPendencia, type PendenciaMestre } from '../fichas/pendencias';
import { AbaFichasMestre } from '../fichas/AbaFichasMestre';
import { AbaNpcsMestre } from '../fichas/AbaNpcsMestre';
import { AbaArmazemMestre } from '../itens/AbaArmazemMestre';
import { AbaLoreMestre } from '../lore/AbaLoreMestre';
import { AbaGuiaMestre } from '../guia/AbaGuiaMestre';
import { AbaSistema } from '../sistema/AbaSistema';
import { AbaChat } from '../chat/AbaChat';
import { OuvinteChat } from '../chat/OuvinteChat';
import { useNaoLidasChat } from '../chat/useNaoLidasChat';
import { AvisosMestre } from '../fichas/AvisosMestre';
import { BotaoAjudaAba } from '../ajuda/BotaoAjuda';

type AbaMestre = 'jogadores' | 'fichas' | 'npcs' | 'armazem' | 'lore' | 'guia' | 'sistema' | 'chat';

type VisaoProps = {
  email: string;
  aba: AbaMestre;
  onSelecionarAba: (aba: AbaMestre) => void;
  onFichasAlteradas: () => void;
  cadastrando: boolean;
  erro: string | null;
  sucesso: string | null;
  emailJogador: string;
  onEmailChange: (email: string) => void;
  onCadastrar: (evento: FormEvent<HTMLFormElement>) => void;
  onSair: () => void;
  onAbrirImagens: () => void;
  imagemSelecionada: ImagemSelecionada | null;
  espacoUsado: number | null;
  pendencias: PendenciaMestre[];
  onDecidirPendencia: (pendencia: PendenciaMestre, decisao: 'retirar' | 'deixar') => void;
};

function VisaoCadastroJogadores({
  email,
  aba,
  onSelecionarAba,
  onFichasAlteradas,
  cadastrando,
  erro,
  sucesso,
  emailJogador,
  onEmailChange,
  onCadastrar,
  onSair,
  onAbrirImagens,
  imagemSelecionada,
  espacoUsado,
  pendencias,
  onDecidirPendencia,
}: VisaoProps) {
  const naoLidasChat = useNaoLidasChat(email);
  return (
    <main className="app-shell">
      <header className="app-header app-header--acoes">
        <div>
          <h1>Campanha RPG</h1>
          <h2>Cadastrar jogador</h2>
        </div>
        <button type="button" onClick={onAbrirImagens}>Biblioteca de imagens</button>
      </header>
      <AvisosMestre />
      <OuvinteChat email={email} />
      {espacoUsado !== null && (
        <section className="espaco-storage" aria-label="Espaço usado do armazenamento">
          <p className="espaco-storage__rotulo">{formatarEspacoUsado(espacoUsado)}</p>
          <div
            className="espaco-storage__barra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={LIMITE_STORAGE_BYTES}
            aria-valuenow={espacoUsado}
            aria-label="Espaço usado do armazenamento"
          >
            <div
              className="espaco-storage__preenchimento"
              style={{ width: `${Math.min(100, (espacoUsado / LIMITE_STORAGE_BYTES) * 100)}%` }}
            />
          </div>
        </section>
      )}
      {pendencias.length > 0 && (
        <section className="pendencias-mestre" aria-label="Pendências do mestre">
          <h2>Pendências</h2>
          <ul>
            {pendencias.map((pendencia) => (
              <li key={pendencia.id}>
                {rotuloPendencia(pendencia.tipo)}: {pendencia.personagemNome}
                {pendencia.tipo === 'itens_pc_arquivado' && (
                  <>
                    {' — '}
                    {pendencia.quantidadeItens === 1
                      ? '1 item'
                      : `${pendencia.quantidadeItens} itens`}
                    {' na ficha arquivada. '}
                    <button
                      type="button"
                      className="botao--secundario botao--pequeno"
                      onClick={() => onDecidirPendencia(pendencia, 'retirar')}
                    >
                      Retirar para o armazém
                    </button>{' '}
                    <button
                      type="button"
                      className="botao--secundario botao--pequeno"
                      onClick={() => onDecidirPendencia(pendencia, 'deixar')}
                    >
                      Deixar com o personagem
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {imagemSelecionada && (
        <section className="seletor-imagens__resultado">
          <h2>Prévia temporária</h2>
          <p>Esta imagem ainda não está vinculada a um conteúdo.</p>
          <ImagemSelecionadaPreview imagem={imagemSelecionada} />
          <button type="button" onClick={onAbrirImagens}>Escolher outra imagem</button>
        </section>
      )}
      <nav className="abas-mestre" aria-label="Seções do mestre">
        <button
          type="button"
          className={aba === 'jogadores' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => onSelecionarAba('jogadores')}
        >
          Jogadores
        </button>
        <button
          type="button"
          className={aba === 'fichas' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => onSelecionarAba('fichas')}
        >
          Fichas
        </button>
        <button
          type="button"
          className={aba === 'npcs' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => onSelecionarAba('npcs')}
        >
          NPCs
        </button>
        <button
          type="button"
          className={aba === 'armazem' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => onSelecionarAba('armazem')}
        >
          Armazém
        </button>
        <button
          type="button"
          className={aba === 'lore' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => onSelecionarAba('lore')}
        >
          Lore
        </button>
        <button
          type="button"
          className={aba === 'guia' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => onSelecionarAba('guia')}
        >
          Guia
        </button>
        <button
          type="button"
          className={aba === 'sistema' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => onSelecionarAba('sistema')}
        >
          Sistema
        </button>
        <button
          type="button"
          className={aba === 'chat' ? 'aba-mestre__botao aba-mestre__botao--ativa' : 'aba-mestre__botao'}
          onClick={() => onSelecionarAba('chat')}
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
        <BotaoAjudaAba guia={aba} />
      </div>
      {aba === 'armazem' ? (
        <AbaArmazemMestre email={email} />
      ) : aba === 'lore' ? (
        <AbaLoreMestre email={email} />
      ) : aba === 'guia' ? (
        <AbaGuiaMestre email={email} />
      ) : aba === 'sistema' ? (
        <AbaSistema papel="mestre" />
      ) : aba === 'chat' ? (
        <AbaChat email={email} />
      ) : aba === 'npcs' ? (
        <AbaNpcsMestre email={email} />
      ) : aba === 'fichas' ? (
        <AbaFichasMestre email={email} onAlteracao={onFichasAlteradas} />
      ) : (
      <section className="cadastro-jogadores">
        <p>Informe o e-mail usado na conta Google. O papel será Jogador.</p>
        <form onSubmit={onCadastrar}>
          <label className="campo" htmlFor="email-jogador">
            <span>E-mail do jogador</span>
            <input
              id="email-jogador"
              type="email"
              autoComplete="email"
              required
              value={emailJogador}
              onChange={(evento) => onEmailChange(evento.target.value)}
            />
          </label>
          <button className="botao--primario" type="submit" disabled={cadastrando}>
            {cadastrando ? 'Cadastrando...' : 'Cadastrar jogador'}
          </button>
          {erro && <p role="alert">{erro}</p>}
          {sucesso && <p role="status">{sucesso}</p>}
        </form>
      </section>
      )}
      <button className="botao--secundario" type="button" onClick={onSair}>Sair</button>
    </main>
  );
}

export function TelaCadastroJogadores({
  email,
  onSair,
  onAbrirImagens,
  imagemSelecionada,
}: {
  email: string;
  onSair: () => void;
  onAbrirImagens: () => void;
  imagemSelecionada: ImagemSelecionada | null;
}) {
  const [aba, setAba] = useState<AbaMestre>('jogadores');
  const [emailCampo, setEmailCampo] = useState('');
  const [cadastrando, setCadastrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [espacoUsado, setEspacoUsado] = useState<number | null>(null);
  const [pendencias, setPendencias] = useState<PendenciaMestre[]>([]);

  function recarregarPendencias() {
    buscarPendenciasAbertas()
      .then(setPendencias)
      .catch(() => setPendencias([]));
  }

  async function handleDecidirPendencia(
    pendencia: PendenciaMestre,
    decisao: 'retirar' | 'deixar',
  ) {
    try {
      await decidirPendenciaItens(pendencia.id, decisao);
    } catch {
      // A pendência pode ter sido decidida em outra aba; a lista recarrega.
    } finally {
      recarregarPendencias();
    }
  }

  useEffect(() => {
    let ativo = true;
    buscarEspacoUsadoStorage()
      .then((bytes) => {
        if (ativo) setEspacoUsado(bytes);
      })
      .catch(() => {
        if (ativo) setEspacoUsado(null);
      });
    buscarPendenciasAbertas()
      .then((lista) => {
        if (ativo) setPendencias(lista);
      })
      .catch(() => {
        if (ativo) setPendencias([]);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function handleCadastrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setSucesso(null);
    setCadastrando(true);
    try {
      const emailCadastrado = await cadastrarJogador(emailCampo);
      setEmailCampo('');
      setSucesso(`${emailCadastrado} cadastrado como jogador. A pessoa já pode entrar com essa conta Google.`);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setCadastrando(false);
    }
  }

  return (
    <VisaoCadastroJogadores
      email={email}
      aba={aba}
      onSelecionarAba={setAba}
      onFichasAlteradas={recarregarPendencias}
      cadastrando={cadastrando}
      erro={erro}
      sucesso={sucesso}
      emailJogador={emailCampo}
      onEmailChange={setEmailCampo}
      onCadastrar={handleCadastrar}
      onSair={onSair}
      onAbrirImagens={onAbrirImagens}
      imagemSelecionada={imagemSelecionada}
      espacoUsado={espacoUsado}
      pendencias={pendencias}
      onDecidirPendencia={(pendencia, decisao) => void handleDecidirPendencia(pendencia, decisao)}
    />
  );
}
