import { useEffect, useState } from 'react';
import { buscarCitadoEm } from '../links/links';

// "Citado em" na ficha de PC (spec 7.8): documentos da lore que citam o
// personagem, visíveis ao usuário atual. Só para dono e mestre.
export function CitadoEm({ personagemId }: { personagemId: string }) {
  const [titulos, setTitulos] = useState<string[] | null>(null);

  useEffect(() => {
    let ativo = true;
    void buscarCitadoEm(personagemId).then((lista) => {
      if (ativo) setTitulos(lista);
    });
    return () => {
      ativo = false;
    };
  }, [personagemId]);

  if (!titulos || titulos.length === 0) return null;
  return (
    <section className="citado-em">
      <h3>Citado em</h3>
      <ul>
        {titulos.map((titulo) => (
          <li key={titulo}>{titulo}</li>
        ))}
      </ul>
    </section>
  );
}
