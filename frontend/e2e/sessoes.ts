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
  /*
   * Prazo explícito em cada passo.
   *
   * Sem ele, um clique espera o elemento ficar clicável até o teste inteiro
   * estourar — e o relatório diz só "tempo esgotado", sem dizer se o painel
   * não abriu, se a aba não apareceu ou se o conteúdo não chegou.
   */
  await page
    .getByRole('navigation', { name: 'Seções do painel' })
    .getByRole('button', { name: /Trilha/ })
    .click({ timeout: 20_000 });
  /*
   * Tira o ponteiro de cima do menu lateral.
   *
   * O menu abre ao passar o mouse e, aberto, vai de 72 px a 272 px por cima do
   * conteúdo. Depois do clique o ponteiro fica onde estava — sobre ele —, e a
   * primeira aba da trilha nasce embaixo. Quem usa mouse move a mão em seguida
   * e o menu recolhe sozinho; o teste precisa fazer o mesmo, senão espera para
   * sempre por um clique que nunca alcança a aba.
   */
  const janela = page.viewportSize();
  await page.mouse.move(janela ? janela.width - 40 : 1200, janela ? janela.height / 2 : 360);

  const abas = page.getByRole('tab');
  await abas.first().waitFor({ timeout: 20_000 });
  // As abas ficam no topo da trilha: rolar até elas a partir de onde a página
  // estava acorda as animações de entrada das outras seções do painel.
  await page.evaluate(() => window.scrollTo({ top: 0 }));

  /*
   * Os módulos cadastrados pela coordenação não têm aba própria: ficam todos
   * na aba "Módulos da coordenação", um cartão por módulo.
   */
  const abaDosModulos = abas.filter({ hasText: /Módulos da coordenação|Coordination modules/ }).first();
  const cartoesDosModulos = page.locator('#trail-modules').getByRole('button');

  if (alvo.aba) {
    const aba = abas.filter({ hasText: alvo.aba });
    if (await aba.count()) {
      await aba.first().click({ timeout: 20_000 });
      return;
    }
    await abaDosModulos.click({ timeout: 20_000 });
    await page.locator('#trail-modules').getByRole('button', { name: alvo.aba }).first().click({ timeout: 20_000 });
    return;
  }

  // Esperar é o ponto: a trilha chega do servidor, e perguntar "está visível
  // agora?" logo depois do clique reprova a aba certa por um décimo de
  // segundo e segue procurando na errada.
  const mostra = async () => {
    try {
      await page.getByText(alvo.conteudo!).first().waitFor({ state: 'visible', timeout: 2500 });
      return true;
    } catch {
      return false;
    }
  };

  const quantas = await abas.count();
  for (let i = 0; i < quantas; i += 1) {
    await abas.nth(i).click({ timeout: 20_000 });
    if (await mostra()) return;
  }
  // Por último, dentro de cada módulo.
  if (await abaDosModulos.count()) {
    await abaDosModulos.click({ timeout: 20_000 });
    const modulos = await cartoesDosModulos.count();
    for (let i = 0; i < modulos; i += 1) {
      await abaDosModulos.click({ timeout: 20_000 });
      await cartoesDosModulos.nth(i).click({ timeout: 20_000 });
      if (await mostra()) return;
    }
  }
  throw new Error(`nenhuma aba da trilha mostra ${alvo.conteudo}`);
}
