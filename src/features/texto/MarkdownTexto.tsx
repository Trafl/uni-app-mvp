import { lazy, Suspense } from 'react';

// O renderizador (react-markdown, micromark, sanitize) é pesado e não entra no
// pacote inicial (UI.10, LCP no celular). Enquanto ele chega, o texto aparece
// cru, com as quebras de linha, na mesma caixa.
const MarkdownTextoCompleto = lazy(() =>
  import('./MarkdownTextoCompleto').then((m) => ({ default: m.MarkdownTextoCompleto })),
);

type Props = { children: string; className?: string };

export function MarkdownTexto({ children, className }: Props) {
  const classe = className ? `markdown-texto ${className}` : 'markdown-texto';
  return (
    <Suspense
      fallback={
        <div className={classe}>
          <p className="markdown-texto__cru">{children}</p>
        </div>
      }
    >
      <MarkdownTextoCompleto className={className}>{children}</MarkdownTextoCompleto>
    </Suspense>
  );
}
