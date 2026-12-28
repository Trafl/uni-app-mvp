import { lazy, Suspense, useEffect, useState, type ComponentProps } from 'react';
import type { Ceu as TipoCeu } from './Ceu';

// O céu entra por aqui (F16.7): é enfeite, então espera a tela ficar pronta para não
// atrasar o conteúdo, e uma falha ao baixar deixa o fundo liso em vez de derrubar o app.
type PropsCeu = ComponentProps<typeof TipoCeu>;

const Ceu = lazy<(props: PropsCeu) => JSX.Element | null>(() =>
  import('./Ceu').then(
    (m) => ({ default: m.Ceu }),
    () => ({ default: () => null }),
  ),
);

// Depois da primeira vez, aparece na hora: ao passar do login para o app o fundo não pisca.
let liberado = false;

export function CeuDeFundo(props: PropsCeu) {
  const [pronto, setPronto] = useState(liberado);
  useEffect(() => {
    if (pronto) return;
    const liberar = () => {
      liberado = true;
      setPronto(true);
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(liberar, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(liberar, 300);
    return () => window.clearTimeout(id);
  }, [pronto]);
  if (!pronto) return null;
  return (
    <Suspense fallback={null}>
      <Ceu {...props} />
    </Suspense>
  );
}
