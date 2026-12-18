import type { EstudoDaTrilha } from '../components/dashboard/estudo/tipos';
import { authHeaders, announceExpiredSession } from './auth';
import { invalidateStrapiCache, lerTodasAsPaginas, STRAPI_URL, StrapiError, TEMPO_LIMITE_MS } from './strapi';
import type {
  StrapiEventEntity,
  StrapiListResponse,
  StrapiMemberEntity,
  StrapiProjectEntity,
  StrapiPublicationEntity,
  StrapiTrailStepEntity,
} from './strapi';

/**
 * Operações de cadastro do painel (criar, editar e excluir). Trabalham com as
 * entidades cruas do Strapi, porque o formulário edita os dois idiomas de cada
 * campo. Cada registro é endereçado pelo seu documentId.
 */

export type Collection = 'members' | 'projects' | 'events' | 'publications' | 'trail-steps' | 'trail-courses' | 'trail-modules' | 'trail-competencies' | 'trail-competency-items' | 'trail-exercises';

export const COLLECTION_POPULATE: Record<Collection, string> = {
  members: 'populate[photo]=true&populate[projects]=true&populate[ownedProjects]=true&populate[advisor]=true',
  projects: 'populate[cover]=true&populate[owner]=true&populate[team]=true',
  events: '',
  publications: 'populate[members]=true',
  'trail-steps': '',
  'trail-courses': '',
  'trail-modules': '',
  // A tela monta a trilha a partir da competência: precisa do módulo e dos itens.
  'trail-competencies': 'populate[module]=true&populate[items]=true',
  'trail-competency-items': 'populate[competency]=true',
  'trail-exercises': 'populate[competency]=true',
};

interface SingleResponse<T> {
  data: T;
}

// Uma foto de 5 MB em rede de celular passa fácil do teto das outras chamadas.
const TEMPO_LIMITE_ENVIO_MS = 120_000;

/**
 * Mensagem para quem está na tela. O servidor responde em inglês e em termos de
 * campo do banco; isso só ajuda como detalhe de um pedido recusado, nunca como
 * a mensagem inteira.
 */
export const mensagemDeErro = (base: string, erro: unknown): string =>
  erro instanceof StrapiError && erro.status === 400 ? `${base} (${erro.message})` : base;

async function request<T>(path: string, jwt: string, init?: RequestInit): Promise<T> {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
  const response = await fetch(`${STRAPI_URL}${path}`, {
    ...init,
    signal: controle.signal,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...authHeaders(jwt),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    // 401 é credencial vencida ou inválida: a sessão acabou. 403 é outra coisa
    // — a pessoa está logada e aquilo não é dela —, e não pode derrubar ninguém.
    if (response.status === 401) announceExpiredSession();
    throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }

  // Escrita bem-sucedida: as leituras públicas em cache ficaram velhas.
  if (init?.method && init.method !== 'GET') invalidateStrapiCache();

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
  } finally {
    clearTimeout(relogio);
  }
}

export async function listEntries<T>(collection: Collection, jwt: string): Promise<T[]> {
  const populate = COLLECTION_POPULATE[collection];
  return lerTodasAsPaginas((paginacao) => {
    const query = [populate, 'sort[0]=id:asc', paginacao].filter(Boolean).join('&');
    return request<StrapiListResponse<T>>(`/api/${collection}?${query}`, jwt);
  });
}

/** Um registro só, quando já se sabe qual é. Devolve null se ele não existe mais. */
export async function getEntry<T>(collection: Collection, documentId: string, jwt: string): Promise<T | null> {
  try {
    const caminho = `/api/${collection}/${encodeURIComponent(documentId)}?${COLLECTION_POPULATE[collection]}`;
    return (await request<SingleResponse<T>>(caminho, jwt)).data;
  } catch (erro) {
    if (erro instanceof StrapiError && erro.status === 404) return null;
    throw erro;
  }
}

export async function createEntry<T>(collection: Collection, data: Record<string, unknown>, jwt: string): Promise<T> {
  const response = await request<SingleResponse<T>>(`/api/${collection}`, jwt, {
    method: 'POST',
    body: JSON.stringify({ data }),
  });
  return response.data;
}

export async function updateEntry<T>(
  collection: Collection,
  documentId: string,
  data: Record<string, unknown>,
  jwt: string,
): Promise<T> {
  const response = await request<SingleResponse<T>>(`/api/${collection}/${documentId}`, jwt, {
    method: 'PUT',
    body: JSON.stringify({ data }),
  });
  return response.data;
}

export async function deleteEntry(collection: Collection, documentId: string, jwt: string): Promise<void> {
  await request<void>(`/api/${collection}/${documentId}`, jwt, { method: 'DELETE' });
}

/** Envia uma imagem para a biblioteca de mídia e devolve o id do arquivo criado. */
export async function uploadImage(file: File, jwt: string): Promise<number> {
  const body = new FormData();
  body.append('files', file);

  const response = await fetch(`${STRAPI_URL}/api/upload`, {
    method: 'POST',
    headers: { Accept: 'application/json', ...authHeaders(jwt) },
    body,
    signal: AbortSignal.timeout(TEMPO_LIMITE_ENVIO_MS),
  });

  if (!response.ok) {
    if (response.status === 401) announceExpiredSession();
    const error = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new StrapiError(error?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }

  const uploaded = (await response.json()) as Array<{ id: number }>;
  return uploaded[0].id;
}

export type { StrapiEventEntity, StrapiMemberEntity, StrapiProjectEntity, StrapiPublicationEntity, StrapiTrailStepEntity };

export type PortalRoleType = 'candidate' | 'authenticated' | 'coordinator' | 'host';

export interface SessionInfo {
  id: number;
  username: string;
  // Verdadeiro para quem tem o papel Host no Strapi: audita tudo e administra contas.
  isHost: boolean;
  // Coordenador: audita apenas a própria equipe (orientandos e projetos sob sua responsabilidade).
  isCoordinator: boolean;
  // Situação do cadastro: define o que está publicado no site.
  profileStatus: 'none' | 'pending' | 'approved' | 'rejected';
  // Acesso ao painel: concedido na primeira aprovação, mantido enquanto não for recusado.
  accessGranted: boolean;
  profileId: string | null;
  // Papel da conta: o painel decide por ele o que cada pessoa enxerga.
  roleType: PortalRoleType;
  /*
   * Progresso na trilha de quem entrou. Vem por aqui porque os campos são
   * privados no cadastro: o Strapi os tira das respostas de /api/members, que
   * é o que impede o progresso alheio de vazar (ver member/schema.json).
   */
  trailProgress: string[];
  completedTrailItems: string[];
  completedTrailCourses: string[];
  completedTrailExercises: string[];
  // Estudo por área (respostas, tarefas, relatório): ver dashboard/estudo/tipos.ts.
  trailStudy: EstudoDaTrilha;
}

/*
 * Campos de /api/session/me que o painel realmente usa. A lista existe em
 * tempo de execução de propósito: o teste de contrato do backend a importa e
 * falha se o endpoint parar de mandar algum deles. Já aconteceu duas vezes de
 * um campo sumir e o portal trancar todo mundo do lado de fora sem erro algum.
 */
export const SESSION_INFO_FIELDS = [
  'id',
  'username',
  'roleType',
  'isHost',
  'isCoordinator',
  'profileStatus',
  'accessGranted',
  'profileId',
  'trailProgress',
  'completedTrailItems',
  'completedTrailCourses',
  'completedTrailExercises',
  'trailStudy',
] as const satisfies readonly (keyof SessionInfo)[];

// Campo novo em SessionInfo sem entrar na lista acima quebra a compilação aqui.
type UnlistedSessionField = Exclude<keyof SessionInfo, (typeof SESSION_INFO_FIELDS)[number]>;
const _everySessionFieldIsListed: UnlistedSessionField extends never ? true : never = true;
void _everySessionFieldIsListed;

export interface PortalUser {
  id: number;
  username: string;
  email: string;
  blocked: boolean;
  confirmed: boolean;
  roleType: PortalRoleType;
  roleName: string;
  // Cadastro de integrante ligado à conta.
  profileId: string | null;
  profileName: string | null;
  profileStatus: SessionInfo['profileStatus'];
}

/** Contas do portal (só o Host enxerga). */
export async function listPortalUsers(jwt: string): Promise<PortalUser[]> {
  return request<PortalUser[]>('/api/session/users', jwt);
}

/** Muda o papel de uma conta, bloqueia o acesso ou a liga a um cadastro (null desliga). */
export async function updatePortalUser(
  userId: number,
  data: { roleType?: PortalRoleType; blocked?: boolean; profileId?: string | null },
  jwt: string,
): Promise<PortalUser> {
  return request<PortalUser>(`/api/session/users/${userId}`, jwt, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/** Convida alguém: cria a conta e devolve o código do link em que a pessoa escolhe a senha. */
export async function invitePortalUser(
  data: { email: string; name?: string; memberId?: string; roleType: PortalRoleType },
  jwt: string,
): Promise<{ user: PortalUser; code: string }> {
  return request('/api/session/invites', jwt, { method: 'POST', body: JSON.stringify(data) });
}

/** Código novo para quem esqueceu a senha; o anterior deixa de valer. */
export async function createAccessLink(userId: number, jwt: string): Promise<{ code: string }> {
  return request(`/api/session/users/${userId}/access-link`, jwt, { method: 'POST' });
}

/** Quem está logado e se pode auditar (ver backend/src/api/session). */
export async function fetchSessionInfo(jwt: string): Promise<SessionInfo> {
  return request<SessionInfo>('/api/session/me', jwt);
}

/*
 * Cadastro recusado (desfecho final): a pessoa recebe o aviso por e-mail e a
 * conta, o cadastro e o que ela enviou são excluídos. Só para candidatos que
 * nunca foram aprovados — a regra vale no servidor.
 */
export async function refuseRegistration(documentId: string, reviewNote: string, jwt: string): Promise<void> {
  await request<{ refused: boolean }>(`/api/session/registrations/${encodeURIComponent(documentId)}/refuse`, jwt, {
    method: 'POST',
    body: JSON.stringify({ reviewNote }),
  });
}
