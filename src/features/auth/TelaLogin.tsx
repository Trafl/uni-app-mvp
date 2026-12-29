import { supabase } from '../../shared/supabase';
import './TelaLogin.css';

export function TelaLogin({ erro }: { erro?: string }) {
  async function entrar() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
  }

  return (
    <main className="tela-login">
      <div className="tela-login__painel moldura-joias">
        <h1 className="tela-login__titulo">UniPolaris</h1>
        <p>Entre com a conta Google que o mestre cadastrou.</p>
        <button type="button" onClick={entrar}>Entrar com Google</button>
        {erro && <p role="alert">{erro}</p>}
      </div>
    </main>
  );
}
