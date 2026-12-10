import type { APIRoute } from 'astro';

/*
 * O portal e a redefinição de senha não são para a busca: quem chega neles por
 * um resultado do Google só encontra uma tela pedindo login. O resto do site é
 * justamente o que o laboratório quer que seja encontrado.
 */
export const GET: APIRoute = ({ site }) => {
  const linhas = [
    'User-agent: *',
    'Disallow: /dashboard',
    'Disallow: /pt-br/painel',
    'Disallow: /reset-password',
    'Disallow: /pt-br/redefinir-senha',
    'Allow: /',
  ];
  if (site) linhas.push('', `Sitemap: ${new URL('sitemap.xml', site).href}`);

  return new Response(`${linhas.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
