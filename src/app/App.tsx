import { useEffect, useState } from 'react';
import { configuracaoSupabaseOk, supabase } from '../shared/supabase';
import { useSessao } from '../features/auth/useSessao';
import { buscarPapel, type Papel } from '../features/auth/papel';
import { aplicarAparencia, buscarAparencia } from '../features/aparencia/aparencia';
import { TelaLogin } from '../features/auth/TelaLogin';
import { TelaCadastroJogadores } from '../features/auth/TelaCadastroJogadores';
import { TelaInicialJogador } from '../features/fichas/TelaInicialJogador';
import { SeletorImagens, type ImagemSelecionada } from '../features/imagens/SeletorImagens';
import {
  Shell,
  TODOS_DESTINOS_JOGADOR,
  TODOS_DESTINOS_MESTRE,
  type DestinoJogador,
  type DestinoMestre,
} from '../ui/Shell';

type EstadoPapel =
  | { status: 'carregando' }
  | { status: 'ok'; papel: Papel }
  | { status: 'nao_autorizado' }
  | { status: 'erro'; mensagem: string };

const estilo = { padding: '16px', fontFamily: 'system-ui, sans-serif' };

type Destino = DestinoJogador | DestinoMestre;

function isDestinoJogador(destino: Destino): destino is DestinoJogador {
  return (TODOS_DESTINOS_JOGADOR as readonly Destino[]).includes(destino);
}

function isDestinoMestre(destino: Destino): destino is DestinoMestre {
  return (TODOS_DESTINOS_MESTRE as readonly Destino[]).includes(destino);
}

function destinoPadrao(papel: Papel): Destino {
  return papel === 'jogador' ? 'ficha' : 'fichas';
}

export function App() {
  const { sessao, carregando } = useSessao();
  const [estado, setEstado] = useState<EstadoPapel>({ status: 'carregando' });
  const [mostrarSeletorImagens, setMostrarSeletorImagens] = useState(false);
  const [imagemSelecionada, setImagemSelecionada] = useState<{
    email: string;
    imagem: ImagemSelecionada;
  } | null>(null);
  const [destinoAtual, setDestinoAtual] = useState<Destino>('ficha');
  const email = sessao?.user.email?.toLowerCase() ?? null;

  useEffect(() => {
    setImagemSelecionada(null);
    setMostrarSeletorImagens(false);
  }, [email]);

  // Aparência do usuário (UI.9). Sem preferência no banco, fica o padrão;
  // se a leitura falhar, vale a cópia local já aplicada em main.tsx.
  useEffect(() => {
    if (!email) return;
    let ativo = true;
    buscarAparencia(email)
      .then((aparencia) => { if (ativo) aplicarAparencia(aparencia); })
      .catch(() => {});
    return () => { ativo = false; };
  }, [email]);

  useEffect(() => {
    if (!email) return;
    let ativo = true;
    setEstado({ status: 'carregando' });
    buscarPapel(email)
      .then((papel) => {
        if (!ativo) return;
        if (!papel) {
          setEstado({ status: 'nao_autorizado' });
          void supabase.auth.signOut();
          return;
        }
        setEstado({ status: 'ok', papel });
        setDestinoAtual(destinoPadrao(papel));
      })
      .catch((e: unknown) => {
        if (ativo) setEstado({ status: 'erro', mensagem: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      ativo = false;
    };
  }, [email]);

  useEffect(() => {
    if (estado.status === 'ok') {
      setDestinoAtual(destinoPadrao(estado.papel));
    }
  }, [estado]);

  function handleNavegar(destino: Destino) {
    setDestinoAtual(destino);
  }

  function renderConteudo() {
    if (mostrarSeletorImagens) {
      return (
        <SeletorImagens
          email={email!}
          papel={estado.status === 'ok' ? estado.papel : 'jogador'}
          onFechar={() => setMostrarSeletorImagens(false)}
          onSelecionar={(imagem) => {
            setImagemSelecionada({ email: email!, imagem });
            setMostrarSeletorImagens(false);
          }}
        />
      );
    }

    if (estado.status === 'ok' && estado.papel === 'jogador') {
      return (
        <TelaInicialJogador
          email={email!}
          papel={estado.papel}
          destinoAtual={isDestinoJogador(destinoAtual) ? destinoAtual : 'ficha'}
          onNavegar={handleNavegar}
          onSair={() => void supabase.auth.signOut()}
          onAbrirImagens={() => setMostrarSeletorImagens(true)}
          imagemSelecionada={imagemSelecionada?.email === email ? imagemSelecionada.imagem : null}
        />
      );
    }

    if (estado.status === 'ok') {
      return (
        <TelaCadastroJogadores
          email={email!}
          destinoAtual={isDestinoMestre(destinoAtual) ? destinoAtual : 'fichas'}
          onNavegar={handleNavegar}
          onSair={() => void supabase.auth.signOut()}
          onAbrirImagens={() => setMostrarSeletorImagens(true)}
          imagemSelecionada={imagemSelecionada?.email === email ? imagemSelecionada.imagem : null}
        />
      );
    }

    return null;
  }

  if (!configuracaoSupabaseOk) {
    return (
      <main style={estilo}>
        <h1>UniPolaris</h1>
        <p>Configuração ausente. Preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY em .env.local.</p>
      </main>
    );
  }
  if (carregando) return <main style={estilo}><p>Carregando...</p></main>;
  if (!sessao) return <TelaLogin />;
  if (estado.status === 'carregando') return <main style={estilo}><p>Verificando acesso...</p></main>;
  if (estado.status === 'nao_autorizado') {
    return <TelaLogin erro="Esta conta Google não foi cadastrada pelo mestre." />;
  }
  if (estado.status === 'erro') {
    return <main style={estilo}><p role="alert">Não foi possível verificar o acesso: {estado.mensagem}</p></main>;
  }
  if (!email) return <main style={estilo}><p role="alert">A conta não possui um e-mail válido.</p></main>;

  return (
    <Shell
      papel={estado.papel}
      email={email}
      destinoAtual={destinoAtual}
      onNavegar={handleNavegar}
    >
      {renderConteudo()}
    </Shell>
  );
}