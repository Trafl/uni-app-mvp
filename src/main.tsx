import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { aplicarAparencia, lerAparenciaLocal } from './features/aparencia/aparencia';
import './ui/tokens.css';
import './ui/eras.css';
import './app.css';
import './ui/base.css';
import './ui/Moldura.css';
import './ui/Botao.css';
import './ui/Campo.css';

// Página de amostra da interface (UI.2 e UI.3), em /amostra: só no modo de desenvolvimento
// e no build do E2E (`vite build --mode e2e`). No build de produção a condição é falsa e o
// código da amostra sai do pacote.
const PaginaAmostra = import.meta.env.DEV || import.meta.env.MODE === 'e2e'
  ? lazy(() => import('./ui/amostra/PaginaAmostra').then((m) => ({ default: m.PaginaAmostra })))
  : null;
const naAmostra = PaginaAmostra !== null && window.location.pathname === '/amostra';

// Era e modo sóbrio (UI.9): a cópia local vale até a preferência do banco chegar.
aplicarAparencia(lerAparenciaLocal());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {naAmostra && PaginaAmostra ? (
      <Suspense fallback={null}>
        <PaginaAmostra />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
