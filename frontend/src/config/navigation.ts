export interface NavItem {
  label: string;
  href: string;
}

// Itens do menu principal. Adicione novas rotas aqui conforme o site crescer.
export const NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'People', href: '/people' },
  { label: 'Projects', href: '/projects' },
];

// Remove a barra final (exceto na raiz), para que "/projects" e "/projects/" sejam equivalentes.
const normalizePath = (path: string): string => (path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path);

/**
 * Determina se um item do menu corresponde à rota atual.
 * Home ("/") exige correspondência exata, para não ficar ativa em todas as páginas.
 * As demais rotas também permanecem ativas em páginas internas (ex.: "/projects/foo").
 */
export const isActiveRoute = (href: string, currentPath: string): boolean => {
  const normalizedHref = normalizePath(href);
  const normalizedCurrent = normalizePath(currentPath);

  if (normalizedHref === '/') {
    return normalizedCurrent === '/';
  }

  return normalizedCurrent === normalizedHref || normalizedCurrent.startsWith(`${normalizedHref}/`);
};
