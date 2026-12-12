import chroma from 'chroma-js';

const pontosPaleta = [
  [-1, '#bfdbfe'],
  [-0.631, '#60a5fa'],
  [-0.5, '#2563eb'],
  [-0.428, '#1e3a8a'],
  [0, '#16a34a'],
  [0.239, '#14532d'],
  [0.428, '#fca5a5'],
  [0.5, '#ef4444'],
  [0.631, '#b91c1c'],
  [1, '#7f1d1d'],
] as const;

const escala = chroma
  .scale(pontosPaleta.map(([, cor]) => cor))
  .domain(pontosPaleta.map(([nivel]) => nivel))
  .mode('lab');

export function corParaNivelAmeaca(nivel: number | null): string | null {
  if (nivel === null) return null;
  if (!Number.isFinite(nivel)) {
    throw new RangeError('O nível de ameaça precisa ser um número finito.');
  }

  const nivelLimitado = Math.max(-1, Math.min(1, nivel));
  return escala(nivelLimitado).hex().toLowerCase();
}
