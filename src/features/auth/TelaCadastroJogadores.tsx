import { useState, type FormEvent } from 'react';
import { cadastrarJogador } from './usuariosAutorizados';
import { ImagemSelecionadaPreview, type ImagemSelecionada } from '../imagens/SeletorImagens';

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
    />
  );
}
