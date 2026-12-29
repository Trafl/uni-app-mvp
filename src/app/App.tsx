import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { configuracaoSupabaseOk, supabase } from '../shared/supabase';
import { useSessao } from '../features/auth/useSessao';
import { buscarPapel, type Papel } from '../features/auth/papel';
import { aplicarAparencia, buscarAparencia } from '../features/aparencia/aparencia';
import { TelaLogin } from '../features/auth/TelaLogin';
import { atualizarServicoPush } from '../features/notificacoes/aparelho';
import { abaDoDestino, consumirDestinoDoEndereco, ouvirToqueNaNotificacao } from '../features/notificacoes/destino';
import { limparRascunhos } from '../features/fichas/rascunhosHabilidades';
import type { ImagemSelecionada } from '../features/imagens/SeletorImagens';
import { CeuDeFundo } from '../ui/CeuDeFundo';
import { EstadoCarregando } from '../ui/Estado';
import {
  TODOS_DESTINOS_JOGADOR,
  TODOS_DESTINOS_MESTRE,
  type DestinoJogador,
  type DestinoMestre,
} from '../ui/destinos';

// Telas carregadas sob demanda (UI.10, LCP no celular): o login não baixa o
// app inteiro, e cada papel só baixa as próprias telas.
const carregarTelaMestre = () => import('../features/auth/TelaCadastroJogadores');
const carregarTelaJogador = () => import('../features/fichas/TelaInicialJogador');
const carregarShell = () => import('../ui/Shell');
const TelaCadastroJogadores = lazy(() => carregarTelaMestre().then((m) => ({ default: m.TelaCadastroJogadores })));
const TelaInicialJogador = lazy(() => carregarTelaJogador().then((m) => ({ default: m.TelaInicialJogador })));
const Shell = lazy(() => carregarShell().then((m) => ({ default: m.Shell })));

// Com sessão, o código das telas começa a baixar junto com a consulta do papel,
// e não depois dela. O papel da última visita (só uma dica de pré-carga; quem
// decide o acesso é o banco) diz qual tela adiantar.
const CHAVE_PAPEL = 'uni:papel';

function preCarregarTelas(email: string) {
  void carregarShell().catch(() => {});
  let papel: string | null = null;
  try {
    papel = window.localStorage.getItem(`${CHAVE_PAPEL}:${email}`);
  } catch {
    papel = null;
  }
  if (papel === 'jogador') void carregarTelaJogador().catch(() => {});
  else if (papel) void carregarTelaMestre().catch(() => {});
}

function lembrarPapel(email: string, papel: Papel) {
  try {
    window.localStorage.setItem(`${CHAVE_PAPEL}:${email}`, papel);
  } catch {
    // Sem armazenamento local: só perde a pré-carga.
  }
}

const SeletorImagens = lazy(() =>
  import('../features/imagens/SeletorImagens').then((m) => ({ default: m.SeletorImagens })),
);

type EstadoPapel =
  | { status: 'carregando' }
  | { status: 'ok'; papel: Papel }
  | { status: 'nao_autorizado' }
  | { status: 'erro'; mensagem: string };

const MENSAGEM_NAO_CADASTRADA = 'Esta conta Google não foi cadastrada pelo mestre.';

const estilo = { padding: '16px', fontFamily: 'system-ui, sans-serif' };

type Destino = DestinoJogador | DestinoMestre;

// Telas de antes do Shell, que tem o próprio céu (F16.7). A espiral e o clarão
// ficam na de entrada, a única com espaço livre.
function comCeu(tela: ReactNode, livre = false) {
  return (
    <>
      <CeuDeFundo livre={livre} />
      {tela}
    </>
  );
}

function isDestinoJogador(destino: Destino): destino is DestinoJogador {
  return (TODOS_DESTINOS_JOGADOR as readonly Destino[]).includes(destino);
}

function isDestinoMestre(destino: Destino): destino is DestinoMestre {
  return (TODOS_DESTINOS_MESTRE as readonly Destino[]).includes(destino);
}

function destinoPadrao(papel: Papel): Destino {
  return papel === 'jogador' ? 'ficha' : 'fichas';
}

function destinoDoPapel(destino: Destino, papel: Papel): boolean {
  return papel === 'jogador' ? isDestinoJogador(destino) : isDestinoMestre(destino);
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
  // Toque no aviso de familiar: a Ficha abre na sub-aba Familiares (F17.10). Navegar encerra o pedido.
  const [pedidoFamiliares, setPedidoFamiliares] = useState(0);
  const email = sessao?.user.email?.toLowerCase() ?? null;

  // Saiu da conta: o texto não salvo da ficha não fica para quem entrar depois.
  useEffect(() => {
    if (!carregando && !email) limparRascunhos();
  }, [carregando, email]);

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
    preCarregarTelas(email);
    buscarPapel(email)
      .then((papel) => {
        if (!ativo) return;
        if (!papel) {
          setEstado({ status: 'nao_autorizado' });
          void supabase.auth.signOut();
          return;
        }
        lembrarPapel(email, papel);
        setEstado({ status: 'ok', papel });
        // Veio de uma notificação, com o app fechado: abre a aba dela (F18.1).
        const pedido = consumirDestinoDoEndereco();
        const aba = pedido && abaDoDestino(pedido);
        setDestinoAtual(aba && destinoDoPapel(aba, papel) ? aba : destinoPadrao(papel));
        if (pedido === 'familiares') setPedidoFamiliares((vez) => vez + 1);
        void atualizarServicoPush();
      })
      .catch((e: unknown) => {
        // O erro do Supabase (PostgrestError) não é um Error, mas tem message.
        const mensagem =
          e instanceof Error
            ? e.message
            : typeof e === 'object' && e !== null && 'message' in e && typeof e.message === 'string'
              ? e.message
              : String(e);
        if (ativo) setEstado({ status: 'erro', mensagem });
      });
    return () => {
      ativo = false;
    };
  }, [email]);

  // Toque numa notificação com o app já aberto (F18.1).
  const papelAtual = estado.status === 'ok' ? estado.papel : null;
  useEffect(() => {
    if (!papelAtual) return;
    return ouvirToqueNaNotificacao((destino) => {
      const aba = abaDoDestino(destino);
      if (!destinoDoPapel(aba, papelAtual)) return;
      setMostrarSeletorImagens(false);
      setDestinoAtual(aba);
      setPedidoFamiliares((vez) => (destino === 'familiares' ? vez + 1 : 0));
      window.scrollTo(0, 0);
    });
  }, [papelAtual]);

  function handleNavegar(destino: Destino) {
    setDestinoAtual(destino);
    setPedidoFamiliares(0);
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
          pedidoFamiliares={pedidoFamiliares}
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
  // Dura um instante: o céu começa na tela seguinte, sem disputar a rede com ela.
  if (carregando) return <main style={estilo}><p>Carregando...</p></main>;
  // Conta recusada: o app desconecta, e o aviso continua na tela de login.
  if (!sessao) {
    return comCeu(
      <TelaLogin erro={estado.status === 'nao_autorizado' ? MENSAGEM_NAO_CADASTRADA : undefined} />,
      true,
    );
  }
  if (estado.status === 'carregando') return comCeu(<main style={estilo}><p>Verificando acesso...</p></main>);
  if (estado.status === 'nao_autorizado') {
    return comCeu(<TelaLogin erro={MENSAGEM_NAO_CADASTRADA} />, true);
  }
  if (estado.status === 'erro') {
    return comCeu(<main style={estilo}><p role="alert">Não foi possível verificar o acesso: {estado.mensagem}</p></main>);
  }
  if (!email) return <main style={estilo}><p role="alert">A conta não possui um e-mail válido.</p></main>;

  return (
    <Suspense fallback={comCeu(<main style={estilo}><p>Carregando...</p></main>)}>
      <Shell
        papel={estado.papel}
        destinoAtual={destinoAtual}
        onNavegar={handleNavegar}
      >
        <Suspense fallback={<EstadoCarregando mensagem="Carregando..." />}>
          {renderConteudo()}
        </Suspense>
      </Shell>
    </Suspense>
  );
}