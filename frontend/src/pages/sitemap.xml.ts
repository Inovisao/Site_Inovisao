import type { APIRoute } from 'astro';
import { ROUTES, type PageKey } from '../i18n/routes';

/*
 * Mapa do site para buscadores.
 *
 * Gerado das mesmas rotas que o menu usa (i18n/routes.ts), para não existir uma
 * segunda lista que alguém esquece de atualizar. Fica de fora o que não é para
 * ser encontrado: o portal e a redefinição de senha são páginas de quem já tem
 * conta, e indexá-las só traria gente perdida pela busca.
 */
const PAGINAS_PUBLICAS: PageKey[] = ['home', 'people', 'projects', 'publications', 'memorial'];

export const GET: APIRoute = ({ site }) => {
  // Sem PUBLIC_SITE_URL não há endereço absoluto, e sitemap sem URL inteira não
  // serve para nada: melhor devolver vazio do que um arquivo inválido.
  const enderecos = site
    ? PAGINAS_PUBLICAS.flatMap((pagina) =>
        Object.values(ROUTES[pagina]).map((caminho) => new URL(caminho, site).href),
      )
    : [];

  const corpo = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${enderecos.map((endereco) => `  <url><loc>${endereco}</loc></url>`).join('\n')}
</urlset>
`;

  return new Response(corpo, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
