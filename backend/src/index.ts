import type { Core } from '@strapi/strapi';
import {
  CANDIDATE_ROLE_NAME,
  CANDIDATE_ROLE_TYPE,
  COORDINATOR_ROLE_NAME,
  COORDINATOR_ROLE_TYPE,
  HOST_ROLE_NAME,
  HOST_ROLE_TYPE,
  promoteApprovedMembers,
} from './utils/submission';
import { seedDevData } from './utils/devSeed';
import { seedTrilha } from './utils/trilhaSeed';
import { applyAuthSettings } from './utils/authSettings';
import { ensureIndices } from './utils/indices';
import { acompanharTrocasDeSenha } from './utils/sessoes';
import { instalarFotosNoBanco } from './utils/fotosNoBanco';

// Conteúdos que o site consome e que a área de integrantes cadastra.
const CONTENT_TYPES = [
  'api::member.member',
  'api::project.project',
  'api::event.event',
  'api::publication.publication',
  // A trilha só é lida pelo site público? Não: é interna. Fica de fora do papel público abaixo.
  'api::trail-step.trail-step',
  'api::trail-course.trail-course',
  'api::trail-module.trail-module',
  'api::trail-competency.trail-competency',
  'api::trail-competency-item.trail-competency-item',
  'api::trail-exercise.trail-exercise',
] as const;

// O que o site público lê (a trilha de conhecimento e a agenda são internas ao portal).
const PUBLIC_CONTENT_TYPES = ['api::member.member', 'api::project.project', 'api::publication.publication'];
// Já foi pública: os bancos existentes guardam a permissão, e ela precisa sair.
const FORMER_PUBLIC_CONTENT_TYPES = ['api::event.event'];

/*
 * A trilha é de quem já é integrante.
 *
 * Candidato é quem pediu cadastro e ainda espera análise: ele usa o portal só
 * para preencher o próprio cadastro, e o painel já esconde a trilha dele. Sem
 * esta separação, a permissão existia mesmo assim e bastava chamar a API para
 * ler o material inteiro antes de ser aceito no laboratório.
 */
const TRAIL_CONTENT_TYPES = [
  'api::trail-step.trail-step',
  'api::trail-course.trail-course',
  'api::trail-module.trail-module',
  'api::trail-competency.trail-competency',
  'api::trail-competency-item.trail-competency-item',
  'api::trail-exercise.trail-exercise',
] as const;

// O site público só lê; quem está autenticado (integrante logado no painel) cadastra e edita.
const PUBLIC_ACTIONS = ['find', 'findOne'] as const;
const AUTHENTICATED_ACTIONS = ['find', 'findOne', 'create', 'update', 'delete'] as const;

// Envio de imagens (foto do integrante, capa do projeto) e leitura do próprio
// usuário — é por ela que o painel descobre se quem entrou é o Host (auditor).
const AUTHENTICATED_PLUGIN_ACTIONS = [
  'plugin::upload.content-api.upload',
  'plugin::users-permissions.user.me',
  // Diz ao painel quem está logado e em que pé está o cadastro (ver src/api/session).
  'api::session.session.me',
];

// Administração de contas dentro do portal: exclusiva do Host.
const HOST_ONLY_ACTIONS = [
  'api::session.session.users',
  'api::session.session.updateUser',
  'api::session.session.invite',
  'api::session.session.accessLink',
];
// Recusar um cadastro (exclui a conta): de quem audita. A alçada é conferida na rota.
const REVIEWER_ACTIONS = ['api::session.session.refuseRegistration'];
const DEV_ADMIN_ENABLED_ENV = 'INOVISAO_DEV_ADMIN_ENABLED';
const DEV_ADMIN_PASSWORD_ENV = 'INOVISAO_DEV_ADMIN_PASSWORD';
const DEV_ADMIN_USERNAME = 'AdministradorProgramador';
const DEV_ADMIN_EMAIL = 'administrador.programador@inovisao.local';

/**
 * Retira permissões de um papel. Existe porque ensurePermissions só acrescenta:
 * uma permissão concedida numa versão anterior fica para sempre, mesmo quando a
 * regra muda.
 */
async function revokePermissions(strapi: Core.Strapi, roleType: string, actions: string[]) {
  if (actions.length === 0) return;
  const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: roleType } });
  if (!role) return;

  const retiradas = await strapi
    .query('plugin::users-permissions.permission')
    .deleteMany({ where: { action: { $in: actions }, role: role.id } });

  const quantas = (retiradas as { count?: number } | null)?.count ?? 0;
  if (quantas > 0) strapi.log.info(`users-permissions: ${quantas} permissão(ões) retirada(s) de ${roleType}.`);
}

/**
 * Garante que um papel do users-permissions tenha as permissões listadas.
 * Só cria o que falta — nunca remove o que foi ajustado à mão no admin.
 */
async function ensurePermissions(strapi: Core.Strapi, roleType: string, actions: string[]) {
  const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: roleType } });
  if (!role) return;

  for (const action of actions) {
    const existing = await strapi
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action, role: role.id } });

    if (!existing) {
      await strapi.query('plugin::users-permissions.permission').create({ data: { action, role: role.id } });
    }
  }
}

/** Cria um papel do users-permissions se ele ainda não existir. */
async function ensureRole(strapi: Core.Strapi, type: string, name: string, description: string) {
  const existing = await strapi.query('plugin::users-permissions.role').findOne({ where: { type } });
  if (existing) return existing;

  return strapi.query('plugin::users-permissions.role').create({ data: { name, description, type } });
}

/**
 * Quem se cadastra no site entra como Candidate: pode criar e editar o próprio
 * cadastro e os próprios projetos, que ficam pendentes até o Host aprovar.
 * Esta função também define esse papel como padrão das novas contas.
 */
async function ensureCandidateRole(strapi: Core.Strapi) {
  const role = await ensureRole(
    strapi,
    CANDIDATE_ROLE_TYPE,
    CANDIDATE_ROLE_NAME,
    'Cadastra o próprio perfil e projetos; tudo fica pendente até a aprovação do Host.',
  );

  const store = strapi.store({ type: 'plugin', name: 'users-permissions' });
  const advanced = ((await store.get({ key: 'advanced' })) ?? {}) as Record<string, unknown>;

  if (advanced.default_role !== CANDIDATE_ROLE_TYPE) {
    await store.set({ key: 'advanced', value: { ...advanced, default_role: CANDIDATE_ROLE_TYPE } });
  }

  return role;
}

/**
 * Papel do auditor: mesmos direitos de um integrante, mais a permissão de
 * escrever os campos de auditoria (garantida no controller, ver
 * src/utils/submission.ts). Basta atribuir o papel ao usuário no admin:
 * Content Manager → User → Role.
 */
/**
 * Papel do coordenador: cadastra como qualquer integrante e, além disso, decide
 * sobre a própria equipe — as pessoas que o declaram orientador e os projetos
 * de que ele é responsável. A alçada é conferida a cada requisição no
 * controller (ver src/utils/submission.ts), não por permissão de rota.
 */
async function ensureCoordinatorRole(strapi: Core.Strapi) {
  return ensureRole(
    strapi,
    COORDINATOR_ROLE_TYPE,
    COORDINATOR_ROLE_NAME,
    'Audita as submissões da própria equipe: orientandos e projetos sob sua responsabilidade.',
  );
}

async function ensureHostRole(strapi: Core.Strapi) {
  return ensureRole(
    strapi,
    HOST_ROLE_TYPE,
    HOST_ROLE_NAME,
    'Audita as submissões: decide o que vai para o site e quem tem acesso ao portal.',
  );
}

async function ensureLocalDevAdmin(strapi: Core.Strapi, hostRole: { id: number | string }) {
  if (process.env.NODE_ENV === 'production' || process.env[DEV_ADMIN_ENABLED_ENV] !== 'true') return;

  const password = process.env[DEV_ADMIN_PASSWORD_ENV];
  if (!password) {
    strapi.log.warn(`${DEV_ADMIN_PASSWORD_ENV} não foi definida; a conta local de desenvolvimento não foi criada.`);
    return;
  }

  const userService = strapi.plugin('users-permissions').service('user');
  const existing = await strapi
    .query('plugin::users-permissions.user')
    .findOne({ where: { username: DEV_ADMIN_USERNAME }, populate: ['role'] });

  if (!existing) {
    await userService.add({
      username: DEV_ADMIN_USERNAME,
      email: DEV_ADMIN_EMAIL,
      password,
      provider: 'local',
      confirmed: true,
      blocked: false,
      role: hostRole.id,
    });
    return;
  }

  const needsPassword = !existing.password || !(await userService.validatePassword(password, existing.password));
  await userService.edit(existing.id, {
    email: DEV_ADMIN_EMAIL,
    provider: 'local',
    confirmed: true,
    blocked: false,
    role: hostRole.id,
    ...(needsPassword ? { password } : {}),
  });
}

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    instalarFotosNoBanco(strapi);
  },

  /**
   * Abre as permissões de API na primeira subida: sem isso, /api/members e
   * /api/projects respondem 403 e o site aparece vazio até alguém marcar as
   * caixas na tela de Settings → Roles do admin.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    acompanharTrocasDeSenha(strapi);
    const publicActions = PUBLIC_CONTENT_TYPES.flatMap((uid) => PUBLIC_ACTIONS.map((action) => `${uid}.${action}`));
    const authenticatedActions = [
      ...CONTENT_TYPES.flatMap((uid) => AUTHENTICATED_ACTIONS.map((action) => `${uid}.${action}`)),
      ...AUTHENTICATED_PLUGIN_ACTIONS,
    ];

    await ensurePermissions(strapi, 'public', publicActions);
    await revokePermissions(
      strapi,
      'public',
      FORMER_PUBLIC_CONTENT_TYPES.flatMap((uid) => PUBLIC_ACTIONS.map((action) => `${uid}.${action}`)),
    );
    await ensurePermissions(strapi, 'authenticated', authenticatedActions);

    await ensureCandidateRole(strapi);
    const candidateActions = authenticatedActions.filter(
      (action) => !TRAIL_CONTENT_TYPES.some((uid) => action.startsWith(`${uid}.`)),
    );
    await ensurePermissions(strapi, CANDIDATE_ROLE_TYPE, candidateActions);
    // Conceder só acrescenta: num banco que já existe, a permissão antiga da
    // trilha continuaria valendo para candidato se não fosse retirada aqui.
    await revokePermissions(
      strapi,
      CANDIDATE_ROLE_TYPE,
      authenticatedActions.filter((action) => TRAIL_CONTENT_TYPES.some((uid) => action.startsWith(`${uid}.`))),
    );

    await ensureCoordinatorRole(strapi);
    await ensurePermissions(strapi, COORDINATOR_ROLE_TYPE, [...authenticatedActions, ...REVIEWER_ACTIONS]);

    const hostRole = await ensureHostRole(strapi);
    await ensurePermissions(strapi, HOST_ROLE_TYPE, [...authenticatedActions, ...HOST_ONLY_ACTIONS, ...REVIEWER_ACTIONS]);
    await applyAuthSettings(strapi);
    // Depois da criação das tabelas, ao contrário da migration (ver utils/indices.ts).
    await ensureIndices(strapi);
    await ensureLocalDevAdmin(strapi, hostRole);
    await seedDevData(strapi, process.env[DEV_ADMIN_PASSWORD_ENV]);
    // Currículo do laboratório: roda uma vez, com a variável ligada e a trilha vazia.
    await seedTrilha(strapi);

    // Depois do seed: conta aprovada que ficou em Candidato vira integrante de
    // fato, senão perde a trilha (ver promoteApprovedMembers).
    const promovidas = await promoteApprovedMembers(strapi);
    if (promovidas > 0) strapi.log.info(`users-permissions: ${promovidas} conta(s) aprovada(s) promovida(s) a integrante.`);
  },
};
