// Espada de gelo imperial: exemplo de peça comprida, com imagem de referência.
// Uso, na raiz do repositório: node .claude/skills/icone-item-pixel/exemplos/espada-gelo.mjs [pasta]
// As medidas de `espada()` estão em pixels da imagem de referência (espada em pé, ponta para baixo):
// u = distância do eixo, v = altura.
import { tmpdir } from 'node:os';
import { RAMPAS, clamp, criarIcone, hex, linha, noise, quadro } from '../scripts/motor.mjs';

// a espada é toda de gelo: geada fosca na guarda e no pomo, gelo profundo no punho
const { gelo: GELO, geada: GEADA, geloFundo: PUNHO, fundoGelo: FUNDO } = RAMPAS;
const icone = criarIcone(160), { n: N } = icone;
const { ref, tela } = quadro({ escala: 3.72, origem: [0, 409], angulo: 225 });

// ---------- Peça ----------
// lascas da borda: [u, v, meia largura, meia altura]
const LASCAS = [[41, 335, 9, 7], [41, 452, 10, 8], [41, 628, 9, 7], [-41, 362, 9, 9], [-41, 440, 10, 8], [-41, 560, 7, 6], [-34, 716, 10, 7]];

function espada(x, y) {
  const [u, v] = ref(x, y), a = Math.abs(u), luz = u > 0 ? 1 : -1;
  // pomo: barra com ganchos e botão
  if (v < 48 && v >= 40 && a < 8) return [GEADA, 4];
  if (v >= 48 && v < 59 && a < 24) return [GEADA, v < 53 ? 4.2 : luz > 0 ? 3 : 2];
  if (v >= 59 && v < 67 && a > 15 && a < 24) return [GEADA, luz > 0 ? 3 : 1.4];
  // guarda: asas em V com ponta longa sobre a lâmina; sulcos escuros separam as peças
  const asa = v < 246 ? 50 - Math.max(0, v - 212) * 0.95 : 17.7 * (1 - (v - 246) / 66);
  if (v >= 212 && v < 312 && a < asa) {
    if (a < 3) return [GEADA, 5];
    if (v < 217) return [GEADA, 4];
    if (v > 232 && asa - a < 3.8) return [GEADA, 0]; // recorta a ponta contra a lâmina
    const nucleo = 23 * (1 - (v - 217) / 80), sulco = a - nucleo;
    if (sulco > 0 && sulco < 4) return [GEADA, luz > 0 ? 1 : 0];
    if (sulco <= 0) return [GEADA, luz > 0 ? 3 : 2];
    return [GEADA, luz > 0 ? 4 : 2];
  }
  if (v >= 203 && v < 233 && a > 61 && a < 75) return [GEADA, v < 211 ? 5 : luz > 0 ? 3 : 2];
  if (v >= 210 && v < 227 && a <= 61) return [GEADA, v < 216 ? 4 : v < 221 ? 3 : 1];
  // colar: degrau e cone facetado
  if (v >= 204 && v < 212 && a < 34) return [GEADA, v < 207 ? (luz > 0 ? 4 : 3) : 0];
  if (v >= 172 && v < 204 && a < 8 + (v - 172) * 0.42) return [GEADA, a < 3 ? 5 : luz > 0 ? 3 : 1];
  // punho facetado
  if (v >= 58 && v < 180 && a < 10.5) {
    const risco = noise(u / 3, v / 14, 9) > 0.66 ? 1 : 0; // veio do gelo
    return [PUNHO, (u > 5 ? 4 : u > 0 ? 3 : u > -5 ? 2 : 1) - risco];
  }
  // lâmina
  if (v >= 222 && v <= 778) {
    const larg = v < 242 ? 53 - (v - 222) * 0.6 : v < 697 ? 41 : 41 * (1 - (v - 697) / 81);
    if (a > larg) return null;
    for (const [lu, lv, lw, lh] of LASCAS) {
      const d = Math.abs(u - lu) / lw + Math.abs(v - lv) / lh;
      if (d < 1 && Math.abs(lu) > 38) return null;
      if (d < 1.75) return [GELO, 7];
    }
    const veio = (noise(u / 5, v / 46, 3) - 0.5) * 1.5;
    const claridade = 0.9 * (1 - clamp((v - 230) / 330, 0, 1)); // o frio irradia da guarda
    if (v > 697) { // ponta em bisel com divisa interna
      const k = a / 41 + (v - 697) / 81, dentro = a / 27 + (v - 697) / 45;
      if (dentro < 0.5) return [GELO, luz > 0 ? 3 : 2];
      if (dentro < 1) return [GELO, luz > 0 ? 1.7 : 0.8];
      if (dentro < 1.17) return [GELO, luz > 0 ? 7 : 5];
      return [GELO, (luz > 0 ? (k > 0.9 ? 7 : 5.5) : (k > 0.9 ? 4.8 : 3.1)) + veio * 0.4];
    }
    if (u > 36) return [GELO, 7];
    if (u > 26) return [GELO, 5.5 + veio * 0.7];
    if (u > 22) return [GELO, 3.4];
    if (u > 12) return [GELO, 1.6 + claridade + veio];
    if (u > 4) return [GELO, 4.9 + veio * 0.8];
    if (u > -2) return [GELO, 7];
    if (u > -8) return [GELO, 3.6 + veio * 0.5];
    if (u > -24) return [GELO, 0.9 + claridade + veio];
    if (u > -28) return [GELO, 4.8];
    if (u > -37) return [GELO, 2.8 + veio * 0.7];
    return [GELO, 4.3];
  }
  return null;
}
icone.definirPeca(espada);

// ---------- Fundo ----------
// selo imperial: anel e floco de seis pontas, discreto, atrás da peça
const selo = new Map(), marca = (x, y) => selo.set(y * N + x, 1.3);
icone.cada((x, y) => {
  const r = Math.hypot(x - 79.5, y - 79.5);
  if (Math.abs(r - 57) < 0.9 || Math.abs(r - 51) < 0.5) marca(x, y);
});
for (let k = 0; k < 6; k++) {
  const g = Math.PI / 2 + k * Math.PI / 3, P = (r, d = 0) => [79.5 + Math.cos(g + d) * r, 79.5 - Math.sin(g + d) * r];
  linha(...P(6), ...P(50), marca);
  for (const [r0, r1, d] of [[20, 29, 0.3], [31, 42, 0.26], [41, 48, 0.13]]) for (const s of [1, -1]) linha(...P(r0), ...P(r1, d * s), marca);
  for (let t = -3; t <= 3; t++) for (let s = -3; s <= 3; s++) if (Math.abs(t) + Math.abs(s) <= 3) { const [a, b] = P(57); marca(Math.round(a) + t, Math.round(b) + s); }
}
icone.fundo(FUNDO, { marcas: selo });

// cristais nos dois cantos que a espada deixa livres, de trás para a frente
[
  [40, -8, -80, 30, 5, -1], [-8, 46, -8, 30, 5, -1], [22, -8, -66, 44, 8, -0.7], [-8, 24, -22, 42, 8, -0.7], [-4, -4, -45, 46, 10, -0.2],
  [168, 100, 172, 28, 5, -1], [104, 168, 98, 32, 5, -1], [168, 118, 160, 42, 8, -0.7], [122, 168, 110, 46, 8, -0.7], [168, 142, 148, 48, 10, -0.2], [144, 168, 122, 46, 10, 0], [166, 166, 135, 36, 10, 0.4],
].forEach(c => icone.prisma(FUNDO, ...c));

// ---------- Peça sobre o fundo ----------
// a espada toda emite frio; o cabo brilha um tom abaixo, para a lâmina continuar em destaque
icone.pintarPeca({
  contorno: hex('#040a20'),
  halo: (x, y) => ref(x, y)[1] > 225 ? { perto: GELO[3], longe: GELO[2] } : { perto: GELO[2], longe: GELO[1] },
});
// trincas claras dentro do gelo
for (const pts of [[[-16, 300], [-8, 330], [-18, 352], [-12, 380]], [[17, 400], [12, 425], [19, 446], [14, 470]], [[-20, 520], [-10, 548], [-17, 575]], [[18, 560], [13, 590], [19, 612]]])
  for (let i = 1; i < pts.length; i++) linha(...tela(...pts[i - 1]), ...tela(...pts[i]), (x, y) => icone.put(x, y, GELO[5]));

// ---------- Efeitos ----------
icone.particulas(48, [GELO[4], GELO[6], GELO[3]]);
icone.lampejo(134, 14, 6, [GELO[4], GELO[6], GELO[7]]);
icone.lampejo(82, 61, 4, [GELO[4], GELO[6], GELO[7]]);

icone.exportar(process.argv[2] ?? tmpdir(), 'espada-gelo-imperial');
