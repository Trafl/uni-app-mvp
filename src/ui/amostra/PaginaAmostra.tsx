import { IconePixel } from '../IconePixel';
import { PIXEL_ARTE, type NomePixelArte } from '../pixelArte';
import { PARES_COMPONENTE, PARES_TEXTO, TOKENS_COR, type NomeToken } from '../tokens';
import { contraste } from '../contraste';
import { AmostraComponentes } from './AmostraComponentes';
import './PaginaAmostra.css';

// Página de amostra (UI.2): tokens, emblemas e ícones para conferência visual.
// Só existe em /amostra no modo de desenvolvimento e no build do E2E (ver main.tsx).
// Não usa dados.

const FAMILIAS = ['sol', 'lua', 'vida'] as const;
const TAMANHOS = [96, 48, 24] as const;
const NOMES = Object.keys(PIXEL_ARTE) as NomePixelArte[];
const EMBLEMAS: NomePixelArte[] = ['sol', 'lua'];
const ICONES = NOMES.filter((nome) => !EMBLEMAS.includes(nome));

function Par({ par, minimo }: { par: readonly [NomeToken, NomeToken]; minimo: number }) {
  const [frente, fundo] = par;
  const razao = contraste(TOKENS_COR[frente], TOKENS_COR[fundo]);
  return (
    <li
      className="amostra__par"
      style={{ color: `var(--${frente})`, background: `var(--${fundo})` }}
    >
      {frente} sobre {fundo}: {razao.toFixed(2)}:1 {razao >= minimo ? 'passa' : 'falha'}
    </li>
  );
}

export function PaginaAmostra() {
  return (
    <main className="amostra">
      <h1 className="amostra__titulo">UniPolaris · amostra da interface</h1>
      <p className="amostra__texto-suave">
        Página de desenvolvimento para conferir tokens, emblemas, ícones e componentes (spec de
        interface v1.0, seções 3 e 4.2).
      </p>

      <section aria-labelledby="amostra-cores">
        <h2 id="amostra-cores">Cores</h2>
        <ul className="amostra__cores">
          {(Object.entries(TOKENS_COR) as [NomeToken, string][]).map(([nome, valor]) => (
            <li key={nome} className="amostra__cor" data-token={nome}>
              <span className="amostra__cor-amostra" style={{ background: `var(--${nome})` }} />
              <code>--{nome}</code>
              <span className="amostra__texto-suave">{valor}</span>
            </li>
          ))}
        </ul>
        <h3>Contraste de texto (mínimo 4,5:1)</h3>
        <ul className="amostra__pares">
          {PARES_TEXTO.map((par) => <Par key={par.join()} par={par} minimo={4.5} />)}
        </ul>
        <h3>Contraste de componentes e ícones (mínimo 3:1)</h3>
        <ul className="amostra__pares">
          {PARES_COMPONENTE.map((par) => <Par key={par.join()} par={par} minimo={3} />)}
        </ul>
      </section>

      <section aria-labelledby="amostra-fontes">
        <h2 id="amostra-fontes">Tipografia</h2>
        <p className="amostra__fonte-titulo">Cinzel 700: Ordem do Sol e da Lua</p>
        <p>Inter 400: texto corrido da ficha e da lore.</p>
        <p className="amostra__numeros">Inter 700 tabular: 71.452 / 1.820 / 32</p>
      </section>

      <section aria-labelledby="amostra-emblemas">
        <h2 id="amostra-emblemas">Emblemas</h2>
        <ul className="amostra__grade">
          {EMBLEMAS.map((nome) =>
            TAMANHOS.map((tamanho) => (
              <li key={`${nome}-${tamanho}`} className="amostra__icone" data-icone={nome} data-tamanho={tamanho}>
                <IconePixel nome={nome} familia={nome === 'lua' ? 'lua' : 'sol'} tamanho={tamanho} titulo={nome} />
                <span>{nome} · {tamanho}</span>
              </li>
            )),
          )}
        </ul>
      </section>

      <section aria-labelledby="amostra-icones">
        <h2 id="amostra-icones">Ícones</h2>
        {FAMILIAS.map((familia) => (
          <div key={familia}>
            <h3>Família {familia}</h3>
            <ul className="amostra__grade">
              {ICONES.map((nome) =>
                TAMANHOS.map((tamanho) => (
                  <li
                    key={`${nome}-${tamanho}`}
                    className="amostra__icone"
                    data-icone={nome}
                    data-tamanho={tamanho}
                  >
                    <IconePixel nome={nome} familia={familia} tamanho={tamanho} titulo={nome} />
                    <span>{nome} · {tamanho}</span>
                  </li>
                )),
              )}
            </ul>
          </div>
        ))}
      </section>

      <AmostraComponentes />
    </main>
  );
}
