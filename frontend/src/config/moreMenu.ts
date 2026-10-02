import type { Locale } from '../i18n/config';
import { ROUTES } from '../i18n/routes';
import { getTranslations } from '../i18n/utils';

export interface MoreMenuItem {
  label: string;
  href: string;
  // Destino que ainda não existe. O item continua na lista (a pessoa vê que está
  // previsto), mas não é um link: aparece esmaecido, com "em breve", em vez de
  // um "#" que não leva a lugar nenhum. Basta preencher a URL para virar link.
  pending?: boolean;
}

// URLs reais ainda não definidas; enquanto estiverem vazias, os itens ficam
// marcados como pendentes (ver MoreMenuItem.pending).
const CNPQ_DIRECTORY_HREF = '';
const DATASETS_HREF = '';

// Fonte central dos links utilitários do menu do header.
// Login é controlado pela navegação porque abre um modal, sem trocar de rota.
export const getMoreMenuItems = (locale: Locale): MoreMenuItem[] => {
  const t = getTranslations(locale);
  return [
    { label: t.navigation.moreMenu.cnpqDirectory, href: CNPQ_DIRECTORY_HREF, pending: !CNPQ_DIRECTORY_HREF },
    { label: t.navigation.moreMenu.datasets, href: DATASETS_HREF, pending: !DATASETS_HREF },
    // Área de integrantes: a rota vem do mapa central, já no idioma atual.
    { label: t.navigation.moreMenu.portal, href: ROUTES.dashboard[locale] },
  ];
};
