#!/usr/bin/env node
/* Ajusta uma cena de fundo feita em IA e a põe no app (F16.7).

   Uso, na pasta do projeto:
     node design/fundos/ajusta_cena.mjs <imagem> <cena> <era> <peça> [--saida pasta] [--previa pasta]

   cena: itens, armazem, conhecimentos, chat, relacoes, anotacoes, personagens, lore
   era:  medieval, cosmico
   peça: topo (200 × 64 pixels de arte), canto (80 × 56)

   O que faz: tira o fundo liso, recorta o desenho, reduz para a grade de pixel,
   troca cada cor pela mais próxima da paleta do app, esfuma as bordas em
   pontilhado e grava <cena>-<era>-<peça>.webp em src/ui/cenas/. Com --previa,
   grava também um PNG ampliado, sobre a cor de fundo do app.

   Usa o Chromium do Playwright, que o projeto já tem para os testes: nada a instalar.
   O pedido para a IA está em playbook-fundos.md, nesta pasta. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CENAS = ['itens', 'armazem', 'conhecimentos', 'chat', 'relacoes', 'anotacoes', 'personagens', 'lore'];
const ERAS = ['medieval', 'cosmico'];
const PECAS = { topo: { largura: 200, altura: 64 }, canto: { largura: 80, altura: 56 } };
const LIMITE_BYTES = 60 * 1024;
const TIPOS = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

const FUNDO = '#0C0A1D';
// As cores do app (tokens.css) e as das artes já aprovadas (design/modelos/gera_arte.py e gera_ceu.py).
const PALETA = [
  '#120E2A', '#161233', '#1C1248', '#211A46', '#2A1F55', '#3B2C7A', '#5A3FC2', '#8B6CFF', '#C4B5FF', '#E6DDFF',
  '#4E2606', '#B8560F', '#F5A623', '#FFD27A', '#FFE7A8', '#FFF6D8',
  '#12265C', '#1F3A85', '#4A78D6', '#74A8FF', '#DCE9FF',
  '#0E3A4A', '#1B7F8C', '#3CC6C9', '#A8F0EA',
  '#4A0E1E', '#A62443', '#E5486B', '#FF9FB3',
  '#0E3A1E', '#3F9A55', '#7BD389',
  '#2B1408', '#5E2F10', '#8A4B1F', '#C27A3A',
  '#2A2440', '#4A3F6B', '#B7AED6', '#F4F0FF', '#FFFFFF',
];

function sair(mensagem) {
  console.error(mensagem);
  process.exit(1);
}

const args = process.argv.slice(2);
function opcao(nome) {
  const i = args.indexOf(nome);
  if (i < 0) return null;
  const [, valor] = args.splice(i, 2);
  return valor ?? sair(`Falta a pasta depois de ${nome}.`);
}
const saida = opcao('--saida') ?? join(RAIZ, 'src', 'ui', 'cenas');
const previa = opcao('--previa');
const [entrada, cena, era, peca] = args;
if (!peca) sair('Uso: node design/fundos/ajusta_cena.mjs <imagem> <cena> <era> <topo|canto> [--saida pasta] [--previa pasta]');
if (!existsSync(entrada)) sair(`Não achei a imagem ${entrada}.`);
const tipo = TIPOS[extname(entrada).toLowerCase()] ?? sair('A imagem precisa ser PNG, JPG ou WebP.');
if (!CENAS.includes(cena)) sair(`Cena desconhecida: ${cena}. Use uma destas: ${CENAS.join(', ')}.`);
if (!ERAS.includes(era)) sair(`Era desconhecida: ${era}. Use ${ERAS.join(' ou ')}.`);
if (!PECAS[peca]) sair(`Peça desconhecida: ${peca}. Use topo ou canto.`);

// Roda dentro do navegador: lê a imagem num canvas e devolve o WebP e a prévia.
async function ajustar({ url, paleta, corFundo, peca, largura, altura }) {
  const imagem = new Image();
  imagem.src = url;
  await imagem.decode();
  const L = imagem.naturalWidth;
  const A = imagem.naturalHeight;
  const tela = (l, a) => Object.assign(document.createElement('canvas'), { width: l, height: a });
  const origem = tela(L, A).getContext('2d', { willReadFrequently: true });
  origem.drawImage(imagem, 0, 0);
  const px = origem.getImageData(0, 0, L, A).data;

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // Oklab: distância entre cores parecida com a que o olho vê.
  const linear = Float64Array.from({ length: 256 }, (_, v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const oklab = (r, g, b) => {
    const [R, G, B] = [linear[r], linear[g], linear[b]];
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  };
  const longe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // O fundo é a cor mais comum na borda da imagem; o playbook pede a do app.
  const naBorda = new Map();
  for (let i = 0; i < L * A; i += 1) {
    const x = i % L;
    const y = (i - x) / L;
    if (x > 2 && x < L - 3 && y > 2 && y < A - 3) continue;
    const c = px[i * 4 + 3] < 128 ? 'vazio' : [0, 1, 2].map((k) => px[i * 4 + k] >> 3).join();
    naBorda.set(c, (naBorda.get(c) ?? 0) + 1);
  }
  const maisComum = [...naBorda].sort((a, b) => b[1] - a[1])[0][0];
  const doApp = oklab(...hex(corFundo));
  const daImagem = maisComum === 'vazio' ? doApp : oklab(...maisComum.split(',').map((v) => v * 8 + 4));

  // Cada pixel vira o número da cor na paleta; -1 é fundo.
  const cores = paleta.map((h) => oklab(...hex(h)));
  const lembrado = new Map();
  const indice = new Int16Array(L * A);
  for (let i = 0; i < L * A; i += 1) {
    const [r, g, b, a] = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2], px[i * 4 + 3]];
    if (a < 128) {
      indice[i] = -1;
      continue;
    }
    const chave = (r << 16) | (g << 8) | b;
    let n = lembrado.get(chave);
    if (n === undefined) {
      const cor = oklab(r, g, b);
      n = -1;
      if (longe(cor, daImagem) > 0.05 && longe(cor, doApp) > 0.035) {
        let menor = Infinity;
        cores.forEach((c, k) => {
          const d = longe(cor, c);
          if (d < menor) [menor, n] = [d, k];
        });
      }
      lembrado.set(chave, n);
    }
    indice[i] = n;
  }

  // Recorte do desenho. Linha ou coluna quase vazia (estrela solta, sujeira) não conta.
  const colunas = new Int32Array(L);
  const linhas = new Int32Array(A);
  for (let i = 0; i < L * A; i += 1) {
    if (indice[i] < 0) continue;
    colunas[i % L] += 1;
    linhas[Math.floor(i / L)] += 1;
  }
  const x0 = colunas.findIndex((n) => n > A * 0.01);
  const x1 = colunas.findLastIndex((n) => n > A * 0.01) + 1;
  const y0 = linhas.findIndex((n) => n > L * 0.01);
  const y1 = linhas.findLastIndex((n) => n > L * 0.01) + 1;
  if (x0 < 0 || y0 < 0) throw new Error('A imagem parece ser só fundo: não achei o desenho.');

  // Cabe inteiro na peça: encostado à direita na faixa, no meio no canto, sempre no chão.
  const escala = Math.max((x1 - x0) / largura, (y1 - y0) / altura);
  const l = Math.min(largura, Math.round((x1 - x0) / escala));
  const a = Math.min(altura, Math.round((y1 - y0) / escala));
  const dx = peca === 'topo' ? largura - l : Math.round((largura - l) / 2);
  const dy = altura - a;

  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const final = tela(largura, altura);
  const ctx = final.getContext('2d');
  const usadas = new Set();
  for (let y = 0; y < a; y += 1) {
    for (let x = 0; x < l; x += 1) {
      // A cor mais votada no quadrado que vira este pixel: borda nítida, sem cor nova.
      const votos = new Map();
      const xa = Math.floor(x0 + (x * (x1 - x0)) / l);
      const xb = Math.max(xa + 1, Math.floor(x0 + ((x + 1) * (x1 - x0)) / l));
      const ya = Math.floor(y0 + (y * (y1 - y0)) / a);
      const yb = Math.max(ya + 1, Math.floor(y0 + ((y + 1) * (y1 - y0)) / a));
      for (let v = ya; v < yb; v += 1) {
        for (let u = xa; u < xb; u += 1) votos.set(indice[v * L + u], (votos.get(indice[v * L + u]) ?? 0) + 1);
      }
      const n = [...votos].sort((p, q) => q[1] - p[1])[0][0];
      if (n < 0) continue;
      // Bordas em pontilhado, só onde a imagem original foi cortada pelo quadro.
      const perto = Math.min(
        x0 <= 2 ? (x + 0.5) / 16 : 1,
        x1 >= L - 2 && peca === 'canto' ? (l - x - 0.5) / 16 : 1,
        y0 <= 2 ? (y + 0.5) / 10 : 1,
      );
      if (perto < (BAYER[y % 4][x % 4] + 0.5) / 16) continue;
      ctx.fillStyle = paleta[n];
      ctx.fillRect(dx + x, dy + y, 1, 1);
      usadas.add(n);
    }
  }

  const ampliada = tela(largura * 4, altura * 4);
  const ctxAmpliada = ampliada.getContext('2d');
  ctxAmpliada.imageSmoothingEnabled = false;
  ctxAmpliada.fillStyle = corFundo;
  ctxAmpliada.fillRect(0, 0, ampliada.width, ampliada.height);
  ctxAmpliada.drawImage(final, 0, 0, ampliada.width, ampliada.height);
  return {
    // Qualidade 1 no Chromium é WebP sem perda: as cores saem exatas.
    webp: final.toDataURL('image/webp', 1),
    previa: ampliada.toDataURL('image/png'),
    cores: usadas.size,
    fundoDiferente: longe(daImagem, doApp) > 0.06,
    tamanho: `${l} × ${a}`,
  };
}

const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage();
  const { largura, altura } = PECAS[peca];
  const url = `data:${tipo};base64,${readFileSync(entrada).toString('base64')}`;
  const r = await pagina.evaluate(ajustar, { url, paleta: PALETA, corFundo: FUNDO, peca, largura, altura });
  const bytes = Buffer.from(r.webp.split(',')[1], 'base64');
  if (bytes.length > LIMITE_BYTES) sair(`A cena ficou com ${(bytes.length / 1024).toFixed(1)} KB, e o limite é 60 KB.`);
  mkdirSync(saida, { recursive: true });
  const nome = `${cena}-${era}-${peca}`;
  writeFileSync(join(saida, `${nome}.webp`), bytes);
  if (previa) {
    mkdirSync(previa, { recursive: true });
    writeFileSync(join(previa, `${nome}.png`), Buffer.from(r.previa.split(',')[1], 'base64'));
  }
  if (r.fundoDiferente) console.warn(`Aviso: o fundo da imagem não é ${FUNDO}. Confira se sobrou mancha em volta do desenho.`);
  console.log(`${nome}.webp: desenho de ${r.tamanho} pixels, ${r.cores} cores, ${(bytes.length / 1024).toFixed(1)} KB.`);
} catch (erro) {
  console.error(erro.message.split('\n')[0]);
  process.exitCode = 1;
} finally {
  await navegador.close();
}
