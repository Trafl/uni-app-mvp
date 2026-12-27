import { AnelRecurso } from './AnelRecurso';
import { CAMPO_RECURSO, RECURSOS, ROTULO_RECURSO } from './ajusteRapido';
import { valorAtual, type FichaSistema } from './calculo';
import type { MaximosRecursos } from './useRecursosFicha';

/** Os três anéis: Vida, Estamina e PM. */
export function AneisRecursos({
  sistema,
  maximos,
  de,
}: {
  sistema: FichaSistema;
  maximos: MaximosRecursos;
  /** De quem são, quando há mais de um personagem na tela. */
  de?: string;
}) {
  return (
    <>
      {RECURSOS.map((recurso) => (
        <AnelRecurso
          key={recurso}
          recurso={recurso}
          rotulo={ROTULO_RECURSO[recurso]}
          de={de}
          atual={valorAtual(sistema[CAMPO_RECURSO[recurso]], maximos[recurso])}
          maximo={maximos[recurso]}
        />
      ))}
    </>
  );
}
