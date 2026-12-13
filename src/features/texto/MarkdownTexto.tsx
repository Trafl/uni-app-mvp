import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import { buscarMidiasPorIds, criarUrlImagemCompleta } from '../imagens/bibliotecaImagens';

const cacheUrlsMidia = new Map<string, Promise<string | null>>();

function urlMidia(midiaId: string): Promise<string | null> {
  let promessa = cacheUrlsMidia.get(midiaId);
  if (!promessa) {
    promessa = buscarMidiasPorIds([midiaId])
      .then(async (midias) => {
        const midia = midias[0];
        if (!midia) return null;
        try {
          return await criarUrlImagemCompleta(midia);
        } catch {
          return null;
        }
      })
      .catch(() => null);
    cacheUrlsMidia.set(midiaId, promessa);
  }
  return promessa;
}

function ImagemMarkdown({ src, alt }: { src?: string; alt?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const midiaId = src?.startsWith('midia:') ? src.slice('midia:'.length) : null;

  useEffect(() => {
    if (!midiaId) return;
    let ativo = true;
    void urlMidia(midiaId).then((resolvida) => {
      if (ativo) setUrl(resolvida);
    });
    return () => {
      ativo = false;
    };
  }, [midiaId]);

  if (!midiaId) {
    return <img src={src} alt={alt ?? ''} />;
  }
  if (!url) {
    return <span className="markdown-texto__imagem-carregando" aria-hidden="true" />;
  }
  return <img className="markdown-texto__imagem" src={url} alt={alt ?? ''} />;
}

export function MarkdownTexto({ children, className }: { children: string; className?: string }) {
  // Escapa < e > para que HTML embutido apareça como texto, sem ser interpretado.
  const fonte = children.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return (
    <div className={className ? `markdown-texto ${className}` : 'markdown-texto'}>
      <ReactMarkdown
        rehypePlugins={[rehypeSanitize]}
        components={{
          img: (props) => <ImagemMarkdown src={props.src} alt={props.alt} />,
        }}
      >
        {fonte}
      </ReactMarkdown>
    </div>
  );
}
