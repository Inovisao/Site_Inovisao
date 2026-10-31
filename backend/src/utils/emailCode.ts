import crypto from 'node:crypto';

/*
 * Confirmação de e-mail por código.
 *
 * O Strapi confirma o e-mail com um link (um token longo no campo
 * confirmationToken). Aqui a pessoa digita um código de 6 dígitos na própria
 * página de cadastro. Um código curto se adivinha, então ele vem com prazo e com
 * limite de tentativas — e os dois moram no mesmo campo confirmationToken, no
 * formato "código.validade.tentativas", sem precisar de coluna nova no banco.
 */

export const CODE_LENGTH = 6;
export const CODE_TTL_MINUTES = 15;
export const MAX_CODE_ATTEMPTS = 5;

interface StoredCode {
  code: string;
  expiresAt: number;
  attempts: number;
}

export const generateCode = (): string =>
  String(crypto.randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, '0');

export const encodeCode = ({ code, expiresAt, attempts }: StoredCode): string => `${code}.${expiresAt}.${attempts}`;

export const newStoredCode = (now: number = Date.now()): StoredCode => ({
  code: generateCode(),
  expiresAt: now + CODE_TTL_MINUTES * 60_000,
  attempts: 0,
});

export const decodeCode = (token: string | null | undefined): StoredCode | null => {
  const match = /^(\d{6})\.(\d+)\.(\d+)$/.exec(token ?? '');
  if (!match) return null;
  return { code: match[1], expiresAt: Number(match[2]), attempts: Number(match[3]) };
};

export type CodeCheck =
  | { result: 'ok' }
  // Código errado: o token volta com a tentativa contada, para ser gravado.
  | { result: 'wrong'; token: string }
  // Sem código válido para conferir: é preciso pedir outro.
  | { result: 'expired' }
  // Tentativas esgotadas: o código é descartado e é preciso pedir outro.
  | { result: 'locked' };

/** Confere o código digitado. Não mexe no banco: diz o que gravar. */
export const checkCode = (token: string | null | undefined, typed: string, now: number = Date.now()): CodeCheck => {
  const stored = decodeCode(token);
  if (!stored || now > stored.expiresAt) return { result: 'expired' };
  if (stored.attempts >= MAX_CODE_ATTEMPTS) return { result: 'locked' };

  const typedBuffer = Buffer.from(typed.padEnd(CODE_LENGTH).slice(0, CODE_LENGTH));
  const storedBuffer = Buffer.from(stored.code);
  if (/^\d{6}$/.test(typed) && crypto.timingSafeEqual(typedBuffer, storedBuffer)) return { result: 'ok' };

  const attempts = stored.attempts + 1;
  if (attempts >= MAX_CODE_ATTEMPTS) return { result: 'locked' };
  return { result: 'wrong', token: encodeCode({ ...stored, attempts }) };
};
