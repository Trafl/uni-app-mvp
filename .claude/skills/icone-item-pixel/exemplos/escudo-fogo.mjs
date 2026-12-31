// Escudo redondo de fogo: exemplo de peça redonda, de frente e sem imagem de referência.
// Uso: node <pasta da skill>/exemplos/escudo-fogo.mjs <pasta de saída>
import { tmpdir } from 'node:os';
import { RAMPAS, criarIcone, dentro, hex, noise } from '../scripts/motor.mjs';

const { ouro: OURO, madeira: MADEIRA, ferro: FERRO, fogo: FOGO, fundoFogo: FUNDO } = RAMPAS;
const icone = criarIcone(160), { n: N } = icone;
const C = 79.5, R = 60, RI = 48;

// ---------- Peça ----------
const luzDe = (dx, dy) => { const r = Math.hypot(dx, dy) || 1; return (-dx * 0.6 - dy * 0.8) / r; }; // 1 = voltado para a luz
const REBITES = Array.from({ length: 8 }, (_, k) => { const g = (k + 0.5) * Math.PI / 4; return [C + Math.cos(g) * 53.5, C + Math.sin(g) * 53.5]; });
const JUNTAS = [-32, -19, -6.5, 6.5, 19, 32], TONS = [2.7, 3.3, 2.6, 3.3, 2.7, 3, 2.3];

function escudo(x, y) {
  const dx = x - C, dy = y - C, r = Math.hypot(dx, dy), l = luzDe(dx, dy);
  if (r > R) return null;
  // borda de ferro: aresta, face externa, face interna e sulco
  if (r > RI) {
    for (const [a, b] of REBITES) {
      const d = Math.hypot(x - a, y - b);
      if (d < 2.9) return [FERRO, (x - a) + (y - b) < -1.4 ? 5 : (x - a) + (y - b) > 1.6 ? 2 : 4];
      if (d < 4.1) return [FERRO, 0];
    }
    if (r > R - 2) return [FERRO, l > 0.35 ? 5 : l > -0.3 ? 3 : 1];
    if (r > 51.5) return [FERRO, l > 0.6 ? 4 : l > -0.1 ? 3 : l > -0.7 ? 2 : 1];
    if (r > 49.5) return [FERRO, l > 0.3 ? 1 : l > -0.5 ? 3 : 4];
    return [FERRO, 0];
  }
  // sol: disco abaulado, anel de sulco e 16 raios facetados
  if (r < 14) {
    if (r > 12) return [OURO, l > 0.2 ? 5 : l > -0.5 ? 3 : 2];
    if (r > 10.4) return [OURO, 1];
    const n = -(dx * 0.6 + dy * 0.8) / 10.4;
    return [OURO, n > 0.5 ? 5 : n > -0.05 ? 4 : n > -0.55 ? 3 : 2];
  }
  if (r < 15.4) return [OURO, 0];
  const g = Math.atan2(dy, dx), k = Math.round(g / (Math.PI / 8)), longo = k % 2 === 0;
  const dg = g - k * Math.PI / 8, fim = longo ? 39 : 28, lado = r * Math.sin(dg), comp = r * Math.cos(dg);
  const meia = (longo ? 5.4 : 3.6) * (fim - comp) / (fim - 15);
  if (Math.abs(lado) < meia) {
    const h = k * Math.PI / 8, s = Math.sign(lado) || 1;
    const f = luzDe(-Math.sin(h) * s, Math.cos(h) * s); // normal da faceta
    return [OURO, f > 0 ? (longo ? 5 : 4) : longo ? 2.6 : 2];
  }
  if (Math.abs(lado) < meia + 1.4 && comp < fim + 1.5) return [MADEIRA, 0];
  // tábuas verticais com brasa nas juntas
  if (r > 45.5 && l > 0) return [MADEIRA, 1]; // sombra da borda
  let i = 0; while (i < 6 && dx > JUNTAS[i]) i++;
  for (const j of JUNTAS) {
    const d = dx - j;
    if (Math.abs(d) < 0.8) { const q = noise(j, y / 9, 4); return q > 0.6 ? [FOGO, 4] : q > 0.4 ? [FOGO, 2] : [MADEIRA, 0]; }
    if (d > 0 && d < 1.9) return [MADEIRA, 4];
  }
  const veio = noise(x / 2.2, y / 22, 11 + i);
  return [MADEIRA, Math.round(TONS[i] + (dx + dy < -20 ? 0.6 : dx + dy > 35 ? -0.7 : 0)) - (veio > 0.68 ? 1 : 0)];
}
icone.definirPeca(escudo);

// ---------- Fundo ----------
const selo = new Map();
icone.cada((x, y) => {
  const dx = x - C, dy = y - C, r = Math.hypot(dx, dy), g = Math.atan2(dy, dx) / (Math.PI / 12), d = Math.abs(g - Math.round(g));
  if (Math.abs(r - 68) < 1 && d < 0.36) selo.set(y * N + x, 1.3); // anel partido
  if (r > 71 && r < 84 && d * r * 0.26 < 2.6 * (84 - r) / 13) selo.set(y * N + x, 1.1);
});
icone.fundo(FUNDO, { marcas: selo, claro: 5.8, queda: 4.4 });
// rocha rachada nos cantos de cima: blocos facetados com brasa nas fendas (espelhados, mais escuros à direita)
const ROCHAS = [ // [polígono, tom]
  [[[0, 0], [30, 0], [24, 13], [13, 16], [0, 10]], 3], [[[31, 0], [52, 0], [45, 8], [27, 12]], 2],
  [[[0, 12], [12, 18], [15, 31], [7, 39], [0, 36]], 2], [[[0, 38], [7, 41], [9, 52], [0, 62]], 1], [[[14, 18], [24, 15], [25, 22], [17, 28]], 3],
];
const naRocha = (x, y) => ROCHAS.find(([p]) => dentro(x + 0.5, y + 0.5, p));
for (const lado of [0, 1]) icone.cada((x, y) => {
  if (x > 60 || y > 66) return;
  const r = naRocha(x, y), X = lado ? N - 1 - x : x;
  if (r) {
    const claro = naRocha(x, y - 1) !== r || naRocha(lado ? x + 1 : x - 1, y) !== r, escuro = naRocha(x, y + 2) !== r;
    icone.put(X, y, FUNDO[Math.max(1, r[1] - lado + (claro ? 2 : escuro ? -1 : 0))]);
  } else if (naRocha(x - 1, y) && naRocha(x + 2, y) || naRocha(x, y - 1) && naRocha(x, y + 2)) icone.put(X, y, FOGO[noise(x / 6, y / 6, 2) > 0.5 ? 2 : 1]);
  else if (naRocha(x - 1, y) || naRocha(x, y - 1)) icone.put(X, y, FUNDO[0]);
});
// línguas de fogo subindo dos cantos de baixo: [x da base, altura, meia largura, curva]
const LINGUAS = [[4, 78, 11, 5], [155, 72, 11, -5], [20, 52, 12, -6], [140, 56, 12, 6], [36, 32, 11, 5], [124, 30, 11, -5], [8, 38, 12, 3], [151, 36, 12, -3]];
for (const l of LINGUAS) icone.chama(FOGO, ...l);

// ---------- Peça sobre o fundo ----------
icone.pintarPeca({ contorno: hex('#0c0409'), halo: () => ({ perto: FOGO[2], longe: FOGO[0] }) });
icone.particulas(46, [FOGO[2], FOGO[4], FOGO[1]]);
icone.lampejo(39, 40, 5, [FERRO[4], FERRO[5], hex('#fff6c0')]);
icone.exportar(process.argv[2] ?? tmpdir(), 'escudo-fogo');
