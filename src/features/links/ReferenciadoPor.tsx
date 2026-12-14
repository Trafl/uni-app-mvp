import { useEffect, useState } from 'react';
import { buscarReferencias } from './links';

// Lista "Referenciado por" ao final do documento (spec 7.8): só as origens
// que o usuário atual pode ver, já filtradas pelo RLS de `links`.
export function ReferenciadoPor({ noId }: { noId: string }) {
  const [nomes, setNomes] = useState<string[] | null>(null);

  useEffect(() => {
    let ativo = true;
    void buscarReferencias(noId).then((lista) => {
      if (ativo) setNomes(lista);
    });
    return () => {
      ativo = false;
    };
  }, [noId]);

  if (!nomes || nomes.length === 0) return null;
  return (
    <p className="referenciado-por">
      Referenciado por: {nomes.join(', ')}
    </p>
  );
}
