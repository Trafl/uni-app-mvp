import { useEffect, useState } from 'react';
import { configuracaoSupabaseOk, supabase } from '../shared/supabase';
import { useSessao } from '../features/auth/useSessao';
import { buscarPapel, type Papel } from '../features/auth/papel';
import { TelaLogin } from '../features/auth/TelaLogin';
import { TelaInicialJogador } from '../features/fichas/TelaInicialJogador';

type EstadoPapel =
  | { status: 'carregando' }
  | { status: 'ok'; papel: Papel }
  | { status: 'nao_autorizado' }
  | { status: 'erro'; mensagem: string };

const estilo = { padding: '16px', fontFamily: 'system-ui, sans-serif' };

export function App() {
  const { sessao, carregando } = useSessao();
  const [estado, setEstado] = useState<EstadoPapel>({ status: 'carregando' });
  const email = sessao?.user.email?.toLowerCase() ?? null;

  useEffect(() => {
    if (!email) return;
    let ativo = true;
    setEstado({ status: 'carregando' });
    buscarPapel(email)
      .then((papel) => {
        if (!ativo) return;
        // Conta Google que existe mas não está na lista: sai na hora (seção 4).
        if (!papel) {
          setEstado({ status: 'nao_autorizado' });
          void supabase.auth.signOut();
          return;
        }
        setEstado({ status: 'ok', papel });
      })
      .catch((e: unknown) => {
        if (ativo) setEstado({ status: 'erro', mensagem: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      ativo = false;
    };
  }, [email]);

  if (!configuracaoSupabaseOk) {
    return (
      <main style={estilo}>
        <h1>Campanha RPG</h1>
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
  if (estado.papel === 'jogador') {
    if (!email) return <main style={estilo}><p role="alert">A conta não possui um e-mail válido.</p></main>;
    return <TelaInicialJogador email={email} onSair={() => void supabase.auth.signOut()} />;
  }

  return (
    <main style={estilo}>
      <h1>Campanha RPG</h1>
      <p>Você entrou como {estado.papel === 'mestre' ? 'mestre' : 'jogador'}.</p>
      <button type="button" onClick={() => void supabase.auth.signOut()}>Sair</button>
    </main>
  );
}
