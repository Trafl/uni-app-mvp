// Motor dos ícones de item em pixel art. Só Node, sem dependências.
// Cada pixel recebe uma cor inteira de uma rampa: nada de anti-aliasing nem transparência.
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------- Cores ----------
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Rampa de cor, do mais escuro ao mais claro. */
export const rampa = (...cores) => cores.map(hex);
export const RAMPAS = {
  // materiais
  gelo: rampa('#081538', '#0e2c64', '#174f97', '#2479c4', '#43a9e6', '#84d6f7', '#c2f2fe', '#f6ffff'),
  geada: rampa('#0b2350', '#235c9c', '#4f9bd0', '#8fcdec', '#cdf0fc', '#ffffff'), // gelo fosco, para separar partes do mesmo gelo
  geloFundo: rampa('#06102e', '#0f2f6b', '#1c5aa6', '#3590d2', '#7accf2', '#d8f7ff'),
  ouro: rampa('#2a1410', '#5e3314', '#98611d', '#d09832', '#f5d064', '#fff6c0'),
  aco: rampa('#0c1230', '#1f2b50', '#3b4f7c', '#6b86b2', '#abc6e2', '#eaf7ff'),
  madeira: rampa('#260c12', '#44181a', '#6b2a1c', '#934221', '#b9632c', '#dc8e42'),
  ferro: rampa('#14101f', '#2b2638', '#4a4557', '#736e7e', '#a9a4ab', '#efe6da'),
  fogo: rampa('#5a0f14', '#96200f', '#d2430f', '#f47a17', '#ffb52e', '#ffe978'),
  // fundos: as quatro primeiras são quase pretas, para a peça saltar
  fundoGelo: rampa('#040716', '#070e26', '#0a1738', '#0f234e', '#153468', '#1e4a85', '#2c66a3', '#4488bf'),
  fundoFogo: rampa('#080308', '#12050c', '#1e0810', '#320c14', '#4d1216', '#701c18', '#982d1a', '#c64a1e'),
};

// ---------- Matemática ----------
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Sorteio fixo em [0, 1): o mesmo script gera sempre a mesma imagem. */
export const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Ruído suave em [0, 1]. Divida x e y por escalas diferentes para esticar em veios. */
export const noise = (x, y, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
/** Chama f(x, y) em cada pixel do segmento. */
export const linha = (x0, y0, x1, y1, f) => {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) f(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n));
};
/** O ponto está dentro do polígono [[x, y], ...]? */
export const dentro = (x, y, pts) => {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r;
  }
  return r;
};
/**
 * Liga a grade às medidas da imagem de referência, para desenhar com os números lidos nela.
 * escala: pixels da referência por pixel do ícone. origem: ponto [u, v] da referência que cai no
 * centro. angulo: giro da peça em graus, no sentido horário (225 põe a ponta de baixo no alto à direita).
 */
export function quadro({ escala, origem, angulo = 0, centro = [79.5, 79.5] }) {
  const g = angulo * Math.PI / 180, exato = v => +v.toFixed(12); // sem resíduo no eixo da peça
  const c = exato(Math.cos(g)), s = exato(Math.sin(g)), [cx, cy] = centro, [u0, v0] = origem;
  return {
    ref: (x, y) => { const p = x - cx, q = y - cy; return [u0 + (c * p + s * q) * escala, v0 + (c * q - s * p) * escala]; },
    tela: (u, v) => { const p = (u - u0) / escala, q = (v - v0) / escala; return [cx + c * p - s * q, cy + s * p + c * q]; },
  };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
/**
 * Cor da rampa para um tom fracionário. d é o quanto o dithering invade a faixa vizinha:
 * 0 = faixas chapadas, 0.25 na peça, 0.3 no fundo. Acima de 0.5 vira chuvisco.
 */
export const tom = (r, v, x, y, d = 0.25) => r[clamp(Math.round(v + BAYER[(y & 3) * 4 + (x & 3)] * d), 0, r.length - 1)];

// ---------- Ícone ----------
export function criarIcone(n = 160) {
  const img = Array.from({ length: n * n }, () => [0, 0, 0]);
  const na = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
  const put = (x, y, c) => { if (na(x, y)) img[y * n + x] = c; };
  const cada = f => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) f(x, y); };
  let peca = [], dist = new Float32Array(n * n).fill(99);

  const icone = {
    n, put, cada,
    /** Distância até a peça (0 = dentro; 99 = longe). Só é exata até 9 pixels. */
    distancia: (x, y) => na(x, y) ? dist[y * n + x] : 99,

    /** forma(x, y) devolve [rampa, tom] ou null (fora da peça). Chame antes de tudo; não pinta ainda. */
    definirPeca(forma) {
      peca = Array.from({ length: n * n }, (_, i) => forma(i % n, Math.floor(i / n)));
      const tem = (x, y) => na(x, y) && !!peca[y * n + x];
      dist.fill(99);
      cada((x, y) => {
        if (tem(x, y)) { dist[y * n + x] = 0; return; }
        for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++)
          if (tem(x + i, y + j)) dist[y * n + x] = Math.min(dist[y * n + x], Math.hypot(i, j));
      });
    },

    /** Luz central com vinheta. Em peça larga, que cobre o centro, use claro 5.8 e queda 4.4. marcas: Map de y*n+x para o clareamento (um selo discreto usa ~1.3). */
    fundo(cores, { centro = [80, 78], claro = 4.7, queda = 3.9, teto = 5.4, nevoa = 1, marcas = new Map(), dither = 0.3 } = {}) {
      cada((x, y) => {
        const r = Math.hypot(x - centro[0], y - centro[1]) / (n / 2);
        const m = (noise(x / 26, y / 13, 7) - 0.5) * 1.5 + (noise(x / 9, y / 6, 8) - 0.5) * 0.5;
        const v = claro - queda * Math.pow(r, 1.25) + m * nevoa + (marcas.get(y * n + x) ?? 0);
        put(x, y, tom(cores, Math.min(v, teto), x, y, dither));
      });
    },

    /** Prisma facetado com ponta clara (cristal, estilhaço). Para rocha, use polígonos com `dentro`. A base pode ficar fora da tela; o ângulo é anti-horário. */
    prisma(cores, bx, by, graus, comp, larg, base = 0) {
      const ang = graus * Math.PI / 180, dx = Math.cos(ang), dy = -Math.sin(ang);
      let nx = -dy, ny = dx; if (nx + ny > 0) { nx = -nx; ny = -ny; } // w > 0 é o lado da luz
      const ombro = comp - larg * 1.7;
      cada((x, y) => {
        const px = x - bx, py = y - by, t = px * dx + py * dy, w = px * nx + py * ny;
        if (t > comp + 1) return;
        const meia = t < ombro ? larg : larg * (1 - (t - ombro) / (comp - ombro));
        if (Math.abs(w) > meia + 1) return;
        if (Math.abs(w) > meia || t > comp) { put(x, y, cores[0]); return; }
        const quina = larg * 0.25 * (t < ombro ? 1 : Math.max(0, 1 - (t - ombro) / (comp - ombro)));
        let v = t < ombro ? (w > quina ? 4.3 : 2.9) : (w > quina ? 6 : 4);
        if (Math.abs(w - quina) < 0.6) v = t < ombro ? 5 : 7;
        else if (w > 0 && meia - w < 1.1) v = t < ombro ? 6 : 7;
        else if (Math.abs(t - ombro) < 0.6) v += 1;
        if (t < ombro) v -= clamp((ombro - t) / comp, 0, 1) * 1.9; // some na sombra da borda
        put(x, y, tom(cores, clamp(v + base, 1, 7) * (cores.length - 1) / 7, x, y, 0.3));
      });
    },

    /** Língua de fogo que sobe da borda de baixo, em 4 camadas. curva: desvio lateral em pixels (+ ou -). */
    chama(cores, bx, alt, larg, curva) {
      for (const [k, t] of [[1, 0], [0.78, 1], [0.54, 2], [0.3, 3]]) cada((x, y) => {
        const h = (n - y) / (alt * k); if (h > 1) return;
        const eixo = bx + Math.sin((n - y) / alt * Math.PI * 1.4) * curva, m = larg * k * Math.pow(1 - h, 0.8) * (1 + 0.5 * h);
        if (Math.abs(x - eixo) < m) put(x, y, cores[t]);
      });
    },

    /**
     * Pinta a peça sobre o fundo, com contorno fechado e halo em degraus.
     * halo(x, y) devolve { perto, longe } para a parte que emite luz, { perto } para só um fio, ou null.
     */
    pintarPeca({ contorno, halo = () => null, dither = 0.25 }) {
      cada((x, y) => {
        const d = dist[y * n + x];
        if (d === 0) { const [r, t] = peca[y * n + x]; put(x, y, tom(r, t, x, y, dither)); return; }
        if (d < 1.5) { put(x, y, contorno); return; }
        const h = halo(x, y);
        if (!h) return;
        if (d <= 2.3) put(x, y, h.perto);
        else if (h.longe && (d <= 3.7 || (d <= 5.9 && ((x + y) & 1) === 0))) put(x, y, h.longe);
      });
    },

    /** Pontos soltos, nunca sobre a peça. cores: [comum, brilhante, braço da cruz]. */
    particulas(quantas, [comum, brilhante, braco], semente = 5) {
      const livre = (x, y) => na(x, y) && dist[y * n + x] > 2.5;
      for (let i = 0; i < quantas; i++) {
        const x = Math.floor(hash(i, 1, semente) * n), y = Math.floor(hash(i, 2, semente) * n), h = hash(i, 3, semente);
        if (!livre(x, y)) continue;
        put(x, y, h > 0.6 ? brilhante : comum);
        if (h > 0.8) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (livre(x + a, y + b)) put(x + a, y + b, braco);
      }
    },

    /** Lampejo em cruz sobre uma aresta. cores: [ponta, meio, centro]. */
    lampejo(x, y, r, [ponta, meio, centro]) {
      for (let k = -r; k <= r; k++) {
        const c = Math.abs(k) < r * 0.45 ? centro : Math.abs(k) < r * 0.8 ? meio : ponta;
        put(x + k, y, c); put(x, y + k, c);
      }
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(x + a, y + b, meio);
    },

    /** Grava <nome>-<n>.png e <nome>-<8n>.png em pasta, e a folha de prévia fora do projeto. */
    exportar(pasta, nome) {
      mkdirSync(pasta, { recursive: true });
      const salvar = (dir, arq, w, h, cor) => { const p = resolve(join(dir, arq)); writeFileSync(p, png(w, h, cor)); return p; };
      const px = (x, y, k) => img[Math.floor(y / k) * n + Math.floor(x / k)];
      console.log(salvar(pasta, `${nome}-${n}.png`, n, n, (x, y) => px(x, y, 1)));
      console.log(salvar(pasta, `${nome}-${n * 8}.png`, n * 8, n * 8, (x, y) => px(x, y, 8)));

      // prévia: o ícone em 4x e reduzido por média, como o navegador faz
      const M = 10, G = n * 4, tam = [96, 64, 48, 32], W = G + M * 3 + tam[0], H = G + M * 2;
      const folha = Array.from({ length: W * H }, () => [120, 120, 120]);
      for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) folha[(y + M) * W + x + M] = px(x, y, 4);
      let top = M;
      for (const t of tam) {
        for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) {
          const s = [0, 0, 0], q = 8; // 8 x 8 amostras por pixel
          for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) {
            const c = img[Math.floor((y + (j + 0.5) / q) * n / t) * n + Math.floor((x + (i + 0.5) / q) * n / t)];
            for (let k = 0; k < 3; k++) s[k] += c[k];
          }
          folha[(top + y) * W + G + M * 2 + x] = s.map(v => Math.round(v / q / q));
        }
        top += t + M;
      }
      console.log('prévia:', salvar(tmpdir(), `${nome}-previa.png`, W, H, (x, y) => folha[y * W + x]));

      let x0 = n, y0 = n, x1 = -1, y1 = -1;
      cada((x, y) => { if (peca[y * n + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
      const margem = Math.min(x0, y0, n - 1 - x1, n - 1 - y1);
      console.log(`cores: ${new Set(img.map(String)).size} | peça: ${x1 - x0 + 1} x ${y1 - y0 + 1} (${Math.round(Math.max(x1 - x0 + 1, y1 - y0 + 1) / n * 100)}% do quadro) | margem mínima: ${margem}`);
      if (margem < 4) console.log('AVISO: a peça encosta na borda; reduza a escala ou recentre.');
    },
  };
  return icone;
}

// ---------- PNG ----------
const crcT = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const bloco = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
function png(w, h, cor) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(cor(x, y), y * (w * 3 + 1) + 1 + x * 3);
  const cab = Buffer.alloc(13); cab.writeUInt32BE(w, 0); cab.writeUInt32BE(h, 4); cab[8] = 8; cab[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', cab), bloco('IDAT', deflateSync(raw, { level: 9 })), bloco('IEND', Buffer.alloc(0))]);
}
