import { expect, test, type APIRequestContext } from '@playwright/test';
import { comToken } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';

/*
 * O que uma conta comum tenta fazer direto na API, sem passar pelas telas.
 * Qualquer pessoa cria uma conta; nada aqui pode depender de boa-fé.
 */

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const imagem = { name: 'p.png', mimeType: 'image/png', buffer: PIXEL };
const com = (jwt: string) => ({ headers: { Authorization: `Bearer ${jwt}` } });
const SENHA = 'Senha-Teste#123';

type Conta = { id: number; jwt: string; email: string };
async function novaConta(request: APIRequestContext): Promise<Conta> {
  const marca = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const email = `seg.${marca}@exemplo.test`;
  const resposta = await request.post(`${API}/api/auth/local/register`, { data: { username: `seg.${marca}`, email, password: SENHA } });
  expect(resposta.ok(), await resposta.text()).toBeTruthy();
  const { jwt, user } = await resposta.json();
  return { id: user.id, jwt, email };
}

const encerrar = (request: APIRequestContext, id: number) =>
  request.put(`${API}/api/session/users/${id}`, { data: { blocked: true }, ...comToken('host') });

const perfil = (extra: Record<string, unknown> = {}) => ({
  data: {
    data: { name: 'Conta de Teste', sex: 'undisclosed', status: 'current', category: 'volunteers', bioOptOut: true, birthDateHidden: true, researchArea: 'Visão', ...extra },
  },
});

const fotoPublicada = async (request: APIRequestContext) => {
  const { data } = await (await request.get(`${API}/api/members?populate=photo`)).json();
  const pessoa = data.find((item: { photo?: { id: number } }) => item.photo?.id);
  return { pessoa: pessoa.documentId as string, foto: pessoa.photo as { id: number; url: string } };
};
const enviarFoto = async (request: APIRequestContext, jwt: string) => {
  const envio = await request.post(`${API}/api/upload`, { multipart: { files: imagem }, ...com(jwt) });
  expect(envio.ok(), await envio.text()).toBeTruthy();
  return (await envio.json())[0].id as number;
};

test('ninguém troca a foto de outra pessoa pelo envio de imagens', async ({ request }) => {
  const conta = await novaConta(request);
  try {
    const { pessoa, foto } = await fotoPublicada(request);
    const trocar = await request.post(`${API}/api/upload?id=${foto.id}`, { multipart: { files: imagem }, ...com(conta.jwt) });
    expect(trocar.status()).toBe(403);
    const prender = await request.post(`${API}/api/upload`, {
      multipart: { files: imagem, ref: 'api::member.member', refId: pessoa, field: 'photo' },
      ...com(conta.jwt),
    });
    expect(prender.status()).toBe(403);
    const svg = await request.post(`${API}/api/upload`, {
      multipart: { files: { name: 'x.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') } },
      ...com(conta.jwt),
    });
    expect(svg.status()).toBe(400);
    expect((await fotoPublicada(request)).foto.id).toBe(foto.id);
  } finally {
    await encerrar(request, conta.id);
  }
});

test('excluir o próprio cadastro não apaga a foto de outra pessoa', async ({ request }) => {
  const conta = await novaConta(request);
  try {
    const { foto } = await fotoPublicada(request);
    const criado = await request.post(`${API}/api/members`, { ...perfil({ photo: foto.id }), ...com(conta.jwt) });
    expect(criado.ok(), await criado.text()).toBeTruthy();
    const id = (await criado.json()).data.documentId;
    expect((await request.delete(`${API}/api/members/${id}`, com(conta.jwt))).ok()).toBeTruthy();

    const url = foto.url.startsWith('http') ? foto.url : `${API}${foto.url}`;
    expect((await request.get(`${url}?t=${Date.now()}`)).ok()).toBeTruthy();
    expect((await fotoPublicada(request)).foto.id).toBe(foto.id);
  } finally {
    await encerrar(request, conta.id);
  }
});

test('o cadastro não torna ninguém dono de projeto nem orientador dos outros', async ({ request }) => {
  const conta = await novaConta(request);
  let id: string | undefined;
  try {
    const projetos = async () =>
      (await (await request.get(`${API}/api/projects?populate=owner&sort=title`)).json()).data.map(
        (item: { documentId: string; owner?: { documentId: string } }) => [item.documentId, item.owner?.documentId ?? null],
      ) as Array<[string, string | null]>;
    const { data: pessoas } = await (await request.get(`${API}/api/members?populate=advisor`)).json();
    const alvo = pessoas.find((item: { advisor?: { documentId: string } }) => item.advisor);
    const antes = await projetos();

    const criado = await request.post(`${API}/api/members`, {
      ...perfil({ photo: await enviarFoto(request, conta.jwt), ownedProjects: { set: antes.map(([projeto]) => projeto) }, advisees: { set: [alvo.documentId] } }),
      ...com(conta.jwt),
    });
    expect(criado.ok(), await criado.text()).toBeTruthy();
    id = (await criado.json()).data.documentId;

    expect(await projetos()).toEqual(antes);
    const depois = await (await request.get(`${API}/api/members/${alvo.documentId}?populate=advisor`)).json();
    expect(depois.data.advisor.documentId).toBe(alvo.advisor.documentId);
  } finally {
    if (id) await request.delete(`${API}/api/members/${id}`, comToken('host'));
    await encerrar(request, conta.id);
  }
});

test('quem o Host tirou do portal não volta sozinho', async ({ request }) => {
  const conta = await novaConta(request);
  let id: string | undefined;
  const papel = async () => (await (await request.get(`${API}/api/session/me`, com(conta.jwt))).json()) as { roleType: string; accessGranted: boolean };
  try {
    const criado = await request.post(`${API}/api/members`, { ...perfil({ photo: await enviarFoto(request, conta.jwt) }), ...com(conta.jwt) });
    expect(criado.ok(), await criado.text()).toBeTruthy();
    id = (await criado.json()).data.documentId;
    const aprovar = await request.put(`${API}/api/members/${id}`, { data: { data: { submissionStatus: 'approved' } }, ...comToken('host') });
    expect(aprovar.ok(), await aprovar.text()).toBeTruthy();
    expect(await papel()).toMatchObject({ roleType: 'authenticated', accessGranted: true });

    await request.put(`${API}/api/session/users/${conta.id}`, { data: { roleType: 'candidate' }, ...comToken('host') });
    expect((await papel()).accessGranted).toBe(false);
    await request.put(`${API}/api/members/${id}`, { data: { data: { trailProgress: [] } }, ...com(conta.jwt) });
    await request.put(`${API}/api/members/${id}`, { data: { data: { researchArea: 'Outra' } }, ...com(conta.jwt) });
    expect(await papel()).toMatchObject({ roleType: 'candidate', accessGranted: false });
  } finally {
    if (id) await request.delete(`${API}/api/members/${id}`, comToken('host'));
    await encerrar(request, conta.id);
  }
});

test('o link de acesso derruba quem já estava na conta', async ({ request }) => {
  const conta = await novaConta(request);
  const sessao = (jwt: string) => request.get(`${API}/api/session/me`, com(jwt));
  try {
    expect((await sessao(conta.jwt)).ok()).toBeTruthy();
    // O token guarda segundos: sem a espera, a troca cairia no mesmo segundo do cadastro.
    await new Promise((pronto) => setTimeout(pronto, 1100));
    const link = await request.post(`${API}/api/session/users/${conta.id}/access-link`, comToken('host'));
    expect(link.ok(), await link.text()).toBeTruthy();
    const { code } = await link.json();

    expect((await sessao(conta.jwt)).ok()).toBeFalsy();
    const entrar = (password: string) => request.post(`${API}/api/auth/local`, { data: { identifier: conta.email, password } });
    expect((await entrar(SENHA)).status()).toBe(400);

    const nova = 'Outra-Senha#456';
    const trocar = await request.post(`${API}/api/auth/reset-password`, { data: { code, password: nova, passwordConfirmation: nova } });
    expect(trocar.ok(), await trocar.text()).toBeTruthy();
    expect((await sessao((await trocar.json()).jwt)).ok()).toBeTruthy();
    expect((await entrar(nova)).ok()).toBeTruthy();
  } finally {
    await encerrar(request, conta.id);
  }
});
