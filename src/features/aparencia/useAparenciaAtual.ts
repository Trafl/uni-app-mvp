import { useSyncExternalStore } from 'react';
import { ERAS, type Aparencia, type Era } from './aparencia';

// A era e o modo sóbrio moram no <html> (data-era e data-sobrio) e mudam em
// Sistema > Aparência sem recarregar: quem depende deles em JS observa a página.
function observar(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-era', 'data-sobrio'],
  });
  return () => observador.disconnect();
}

export function useAparenciaAtual(): Aparencia {
  const era = useSyncExternalStore(observar, () => document.documentElement.dataset.era);
  const sobrio = useSyncExternalStore(observar, () => document.documentElement.dataset.sobrio === 'true');
  return { era: ERAS.includes(era as Era) ? (era as Era) : 'medieval', modoSobrio: sobrio };
}
