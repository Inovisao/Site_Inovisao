import type { Core } from '@strapi/strapi';

/**
 * Troca de senha encerra as sessões abertas, e código de acesso tem prazo.
 *
 * O token de sessão do Strapi vale 30 dias e não sabe que a senha mudou: quem
 * tivesse entrado antes continuava dentro. E o código do link de acesso valia
 * para sempre. As duas datas ficam na conta e são gravadas aqui, no banco, para
 * valer por qualquer caminho: portal, e-mail ou painel do Strapi.
 */
const USER_UID = 'plugin::users-permissions.user';
export const DIAS_DO_CODIGO = 7;

export const CAMPOS_DE_SESSAO = {
  sessoesDesde: { type: 'datetime', private: true, configurable: false },
  codigoValidoAte: { type: 'datetime', private: true, configurable: false },
} as const;

export function marcarTroca(data: Record<string, unknown> | undefined, agora = new Date()): void {
  if (!data) return;
  if (data.password) data.sessoesDesde = agora;
  if (data.resetPasswordToken) {
    data.codigoValidoAte = new Date(agora.getTime() + DIAS_DO_CODIGO * 24 * 60 * 60 * 1000);
  }
}

/** O token guarda segundos inteiros: o emitido no mesmo segundo da troca é o da própria troca. */
export const sessaoValeu = (iat: unknown, sessoesDesde: unknown): boolean => {
  if (!sessoesDesde) return true;
  const desde = new Date(sessoesDesde as string).getTime();
  return typeof iat === 'number' && iat >= Math.floor(desde / 1000);
};

export const codigoNoPrazo = (validoAte: unknown, agora = Date.now()): boolean =>
  Boolean(validoAte) && new Date(validoAte as string).getTime() > agora;

export function acompanharTrocasDeSenha(strapi: Core.Strapi): void {
  strapi.db.lifecycles.subscribe({
    models: [USER_UID],
    beforeCreate: (event) => marcarTroca(event.params.data as Record<string, unknown>),
    beforeUpdate: (event) => marcarTroca(event.params.data as Record<string, unknown>),
  });
}
