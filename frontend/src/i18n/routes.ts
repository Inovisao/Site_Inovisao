import type { Locale } from './config';

// Identificador estável de cada página, independente do idioma. Adicionar uma
// página nova é o único lugar necessário para registrar suas rotas localizadas.
<<<<<<< Updated upstream
export type PageKey = 'home' | 'people' | 'projects' | 'publications' | 'dashboard' | 'passwordReset' | 'memorial';
=======
export type PageKey = 'home' | 'people' | 'projects' | 'publications' | 'dashboard' | 'passwordReset' | 'memorial' | 'register';
>>>>>>> Stashed changes

// Mapa central de rotas: cada página possui uma URL equivalente por idioma.
// O inglês preserva as rotas atuais; o português usa o prefixo /pt-br com slugs traduzidos.
export const ROUTES: Record<PageKey, Record<Locale, string>> = {
  home: { en: '/', 'pt-BR': '/pt-br' },
  people: { en: '/people', 'pt-BR': '/pt-br/integrantes' },
  projects: { en: '/projects', 'pt-BR': '/pt-br/projetos' },
  publications: { en: '/publications', 'pt-BR': '/pt-br/publicacoes' },
  // Área de integrantes: acessível pelo login, fora do menu principal (ver config/navigation.ts).
  dashboard: { en: '/dashboard', 'pt-BR': '/pt-br/painel' },
  // Destino do link enviado por e-mail quando alguém esquece a senha. Fora do
  // menu: só se chega nela pelo e-mail (ver backend/src/utils/authSettings.ts).
  passwordReset: { en: '/reset-password', 'pt-BR': '/pt-br/redefinir-senha' },
  // Homenagem ao fundador: acessível pelo link da seção "Sobre o Inovisão", fora do menu principal.
  memorial: { en: '/hemerson-pistori', 'pt-BR': '/pt-br/hemerson-pistori' },
<<<<<<< Updated upstream
=======
  // Cadastro de quem ainda não é integrante: página própria, aberta pela área de integrantes e pelo login.
  register: { en: '/register', 'pt-BR': '/pt-br/cadastro' },
>>>>>>> Stashed changes
};

// Remove a barra final (exceto na raiz), para que "/projects" e "/projects/" sejam equivalentes.
const normalizePath = (path: string): string => (path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path);

const LOCALIZED_ROUTE_ENTRIES = (Object.keys(ROUTES) as PageKey[])
  .flatMap((key) => Object.values(ROUTES[key]).map((route) => ({ key, route: normalizePath(route) })))
  .sort((a, b) => b.route.length - a.route.length);

// Identifica a qual página uma URL pertence, comparando com as rotas conhecidas
// nos dois idiomas. Também aceita páginas internas (ex.: "/projects/foo"), para
// que a troca de idioma tenha um destino razoável mesmo em rotas ainda não mapeadas.
const findPageKey = (pathname: string): PageKey | undefined => {
  const normalized = normalizePath(pathname);
  const exactMatch = LOCALIZED_ROUTE_ENTRIES.find(({ route }) => normalized === route);
  if (exactMatch) return exactMatch.key;

  return LOCALIZED_ROUTE_ENTRIES.find(({ route }) => route !== '/' && normalized.startsWith(`${route}/`))?.key;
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
