import { defineConfig, devices } from '@playwright/test';

/**
 * Testes de ponta a ponta: o site e o portal rodando de verdade, contra um
 * Strapi de verdade.
 *
 * Os dados vêm do seed de desenvolvimento (backend/src/utils/devSeed.ts), que
 * cria as contas de demonstração e os cadastros de exemplo. O script
 * `npm run e2e` sobe backend e frontend; no CI, o workflow faz isso antes.
 */

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:4330';

export default defineConfig({
  testDir: './e2e',
  // Uma falha intermitente no CI é falha: nada de mascarar com repetição infinita.
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: BASE_URL,
    locale: 'pt-BR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // Cria publicações e etapas de trilha antes de tudo: sem conteúdo, um teste
    // de lista não prova nada.
    { name: 'fixtures', testMatch: /fixtures\.setup\.ts/ },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, dependencies: ['fixtures'] },
  ],
});
