import { useEffect, useState, type FormEvent } from 'react';
import { buscarPcAtivo, criarPc, type PcAtivo } from './pcAtivo';
import { EditorSecoes } from './EditorSecoes';
import { EditorTextos } from './EditorTextos';

type EstadoTela =
  | { status: 'carregando' }
  | { status: 'sem_pc' }
  | { status: 'pc_ativo'; personagem: PcAtivo }
  | { status: 'erro'; mensagem: string };

type VisaoProps = {
  estado: EstadoTela;
  nome: string;
  criando: boolean;
  erroCriacao: string | null;
  onNomeChange: (nome: string) => void;
  onCriar: (evento: FormEvent<HTMLFormElement>) => void;
  onTentarNovamente: () => void;
  onSair: () => void;
};

function VisaoInicioJogador({
  estado,
  nome,
  criando,
  erroCriacao,
  onNomeChange,
  onCriar,
  onTentarNovamente,
  onSair,
}: VisaoProps) {
  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Campanha RPG</h1>
      </header>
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
          <section className="ficha-resumo">
            <h2>Ficha</h2>
            <h3>{estado.personagem.nome}</h3>
          </section>
          <EditorSecoes personagemId={estado.personagem.id} />
          <EditorTextos personagemId={estado.personagem.id} />
        </>
      )}
      <button className="botao--secundario" type="button" onClick={onSair}>Sair</button>
    </main>
  );
}

export function TelaInicialJogador({ email, onSair }: { email: string; onSair: () => void }) {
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
      nome={nome}
      criando={criando}
      erroCriacao={erroCriacao}
      onNomeChange={setNome}
      onCriar={handleCriar}
      onTentarNovamente={() => setTentativa((valor) => valor + 1)}
      onSair={onSair}
    />
  );
}

export { VisaoInicioJogador };
