import type { Locale } from '../i18n/config';
import { getTranslations } from '../i18n/utils';

export interface MoreMenuItem {
  label: string;
  href: string;
}

// Destinos ainda não implementados: usam "#" (não navega, não quebra o build
// estático) até que as páginas/URLs reais existam. Trocar aqui quando prontas.
const CNPQ_DIRECTORY_HREF = '#';
const DATASETS_HREF = '#';
const LOGIN_HREF = '#';

// Fonte central dos itens do menu adicional (ícone de três linhas do header).
// Independente do sistema de páginas (ROUTES/PageKey): são links utilitários,
// não páginas do site com hreflang próprio.
export const getMoreMenuItems = (locale: Locale): MoreMenuItem[] => {
  const t = getTranslations(locale);
  return [
    { label: t.navigation.moreMenu.cnpqDirectory, href: CNPQ_DIRECTORY_HREF },
    { label: t.navigation.moreMenu.datasets, href: DATASETS_HREF },
    { label: t.navigation.moreMenu.login, href: LOGIN_HREF },
  ];
};
