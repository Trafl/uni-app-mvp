import { useEffect, useId, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { Estado } from '../../ui/Estado';
import { Secao } from '../../ui/Secao';
import {
  aplicarAparencia,
  buscarAparencia,
  ERAS,
  lerAparenciaLocal,
  ROTULO_ERA,
  salvarAparencia,
  type Aparencia,
  type Era,
} from './aparencia';
import './Aparencia.css';

const DESCRICAO_ERA: Record<Era, string> = {
  medieval: 'Castelo no cabeçalho da ficha, filete e joias em losango.',
  cosmico: 'Planeta no cabeçalho da ficha, filete com órbita e joias em estrela.',
};

// Aparência (UI.9) na aba Sistema: era visual e modo sóbrio do próprio
// usuário. Aplica na hora e grava em preferencias_usuario.
export function SecaoAparencia() {
  const [aparencia, setAparencia] = useState<Aparencia>(() => lerAparenciaLocal());
  const [email, setEmail] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [salvo, setSalvo] = useState(false);
  const nomeGrupo = useId();

  useEffect(() => {
    let ativo = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      const atual = data.session?.user.email?.toLowerCase() ?? null;
      if (!ativo || !atual) return;
      setEmail(atual);
      try {
        const doBanco = await buscarAparencia(atual);
        if (ativo) setAparencia(doBanco);
      } catch (e) {
        if (ativo) setErro(e instanceof Error ? e.message : String(e));
      }
    });
    return () => { ativo = false; };
  }, []);

  async function mudar(nova: Aparencia) {
    const anterior = aparencia;
    setAparencia(nova);
    aplicarAparencia(nova);
    setErro('');
    setSalvo(false);
    if (!email) return;
    try {
      await salvarAparencia(email, nova);
      setSalvo(true);
    } catch (e) {
      setAparencia(anterior);
      aplicarAparencia(anterior);
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar a aparência.');
    }
  }

  return (
    <Secao titulo="Aparência" nivelTitulo={3} className="moldura-joias sistema-secao aparencia">
      <fieldset className="aparencia__grupo">
        <legend>Era visual</legend>
        {ERAS.map((era) => (
          <label key={era} className="aparencia__opcao">
            <input
              type="radio"
              name={nomeGrupo}
              value={era}
              checked={aparencia.era === era}
              onChange={() => void mudar({ ...aparencia, era })}
            />
            <span>
              <strong>{ROTULO_ERA[era]}</strong>
              <small>{DESCRICAO_ERA[era]}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="aparencia__opcao">
        <input
          type="checkbox"
          checked={aparencia.modoSobrio}
          onChange={(e) => void mudar({ ...aparencia, modoSobrio: e.target.checked })}
        />
        <span>
          <strong>Modo sóbrio</strong>
          <small>Tira o céu, as ilustrações e os brilhos; mantém cores, letras e molduras simples.</small>
        </span>
      </label>
      {salvo && <p className="texto-suave" role="status">Aparência salva.</p>}
      {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
    </Secao>
  );
}
