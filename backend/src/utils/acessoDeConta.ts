import crypto from 'node:crypto';
import type { Core } from '@strapi/strapi';
import { CANDIDATE_ROLE_TYPE, findOwnMember, HOST_ROLE_TYPE } from './submission';

/**
 * Acesso dado pelo Host, sem depender de e-mail.
 *
 * Convite: o Host escolhe a pessoa, o servidor cria a conta já ligada ao
 * cadastro dela e devolve um código de uso único; o Host manda o link por onde
 * quiser e a pessoa escolhe a própria senha. O mesmo código resolve "esqueci a
 * senha". É o mecanismo do próprio Strapi (resetPasswordToken): ao trocar a
 * senha, o código é apagado.
 */
const USER_UID = 'plugin::users-permissions.user';
const MEMBER_UID = 'api::member.member';

/**
 * Link para uma conta que já existe. A senha anterior deixa de valer, e com ela
 * as sessões abertas (ver sessoes.ts): alguém pode ter criado a conta com o
 * e-mail de outra pessoa, e não pode continuar dentro quando ela recebe o link.
 */
export async function reabrirConta(strapi: Core.Strapi, userId: number): Promise<string> {
  await strapi
    .plugin('users-permissions')
    .service('user')
    // Quem recebe o link das mãos do Host não precisa confirmar o e-mail também.
    .edit(userId, { password: crypto.randomBytes(32).toString('base64url'), confirmed: true });
  return gerarCodigoDeAcesso(strapi, userId);
}

export async function gerarCodigoDeAcesso(strapi: Core.Strapi, userId: number): Promise<string> {
  const codigo = crypto.randomBytes(48).toString('hex');
  await strapi.plugin('users-permissions').service('user').edit(userId, { resetPasswordToken: codigo });
  return codigo;
}

/** Nome livre a partir do nome da pessoa: "Ana Lima", "Ana Lima 2"… */
export async function nomeDeUsuarioLivre(strapi: Core.Strapi, nome: string): Promise<string> {
  const base = nome.trim().replace(/\s+/g, ' ').slice(0, 60);
  for (let n = 1; ; n += 1) {
    const tentativa = n === 1 ? base : `${base} ${n}`;
    if (!(await strapi.query(USER_UID).findOne({ where: { username: tentativa } }))) return tentativa;
  }
}

export async function criarConta(
  strapi: Core.Strapi,
  dados: { nome: string; email: string; roleId: number },
): Promise<{ id: number; username: string }> {
  return strapi.plugin('users-permissions').service('user').add({
    username: await nomeDeUsuarioLivre(strapi, dados.nome),
    email: dados.email,
    // Ninguém conhece esta senha: só o link do convite abre a conta.
    password: crypto.randomBytes(32).toString('base64url'),
    provider: 'local',
    // Quem convida conhece a pessoa; o código por e-mail não acrescenta nada.
    confirmed: true,
    blocked: false,
    role: dados.roleId,
  });
}

/**
 * Cadastro livre para ser ligado a uma conta: sem dono, ou registrado por um
 * Host em nome de outra pessoa (antes, o Host ficava como dono de todos). O
 * cadastro do próprio Host não está livre: para passá-lo adiante, ele desliga antes.
 */
export async function cadastroDisponivel(strapi: Core.Strapi, documentId: string, userId?: number) {
  const cadastro = (await strapi
    .documents(MEMBER_UID)
    .findOne({ documentId, populate: { submittedBy: { populate: ['role'] } } as never })) as {
    documentId: string;
    name: string;
    submittedBy?: { id: number; role?: { type?: string } | null } | null;
  } | null;
  if (!cadastro) return null;
  const dono = cadastro.submittedBy;
  if (!dono || dono.id === userId) return cadastro;
  if (dono.role?.type !== HOST_ROLE_TYPE) return null;
  return (await findOwnMember(strapi, dono.id))?.documentId === documentId ? null : cadastro;
}

/** Liga (ou, com null, desliga) o cadastro de integrante a uma conta. */
export async function ligarCadastro(
  strapi: Core.Strapi,
  conta: { id: number; username: string },
  documentId: string | null,
  roleType: string,
): Promise<void> {
  const atuais = (await strapi
    .documents(MEMBER_UID)
    .findMany({ filters: { submittedBy: { id: conta.id } } as never, limit: 500 })) as Array<{ documentId: string }>;

  for (const { documentId: anterior } of atuais) {
    if (anterior === documentId) continue;
    await strapi
      .documents(MEMBER_UID)
      .update({ documentId: anterior, data: { submittedBy: null, submittedByUsername: null } as never });
  }
  if (!documentId) return;

  await strapi.documents(MEMBER_UID).update({
    documentId,
    data: {
      submittedBy: conta.id,
      submittedByUsername: conta.username,
      accessGranted: roleType !== CANDIDATE_ROLE_TYPE,
    } as never,
  });
}
