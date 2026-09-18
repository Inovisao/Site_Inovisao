import type { Locale } from '../i18n/config';
import { ROUTES } from '../i18n/routes';
import { getTranslations } from '../i18n/utils';

export interface MoreMenuItem {
  label: string;
  href: string;
}

// Destinos ainda não implementados: usam "#" (não navega, não quebra o build
// estático) até que as páginas/URLs reais existam. Trocar aqui quando prontas.
const CNPQ_DIRECTORY_HREF = '#';
const DATASETS_HREF = '#';

// Fonte central dos links utilitários do menu adicional (ícone de três linhas do header).
// Login é controlado pela navegação porque abre um modal, sem trocar de rota.
export const getMoreMenuItems = (locale: Locale): MoreMenuItem[] => {
  const t = getTranslations(locale);
  return [
    { label: t.navigation.moreMenu.cnpqDirectory, href: CNPQ_DIRECTORY_HREF },
    { label: t.navigation.moreMenu.datasets, href: DATASETS_HREF },
    // Área de integrantes: a rota vem do mapa central, já no idioma atual.
    { label: t.navigation.moreMenu.portal, href: ROUTES.dashboard[locale] },
  ];
};
