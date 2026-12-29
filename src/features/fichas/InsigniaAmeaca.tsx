import type { ChaveFaixaAmeaca } from './faixaAmeaca';
import { INSIGNIAS_AMEACA } from './insigniasAmeaca';

// O desenho do nível, em pixel. Quem usa dá o nome por escrito.
export function InsigniaAmeaca({ chave }: { chave: ChaveFaixaAmeaca }) {
  return (
    <svg width={48} height={48} viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {INSIGNIAS_AMEACA[chave].map(([cor, desenho]) => (
        <path key={cor} fill={cor} d={desenho} />
      ))}
    </svg>
  );
}
