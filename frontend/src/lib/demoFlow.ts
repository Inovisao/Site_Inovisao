import type { Locale } from '../i18n/config';
import { ROUTES } from '../i18n/routes';
import { getSession } from './auth';

/*
 * Caminho do card Demo pelas fases do integrante:
 *
 *   cadastro etapa 1 → 2 → 3 → 4 → painel Pós-Cadastro → painel Completo
 *
 * O cadastro abre em modo de visualização (?demo=1&etapa=N: nada é salvo) e o
 * painel recebe a fase por ?demo=trail|complete. Tudo isso só existe no
 * servidor local (import.meta.env.DEV some do build de produção) e só para a
 * conta local AdministradorProgramador.
 */

export const LOCAL_DEV_ADMIN_USERNAME = 'AdministradorProgramador';
export const DEMO_PARAM = 'demo';
export const DEMO_STEP_PARAM = 'etapa';
export type DemoDashboardStage = 'trail' | 'complete';

/** Conta local de desenvolvimento logada (a checagem de Host vem do servidor, em quem chama). */
export const isLocalDevAdminSession = (): boolean =>
  Boolean(import.meta.env.DEV && getSession()?.user.username === LOCAL_DEV_ADMIN_USERNAME);

export const demoRegisterUrl = (locale: Locale, step: number) =>
  `${ROUTES.register[locale]}?${DEMO_PARAM}=1&${DEMO_STEP_PARAM}=${step}`;

export const demoDashboardUrl = (locale: Locale, stage: DemoDashboardStage) => `${ROUTES.dashboard[locale]}?${DEMO_PARAM}=${stage}`;
