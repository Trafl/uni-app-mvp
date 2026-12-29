// Renderizador de markdown completo. Carregado sob demanda por MarkdownTexto.
import { useEffect, useState } from 'react';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { LinkInterno } from '../links/LinkInterno';
import { buscarMidiasPorIds, criarUrlImagemCompleta } from '../imagens/bibliotecaImagens';

// O link temporário vale 15 minutos; antes disso, pede outro. Uma falha não fica guardada:
// a imagem pode ser liberada depois.
const VALIDADE_CACHE_MS = 10 * 60 * 1000;
const cacheUrlsMidia = new Map<string, { promessa: Promise<string | null>; ate: number }>();

function urlMidia(midiaId: string): Promise<string | null> {
  const guardada = cacheUrlsMidia.get(midiaId);
  if (guardada && guardada.ate > Date.now()) return guardada.promessa;
  const promessa = buscarMidiasPorIds([midiaId])
    .then(([midia]) => (midia ? criarUrlImagemCompleta(midia) : null))
    .catch(() => null)
    .then((url) => {
      if (!url) cacheUrlsMidia.delete(midiaId);
      return url;
    });
  cacheUrlsMidia.set(midiaId, { promessa, ate: Date.now() + VALIDADE_CACHE_MS });
  return promessa;
}

function ImagemMarkdown({ src, alt }: { src?: string; alt?: string }) {
  // undefined: ainda buscando; null: apagada, ou de quem lê não pode ver.
  const [url, setUrl] = useState<string | null>();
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
  if (url === null) return null;
  if (!url) {
    return <span className="markdown-texto__imagem-carregando" aria-hidden="true" />;
  }
  return <img className="markdown-texto__imagem" src={url} alt={alt ?? ''} />;
}

// Schemes internos `[Rótulo](esquema:ID)` não são URLs — precisam passar
// pelo sanitize e pelo urlTransform do react-markdown.
const esquemaInterno = /^(lore|personagem|item):(.+)$/;
// Imagem da biblioteca, `![nome](midia:ID)`: só como imagem, nunca como link.
const imagemInterna = /^midia:[0-9a-f-]+$/i;

// O sanitize padrão só permite http/https/mailto etc. — os schemes
// internos precisam entrar na lista de protocolos do href.
const schemaLinksInternos = {
  ...defaultSchema,
  protocols: {
    ...defaultSchema.protocols,
    href: [...(defaultSchema.protocols?.href ?? []), 'lore', 'personagem', 'item'],
    src: [...(defaultSchema.protocols?.src ?? []), 'midia'],
  },
};

export function MarkdownTextoCompleto({ children, className }: { children: string; className?: string }) {
  // Escapa < e > para que HTML embutido apareça como texto, sem ser interpretado.
  const fonte = children.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return (
    <div className={className ? `markdown-texto ${className}` : 'markdown-texto'}>
      <ReactMarkdown
        rehypePlugins={[[rehypeSanitize, schemaLinksInternos]]}
        urlTransform={(url, chave) =>
          (chave === 'src' ? imagemInterna : esquemaInterno).test(url) ? url : defaultUrlTransform(url)
        }
        components={{
          img: (props) => <ImagemMarkdown src={props.src} alt={props.alt} />,
          a: (props) => {
            const achado = props.href ? esquemaInterno.exec(props.href) : null;
            if (!achado) {
              return <a href={props.href}>{props.children}</a>;
            }
            const rotulo = props.children?.toString() ?? achado[2];
            return <LinkInterno esquema={achado[1] as 'lore' | 'personagem' | 'item'} id={achado[2]} rotulo={rotulo} />;
          },
        }}
      >
        {fonte}
      </ReactMarkdown>
    </div>
  );
}
