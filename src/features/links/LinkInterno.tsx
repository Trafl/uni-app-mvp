import { useEffect, useState } from 'react';
import { resolverLink, type EsquemaLink, type ResolucaoLink } from './links';

// Renderiza um link interno `[Rótulo](esquema:ID)` conforme a spec 7.8:
// - destino visível: mostra o nome ATUAL do destino (nunca o texto gravado);
// - oculto: "conteúdo não liberado", sem vazar o título;
// - removido: "conteúdo removido".
// Um link nunca libera acesso — é só um rótulo clicável na exibição.
export function LinkInterno({ esquema, id }: { esquema: EsquemaLink; id: string; rotulo: string }) {
  const [resolucao, setResolucao] = useState<ResolucaoLink | null>(null);

  useEffect(() => {
    let ativo = true;
    void resolverLink(esquema, id).then((r) => {
      if (ativo) setResolucao(r);
    });
    return () => {
      ativo = false;
    };
  }, [esquema, id]);

  if (!resolucao) {
    return <span className="link-interno link-interno--carregando">…</span>;
  }
  if (resolucao.status === 'visivel' && resolucao.nome) {
    return (
      <span className={`link-interno link-interno--${esquema}`}>
        <span className={`etiqueta-link etiqueta-link--${esquema}`}>
          {esquema === 'lore' ? 'Lore' : esquema === 'personagem' ? 'Personagem' : 'Item'}
        </span>
        {resolucao.nome}
      </span>
    );
  }
  const classe = resolucao.status === 'oculto' ? 'link-interno--oculto' : 'link-interno--removido';
  const texto = resolucao.status === 'oculto' ? 'conteúdo não liberado' : 'conteúdo removido';
  // O rótulo gravado no markdown pode conter o título do segredo — nunca
  // mostrá-lo (nem em tooltip) quando o destino não é visível.
  return <span className={`link-interno ${classe}`}>{texto}</span>;
}
