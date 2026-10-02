import type { Locale } from '../i18n/config';
import { ROUTES, type PageKey } from '../i18n/routes';
import { getTranslations } from '../i18n/utils';

export interface NavItem {
  label: string;
  href: string;
}

// Login não entra aqui: fica só no menu adicional como modal, não no menu principal.
// "satisfies" mantém a checagem contra PageKey sem alargar o tipo: assim cada
// item continua sendo uma chave existente em t.navigation (o painel, por
// exemplo, é uma página registrada em ROUTES que não aparece no menu).
const NAV_PAGE_KEYS = ['home', 'people', 'projects', 'publications'] as const satisfies readonly PageKey[];

// Monta os itens do menu principal já traduzidos e apontando para as rotas do
// idioma atual. Única fonte da lista de navegação — desktop e mobile a consomem.
export const getNavItems = (locale: Locale): NavItem[] => {
  const t = getTranslations(locale);
  return NAV_PAGE_KEYS.map((key) => ({
    label: t.navigation[key],
    href: ROUTES[key][locale],
  }));
};

// Remove a barra final (exceto na raiz), para que "/projects" e "/projects/" sejam equivalentes.
const normalizePath = (path: string): string => (path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path);

// A home de cada idioma ("/" em inglês, "/pt-br" em português) exige correspondência exata.
const HOME_ROUTES = new Set(Object.values(ROUTES.home));

/**
 * Determina se um item do menu corresponde à rota atual.
 * A Home de cada idioma exige correspondência exata, para não ficar ativa em
 * todas as páginas daquele idioma. As demais rotas também permanecem ativas em
 * páginas internas (ex.: "/projects/foo" mantém "Projects" ativo).
 */
export const isActiveRoute = (href: string, currentPath: string): boolean => {
  const normalizedHref = normalizePath(href);
  const normalizedCurrent = normalizePath(currentPath);

  if (HOME_ROUTES.has(normalizedHref)) {
    return normalizedCurrent === normalizedHref;
  }

  return normalizedCurrent === normalizedHref || normalizedCurrent.startsWith(`${normalizedHref}/`);
};
