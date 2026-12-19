import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  // Os E2E compartilham o mesmo usuário/PC e o mesmo banco local: serial evita
  // corrida na criação de PC (um ativo por jogador) e nas limpezas por nome.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run build -- --mode e2e && npm run preview -- --port 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});
