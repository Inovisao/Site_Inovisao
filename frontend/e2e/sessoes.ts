/*
 * Onde ficam as sessões gravadas pelo setup (fixtures.setup.ts).
 *
 * Arquivo à parte porque o Playwright não deixa um teste importar outro: as
 * duas pontas — quem grava e quem usa — apontam para os mesmos caminhos daqui.
 */
export const SESSOES = {
  integrante: 'e2e/.auth/integrante.json',
  coordenador: 'e2e/.auth/coordenador.json',
  host: 'e2e/.auth/host.json',
} as const;
