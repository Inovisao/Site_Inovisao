/*
 * Regras de senha das contas do portal, mostradas uma a uma no cadastro. O
 * servidor aplica as mesmas (backend/src/utils/passwordPolicy.ts); se mudar uma,
 * mude a outra.
 */

export const MIN_PASSWORD_LENGTH = 7;

export const passwordChecks = (password: string) => ({
  length: password.length >= MIN_PASSWORD_LENGTH,
  uppercase: /\p{Lu}/u.test(password),
  number: /\d/.test(password),
  // Qualquer coisa que não seja letra, número ou espaço: ! # $ @ % & * …
  symbol: /[^\p{L}\p{N}\s]/u.test(password),
});

export type PasswordCheck = keyof ReturnType<typeof passwordChecks>;

export const isStrongPassword = (password: string): boolean => Object.values(passwordChecks(password)).every(Boolean);
