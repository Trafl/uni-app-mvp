import './Energia.css';

type Props = {
  nivel: number;
  categoria: string;
  tetoPm: number | null;
};

const ORBITAS = 5;
// Raios de dentro para fora: a órbita 1 é a mais próxima do núcleo.
const RAIOS = [24, 38, 52, 66, 80];
// Ângulo do planeta de cada órbita, para não ficarem enfileirados.
const ANGULOS = [200, 270, 0, 135, 315];

// Nível energético como órbitas acesas em volta do núcleo (proposta D, F14.2).
export function OrbitasEnergia({ nivel, categoria, tetoPm }: Props) {
  const acesas = Math.min(ORBITAS, Math.max(0, Math.trunc(nivel)));
  return (
    <div className="orbitas-energia">
      <svg
        className="orbitas-energia__grafico"
        viewBox="0 0 170 170"
        role="img"
        aria-label={`Nível energético ${acesas} de ${ORBITAS}, categoria ${categoria}`}
      >
        {RAIOS.map((r, i) => (
          <circle
            key={r}
            className={i < acesas ? 'orbitas-energia__orbita orbitas-energia__orbita--acesa' : 'orbitas-energia__orbita'}
            cx="85"
            cy="85"
            r={r}
          />
        ))}
        <circle className="orbitas-energia__nucleo" cx="85" cy="85" r="12" />
        {RAIOS.slice(0, acesas).map((r, i) => {
          const a = (ANGULOS[i] * Math.PI) / 180;
          return (
            <circle key={r} className="orbitas-energia__planeta" cx={85 + Math.cos(a) * r} cy={85 + Math.sin(a) * r} r="4" />
          );
        })}
      </svg>
      <div className="orbitas-energia__dados">
        <p>
          <span className="orbitas-energia__nivel">{acesas}</span> / {ORBITAS} órbitas
        </p>
        <p>
          Categoria <strong>{categoria}</strong>
        </p>
        <p>
          Teto de PM <strong>{tetoPm === null ? '—' : tetoPm.toLocaleString('pt-BR')}</strong>
        </p>
      </div>
    </div>
  );
}
