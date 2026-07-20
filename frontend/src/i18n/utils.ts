import { DEFAULT_LOCALE, type Locale } from './config';
import { translations, type Translations } from './translations';

// A URL é a fonte principal de verdade para o idioma: rotas sob "/pt-br" usam
// português; as demais usam o idioma padrão (inglês). Não depende de estado em
// memória, então funciona em reload, URL direta e navegação por histórico.
export const getLocaleFromPath = (pathname: string): Locale =>
  pathname === '/pt-br' || pathname.startsWith('/pt-br/') ? 'pt-BR' : DEFAULT_LOCALE;

export const getTranslations = (locale: Locale): Translations => translations[locale];
