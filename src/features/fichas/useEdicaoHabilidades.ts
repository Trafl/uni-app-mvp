import { useEffect, useRef, useState } from 'react';
import {
  guardarRascunhos,
  juntarMudanca,
  lerRascunhos,
  semMudancas,
  tirarGravado,
  type Mudancas,
} from './rascunhosHabilidades';

type AlvoFoco = 'editar' | 'fechar' | 'nome';

// O que maestrias e perícias dividem: os rascunhos e quais cards estão
// abertos para editar e para onde vai o foco.
export function useEdicaoHabilidades<R extends object>(chave: string, guardar: boolean) {
  const [mudancas, setMudancas] = useState<Mudancas<R>>(() => (guardar ? lerRascunhos<R>(chave) : {}));
  const [abertos, setAbertos] = useState<ReadonlySet<string>>(new Set());
  const lista = useRef<HTMLDivElement>(null);
  const foco = useRef<{ id: string; alvo: AlvoFoco } | null>(null);

  useEffect(() => {
    if (guardar) guardarRascunhos(chave, mudancas);
  }, [guardar, chave, mudancas]);

  // Sem lista de dependências: o alvo só existe depois do desenho seguinte ao pedido.
  useEffect(() => {
    if (!foco.current) return;
    const { id, alvo } = foco.current;
    const elemento = lista.current?.querySelector<HTMLElement>(`[data-habilidade="${id}"] [data-foco="${alvo}"]`);
    if (!elemento) return;
    foco.current = null;
    elemento.focus({ preventScroll: true });
    elemento.scrollIntoView({ block: 'nearest' });
  });

  function mudarAberto(id: string, aberto: boolean, alvo: AlvoFoco) {
    foco.current = { id, alvo };
    setAbertos((atuais) => {
      const novos = new Set(atuais);
      if (aberto) novos.add(id);
      else novos.delete(id);
      return novos;
    });
  }

  return {
    lista,
    rascunho: (id: string, salvo: R): R => ({ ...salvo, ...mudancas[id] }),
    temMudanca: (id: string) => id in mudancas,
    alterar: (id: string, salvo: R, mudanca: Partial<R>) =>
      setMudancas((atuais) => juntarMudanca(atuais, id, salvo, mudanca)),
    descartar: (id: string) => setMudancas((atuais) => semMudancas(atuais, id)),
    gravou: (id: string, gravado: R) => setMudancas((atuais) => tirarGravado(atuais, id, gravado)),
    aberto: (id: string) => abertos.has(id),
    abrir: (id: string) => mudarAberto(id, true, 'fechar'),
    abrirNova: (id: string) => mudarAberto(id, true, 'nome'),
    fechar: (id: string) => mudarAberto(id, false, 'editar'),
  };
}
