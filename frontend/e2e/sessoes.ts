/*
 * Onde ficam as sessões gravadas pelo setup (fixtures.setup.ts).
 *
 * Arquivo à parte porque o Playwright não deixa um teste importar outro: as
 * duas pontas — quem grava e quem usa — apontam para os mesmos caminhos daqui.
 */
export const SESSOES = {
  // Conta candidata com cadastro enviado e ainda pendente (dados de demonstração).
  candidata: 'e2e/.auth/candidata.json',
  integrante: 'e2e/.auth/integrante.json',
  coordenador: 'e2e/.auth/coordenador.json',
  host: 'e2e/.auth/host.json',
} as const;
