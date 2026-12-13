import { useEffect, useState, type FormEvent } from 'react';
import { cadastrarJogador } from './usuariosAutorizados';
import { ImagemSelecionadaPreview, type ImagemSelecionada } from '../imagens/SeletorImagens';
import { buscarEspacoUsadoStorage, formatarEspacoUsado, LIMITE_STORAGE_BYTES } from '../../shared/espacoStorage';
import { buscarPendenciasAbertas, rotuloPendencia, type PendenciaMestre } from '../fichas/pendencias';

type VisaoProps = {
  email: string;
  cadastrando: boolean;
  erro: string | null;
  sucesso: string | null;
  onEmailChange: (email: string) => void;
  onCadastrar: (evento: FormEvent<HTMLFormElement>) => void;
  onSair: () => void;
  onAbrirImagens: () => void;
  imagemSelecionada: ImagemSelecionada | null;
  espacoUsado: number | null;
  pendencias: PendenciaMestre[];
};

function VisaoCadastroJogadores({
  email,
  cadastrando,
  erro,
  sucesso,
  onEmailChange,
  onCadastrar,
  onSair,
  onAbrirImagens,
  imagemSelecionada,
  espacoUsado,
  pendencias,
}: VisaoProps) {
  return (
    <main className="app-shell">
      <header className="app-header app-header--acoes">
        <div>
          <h1>Campanha RPG</h1>
          <h2>Cadastrar jogador</h2>
        </div>
        <button type="button" onClick={onAbrirImagens}>Biblioteca de imagens</button>
      </header>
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
              value={email}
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
      <button className="botao--secundario" type="button" onClick={onSair}>Sair</button>
    </main>
  );
}

export function TelaCadastroJogadores({
  onSair,
  onAbrirImagens,
  imagemSelecionada,
}: {
  onSair: () => void;
  onAbrirImagens: () => void;
  imagemSelecionada: ImagemSelecionada | null;
}) {
  const [email, setEmail] = useState('');
  const [cadastrando, setCadastrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [espacoUsado, setEspacoUsado] = useState<number | null>(null);
  const [pendencias, setPendencias] = useState<PendenciaMestre[]>([]);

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
      const emailCadastrado = await cadastrarJogador(email);
      setEmail('');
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
      cadastrando={cadastrando}
      erro={erro}
      sucesso={sucesso}
      onEmailChange={setEmail}
      onCadastrar={handleCadastrar}
      onSair={onSair}
      onAbrirImagens={onAbrirImagens}
      imagemSelecionada={imagemSelecionada}
      espacoUsado={espacoUsado}
      pendencias={pendencias}
    />
  );
}
