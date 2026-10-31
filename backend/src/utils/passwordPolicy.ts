/*
 * Regras de senha das contas do portal. As mesmas aparecem, uma a uma, na
 * página de cadastro (frontend/src/lib/passwordPolicy.ts); aqui elas valem de
 * verdade, no cadastro e na troca de senha, para quem chama a API direto.
 */

export const MIN_PASSWORD_LENGTH = 7;

export const passwordChecks = (password: string) => ({
  length: password.length >= MIN_PASSWORD_LENGTH,
  uppercase: /\p{Lu}/u.test(password),
  number: /\d/.test(password),
  // Qualquer coisa que não seja letra, número ou espaço: ! # $ @ % & * …
  symbol: /[^\p{L}\p{N}\s]/u.test(password),
});

export const isStrongPassword = (password: unknown): boolean =>
  typeof password === 'string' && Object.values(passwordChecks(password)).every(Boolean);
