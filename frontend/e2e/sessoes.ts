import { readFileSync } from 'node:fs';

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

/**
 * Token de uma sessão já gravada.
 *
 * Entrar de novo em cada teste esbarra no limite de tentativas do Strapi (429
 * depois de algumas seguidas) e derruba a suíte por um motivo que não é o do
 * teste. O setup já entrou uma vez por persona: aqui o token é lido de lá.
 */
export function tokenDe(persona: keyof typeof SESSOES): string {
  // Lido em tempo de execução: o arquivo é escrito pelo setup, não existe antes.
  const gravado = JSON.parse(readFileSync(SESSOES[persona], 'utf8')) as {
    origins: Array<{ localStorage: Array<{ name: string; value: string }> }>;
  };
  const sessao = gravado.origins[0]?.localStorage.find((item) => item.name === 'inovisao.session');
  if (!sessao) throw new Error(`sessão de ${persona} não tem token gravado`);
  return (JSON.parse(sessao.value) as { jwt: string }).jwt;
}

export const comToken = (persona: keyof typeof SESSOES) => ({
  headers: { Authorization: `Bearer ${tokenDe(persona)}` },
});
