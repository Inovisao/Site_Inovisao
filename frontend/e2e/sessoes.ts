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

/**
 * Abre a trilha e, nela, a aba pedida.
 *
 * A trilha deixou de ser uma rolagem única: competências e exercícios vivem na
 * aba do módulo, e cursos e aulas na sua. Sem abrir a aba, o teste procura na
 * tela conteúdo que nem foi montado.
 *
 * `conteudo` existe para os casos em que o teste não sabe de que módulo é o
 * exercício que ele criou: percorre as abas até achar quem o contém.
 */
export async function abrirAbaDaTrilha(
  page: import('@playwright/test').Page,
  alvo: { aba?: RegExp; conteudo?: RegExp },
) {
  await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
  const abas = page.getByRole('tab');
  await abas.first().waitFor();

  if (alvo.aba) {
    await abas.filter({ hasText: alvo.aba }).first().click();
    return;
  }

  const quantas = await abas.count();
  for (let i = 0; i < quantas; i += 1) {
    await abas.nth(i).click();
    try {
      // Esperar é o ponto: a trilha chega do servidor, e perguntar "está
      // visível agora?" logo depois do clique reprova a aba certa por um
      // décimo de segundo e segue procurando na errada.
      await page.getByText(alvo.conteudo!).first().waitFor({ state: 'visible', timeout: 2500 });
      return;
    } catch {
      // esta aba não é; segue para a próxima
    }
  }
  throw new Error(`nenhuma aba da trilha mostra ${alvo.conteudo}`);
}
