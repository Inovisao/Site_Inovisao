import type { Locale } from './config';

// Identificador estável de cada página, independente do idioma. Adicionar uma
// página nova é o único lugar necessário para registrar suas rotas localizadas.
export type PageKey = 'home' | 'people' | 'projects' | 'login';

// Mapa central de rotas: cada página possui uma URL equivalente por idioma.
// O inglês preserva as rotas atuais; o português usa o prefixo /pt-br com slugs traduzidos.
export const ROUTES: Record<PageKey, Record<Locale, string>> = {
  home: { en: '/', 'pt-BR': '/pt-br' },
  people: { en: '/people', 'pt-BR': '/pt-br/integrantes' },
  projects: { en: '/projects', 'pt-BR': '/pt-br/projetos' },
  login: { en: '/login', 'pt-BR': '/pt-br/login' },
};

// Remove a barra final (exceto na raiz), para que "/projects" e "/projects/" sejam equivalentes.
const normalizePath = (path: string): string => (path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path);

// Identifica a qual página uma URL pertence, comparando com as rotas conhecidas
// nos dois idiomas. Também aceita páginas internas (ex.: "/projects/foo"), para
// que a troca de idioma tenha um destino razoável mesmo em rotas ainda não mapeadas.
const findPageKey = (pathname: string): PageKey | undefined => {
  const normalized = normalizePath(pathname);
  return (Object.keys(ROUTES) as PageKey[]).find((key) =>
    (Object.values(ROUTES[key]) as string[]).some((route) => {
      const normalizedRoute = normalizePath(route);
      return normalized === normalizedRoute || normalized.startsWith(`${normalizedRoute}/`);
    }),
  );
};

/**
 * Encontra a URL equivalente da página atual no idioma de destino, para que o
 * seletor de idioma preserve a página em que o usuário está (em vez de sempre
 * voltar para a Home). Se a rota atual não corresponder a nenhuma página
 * conhecida, usa a Home do idioma de destino como alternativa segura.
 */
export const getEquivalentPath = (currentPath: string, targetLocale: Locale): string => {
  const pageKey = findPageKey(currentPath);
  return pageKey ? ROUTES[pageKey][targetLocale] : ROUTES.home[targetLocale];
};
