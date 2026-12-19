import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './ui/tokens.css';
import './app.css';
import './ui/base.css';

// Página de amostra da interface (UI.2): só no modo de desenvolvimento, em /amostra.
// Em produção, import.meta.env.DEV é falso e o código da amostra sai do pacote.
const PaginaAmostra = import.meta.env.DEV
  ? lazy(() => import('./ui/amostra/PaginaAmostra').then((m) => ({ default: m.PaginaAmostra })))
  : null;
const naAmostra = PaginaAmostra !== null && window.location.pathname === '/amostra';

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
