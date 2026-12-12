import { useState, type FormEvent } from 'react';
import { cadastrarJogador } from './usuariosAutorizados';

type VisaoProps = {
  email: string;
  cadastrando: boolean;
  erro: string | null;
  sucesso: string | null;
  onEmailChange: (email: string) => void;
  onCadastrar: (evento: FormEvent<HTMLFormElement>) => void;
  onSair: () => void;
};

function VisaoCadastroJogadores({
  email,
  cadastrando,
  erro,
  sucesso,
  onEmailChange,
  onCadastrar,
  onSair,
}: VisaoProps) {
  return (
    <main style={{ padding: '16px', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Campanha RPG</h1>
      <h2>Cadastrar jogador</h2>
      <p>Informe o e-mail usado na conta Google. O papel será Jogador.</p>
      <form onSubmit={onCadastrar}>
        <label htmlFor="email-jogador">E-mail do jogador</label>
        <input
          id="email-jogador"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(evento) => onEmailChange(evento.target.value)}
        />
        <button type="submit" disabled={cadastrando}>
          {cadastrando ? 'Cadastrando...' : 'Cadastrar jogador'}
        </button>
        {erro && <p role="alert">{erro}</p>}
        {sucesso && <p role="status">{sucesso}</p>}
      </form>
      <button type="button" onClick={onSair}>Sair</button>
    </main>
  );
}

export function TelaCadastroJogadores({ onSair }: { onSair: () => void }) {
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
    />
  );
}
