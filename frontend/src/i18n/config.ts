// Idiomas suportados pelo site. Para adicionar um novo idioma, inclua-o aqui
// e crie as entradas correspondentes em translations.ts e routes.ts.
export type Locale = 'en' | 'pt-BR';

export const LOCALES: Locale[] = ['en', 'pt-BR'];

// Inglês é o idioma padrão: mantém as rotas atuais sem prefixo (/, /people, /projects).
export const DEFAULT_LOCALE: Locale = 'en';
