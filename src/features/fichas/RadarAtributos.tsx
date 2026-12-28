export type PontoRadar = {
  codigo: string;
  valor: number;
  principal: boolean;
};

const CENTRO_X = 170;
const CENTRO_Y = 155;
const RAIO = 125;
const ANEIS = [1, 2 / 3, 1 / 3];
const RAIO_ROTULO = 145;

/** Posição do eixo i de n, começando no alto e girando no sentido horário. */
export function pontoNoEixo(i: number, n: number, fracao: number): [number, number] {
  const angulo = -Math.PI / 2 + (2 * Math.PI * i) / n;
  return [CENTRO_X + Math.cos(angulo) * RAIO * fracao, CENTRO_Y + Math.sin(angulo) * RAIO * fracao];
}

/** Fração de cada valor sobre o maior (negativos contam como zero). */
export function fracoesRadar(valores: readonly number[]): number[] {
  const maior = Math.max(0, ...valores);
  if (maior <= 0) return valores.map(() => 0);
  return valores.map((v) => Math.max(0, v) / maior);
}

function poligono(pontos: Array<[number, number]>): string {
  return pontos.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

// Gráfico radar dos atributos (proposta D, F14.2): mostra a forma do
// personagem. O maior atributo encosta na borda; os quadros dão o número.
export function RadarAtributos({ pontos }: { pontos: readonly PontoRadar[] }) {
  const n = pontos.length;
  if (n < 3) return null;
  const fracoes = fracoesRadar(pontos.map((p) => p.valor));
  const maiores = pontos.filter((_, i) => fracoes[i] === 1 && pontos[i].valor > 0).map((p) => p.codigo);
  const descricao =
    maiores.length > 0
      ? `Gráfico radar dos ${n} atributos; ${maiores.join(' e ')} ${maiores.length > 1 ? 'são os mais altos' : 'é o mais alto'}.`
      : `Gráfico radar dos ${n} atributos, todos em zero.`;

  return (
    <svg className="radar-atributos" viewBox="0 0 340 310" role="img" aria-label={descricao}>
      <g className="radar-atributos__grade">
        {ANEIS.map((f) => (
          <polygon key={f} points={poligono(pontos.map((_, i) => pontoNoEixo(i, n, f)))} />
        ))}
        {pontos.map((p, i) => {
          const [x, y] = pontoNoEixo(i, n, 1);
          return <line key={p.codigo} x1={CENTRO_X} y1={CENTRO_Y} x2={x} y2={y} />;
        })}
      </g>
      <polygon
        className="radar-atributos__forma"
        points={poligono(pontos.map((_, i) => pontoNoEixo(i, n, fracoes[i])))}
      />
      {pontos.map((p, i) => {
        const [x, y] = pontoNoEixo(i, n, fracoes[i]);
        const r = p.principal ? 7 : 5.5;
        return (
          <polygon
            key={p.codigo}
            className="radar-atributos__ponto"
            points={poligono([[x, y - r], [x + r, y], [x, y + r], [x - r, y]])}
          />
        );
      })}
      {pontos.map((p, i) => {
        const [x, y] = pontoNoEixo(i, n, RAIO_ROTULO / RAIO);
        return (
          <text
            key={p.codigo}
            className={`radar-atributos__rotulo${p.principal ? ' radar-atributos__rotulo--principal' : ''}`}
            x={x}
            y={y + 5}
            textAnchor="middle"
          >
            {p.codigo}
          </text>
        );
      })}
    </svg>
  );
}
