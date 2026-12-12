/*
 * Link digitado por gente, que vai parar num href.
 *
 * Um "javascript:..." salvo no cadastro executaria no navegador de quem
 * clicasse. Quem cadastra conteúdo da trilha é confiável, mas uma conta de
 * coordenação comprometida não é — e o dado também entra pelo admin do Strapi,
 * sem passar pela tela do portal.
 */
export function linkInvalido(valor: unknown): boolean {
  const url = typeof valor === 'string' ? valor.trim() : '';
  if (!url) return false;
  try {
    const { protocol } = new URL(url);
    return protocol !== 'https:' && protocol !== 'http:';
  } catch {
    return true;
  }
}
