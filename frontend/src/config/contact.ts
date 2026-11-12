import type { Locale } from '../i18n/config';
import { ROUTES } from '../i18n/routes';

/*
 * Canal de contato para parcerias (empresas, produtores, instituições).
 *
 * O laboratório ainda não definiu um: enquanto a constante estiver vazia, os
 * botões "Falar com a coordenação" levam à página de Integrantes, onde estão
 * os coordenadores e os links de cada um. Basta preencher aqui — um
 * "mailto:", um link de WhatsApp ou a URL de um formulário — para todos os
 * botões da Home passarem a usar o canal certo.
 */
const PARTNER_CONTACT_HREF = '';

export const getPartnerContactHref = (locale: Locale): string => PARTNER_CONTACT_HREF || ROUTES.people[locale];
