import { supabase } from '../../shared/supabase';

export function TelaLogin({ erro }: { erro?: string }) {
  async function entrar() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
  }

  return (
    <main style={{ padding: '16px', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Campanha RPG</h1>
      <p>Entre com a conta Google que o mestre cadastrou.</p>
      <button type="button" onClick={entrar}>Entrar com Google</button>
      {erro && <p role="alert">{erro}</p>}
    </main>
  );
}
