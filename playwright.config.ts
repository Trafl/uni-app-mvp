import { defineConfig, devices, type Project } from '@playwright/test';

// Matriz de navegadores da spec 13 (F12.4): `npm run test:e2e:navegadores`
// roda os fluxos completos da F12.3 no Edge instalado, no Firefox, no WebKit
// (motor do Safari) e no Chrome do Android emulado. Sem pedir esses projetos,
// só o Chromium roda a suíte inteira, como antes. A escolha vira variável de
// ambiente para os processos de teste lerem a mesma lista de projetos.
const FLUXOS_F12_3 = [
  'login.spec.ts',
  'criacaoFicha.spec.ts',
  'uploadInvalido.spec.ts',
  'loreImagem.spec.ts',
  'loreLiberacao.spec.ts',
  'liberacaoPc.spec.ts',
  'ficha.spec.ts',
  'chat.spec.ts',
];

const NOMES_MATRIZ = ['edge', 'firefox', 'webkit', 'android'];
if (process.argv.some((arg) => NOMES_MATRIZ.some((nome) => arg === `--project=${nome}`))) {
  process.env.NAVEGADORES = 'todos';
}

const matriz: Project[] = [
  { name: 'edge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
  { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  { name: 'android', use: { ...devices['Pixel 7'] } },
].map((projeto) => ({ ...projeto, testMatch: FLUXOS_F12_3 }));

export default defineConfig({
  testDir: 'tests/e2e',
  // Os E2E compartilham o mesmo usuário/PC e o mesmo banco local: serial evita
  // corrida na criação de PC (um ativo por jogador) e nas limpezas por nome.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: { baseURL: 'http://localhost:4173' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(process.env.NAVEGADORES === 'todos' ? matriz : []),
  ],
  webServer: {
    command: 'npm run build -- --mode e2e && npm run preview -- --port 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});
