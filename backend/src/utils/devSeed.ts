import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import type { Core } from '@strapi/strapi';
import { CANDIDATE_ROLE_TYPE, COORDINATOR_ROLE_TYPE } from './submission';

/**
 * Dados de demonstração para desenvolvimento local.
 *
 * Só roda fora de produção, com INOVISAO_DEV_SEED_ENABLED=true e enquanto não
 * existir nenhum integrante cadastrado — nunca sobrescreve o que já está no
 * banco. Cobre todas as opções do cadastro para dar o que ver em cada parte da
 * área de integrantes: as quatro categorias, os quatro estágios de pesquisador,
 * os três valores de sexo, atuais e egressos, pendentes, aprovados e recusados,
 * nascimento e bio ocultos, todos os tipos de link, orientador/orientandos,
 * projetos como responsável e como participante, e foto com recorte.
 *
 * As contas de demonstração (uma por persona do dock) usam a mesma senha da
 * conta local de desenvolvimento (INOVISAO_DEV_ADMIN_PASSWORD).
 */

export const DEV_SEED_ENABLED_ENV = 'INOVISAO_DEV_SEED_ENABLED';

export const DEMO_USERS = {
  candidate: { username: 'demo.candidata', email: 'demo.candidata@inovisao.local' },
  member: { username: 'demo.integrante', email: 'demo.integrante@inovisao.local' },
  coordinator: { username: 'demo.coordenador', email: 'demo.coordenador@inovisao.local' },
} as const;

type DemoPersona = keyof typeof DEMO_USERS;

interface SeedMember {
  key: string;
  name: string;
  sex: 'male' | 'female' | 'undisclosed';
  status: 'current' | 'former';
  category?: 'coordinator' | 'researchers' | 'volunteers' | 'collaborators';
  researcherStage?: 'undergraduate' | 'masters' | 'doctorate' | 'postdoc';
  role?: string;
  roleEn?: string;
  researchArea?: string;
  researchAreaEn?: string;
  academicBackground?: string;
  academicBackgroundEn?: string;
  bio?: string;
  bioEn?: string;
  bioOptOut?: boolean;
  birthDate?: string;
  birthDateHidden?: boolean;
  startDate?: string;
  endDate?: string;
  links?: Array<{ kind: string; label: string; href: string }>;
  displayOrder?: number;
  photoPosition?: string;
  submissionStatus: 'pending' | 'approved' | 'rejected';
  reviewNote?: string;
  advisor?: string;
  // Persona do dock dona deste cadastro (submittedBy).
  owner?: DemoPersona;
  // Cor de fundo do avatar gerado.
  hue: number;
}

const MEMBERS: SeedMember[] = [
  {
    key: 'hemerson',
    name: 'Hemerson Pistori',
    sex: 'male',
    status: 'current',
    category: 'coordinator',
    role: 'Coordenador do laboratório',
    roleEn: 'Lab coordinator',
    researchArea: 'Visão computacional aplicada ao agronegócio',
    researchAreaEn: 'Computer vision applied to agribusiness',
    bio: 'Coordena o Inovisão desde a fundação. Orienta mestrandos e doutorandos em visão computacional, aprendizado de máquina e aplicações no agronegócio e na saúde.',
    bioEn: 'Has coordinated Inovisão since its foundation. Advises master and doctoral students in computer vision, machine learning and applications in agribusiness and health.',
    birthDate: '1970-03-12',
    links: [
      { kind: 'lattes', label: 'Lattes', href: 'http://lattes.cnpq.br/0000000000000001' },
      { kind: 'orcid', label: 'ORCID', href: 'https://orcid.org/0000-0001-0000-0001' },
      { kind: 'github', label: 'GitHub', href: 'https://github.com/inovisao' },
      { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/inovisao' },
      { kind: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/@inovisao' },
      { kind: 'website', label: 'Site pessoal', href: 'https://www.ucdb.br/inovisao' },
    ],
    displayOrder: 1,
    photoPosition: '50% 30%',
    submissionStatus: 'approved',
    owner: 'coordinator',
    hue: 210,
  },
  {
    key: 'marcia',
    name: 'Márcia Ferreira Cristaldo',
    sex: 'female',
    status: 'current',
    category: 'researchers',
    researcherStage: 'postdoc',
    role: 'Pesquisadora de pós-doutorado',
    roleEn: 'Postdoctoral researcher',
    researchArea: 'Sensoriamento remoto e aprendizado profundo',
    researchAreaEn: 'Remote sensing and deep learning',
    bio: 'Investiga redes neurais profundas para classificação de imagens de satélite e drones em áreas de pastagem, com foco em detecção de degradação.',
    bioEn: 'Investigates deep neural networks for classifying satellite and drone imagery of pasture areas, focusing on degradation detection.',
    birthDate: '1985-07-22',
    links: [
      { kind: 'orcid', label: 'ORCID', href: 'https://orcid.org/0000-0002-0000-0002' },
      { kind: 'lattes', label: 'Lattes', href: 'http://lattes.cnpq.br/0000000000000002' },
    ],
    displayOrder: 2,
    submissionStatus: 'approved',
    advisor: 'hemerson',
    hue: 330,
  },
  {
    key: 'rafael',
    name: 'Rafael Gomes Mantovani',
    sex: 'male',
    status: 'current',
    category: 'researchers',
    researcherStage: 'doctorate',
    role: 'Doutorando em Ciência da Computação',
    roleEn: 'PhD student in Computer Science',
    researchArea: 'Segmentação de imagens médicas',
    researchAreaEn: 'Medical image segmentation',
    bio: 'Desenvolve modelos de segmentação para exames de ultrassom e ressonância, em parceria com o hospital universitário.',
    bioEn: 'Develops segmentation models for ultrasound and MRI exams, in partnership with the university hospital.',
    birthDate: '1992-11-05',
    links: [
      { kind: 'github', label: 'GitHub', href: 'https://github.com/rafaelmantovani' },
      { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/rafaelmantovani' },
    ],
    displayOrder: 3,
    photoPosition: '50% 20%',
    submissionStatus: 'approved',
    advisor: 'hemerson',
    owner: 'member',
    hue: 150,
  },
  {
    key: 'juliana',
    name: 'Juliana Alves Prado',
    sex: 'female',
    status: 'current',
    category: 'researchers',
    researcherStage: 'masters',
    role: 'Mestranda em Desenvolvimento Local',
    roleEn: 'Master student in Local Development',
    researchArea: 'Contagem de gado por imagens aéreas',
    researchAreaEn: 'Cattle counting from aerial imagery',
    bio: 'Trabalha com detecção de objetos em imagens de drone para contagem automática de rebanho em fazendas do Pantanal.',
    bioEn: 'Works on object detection in drone imagery for automatic herd counting on Pantanal farms.',
    birthDateHidden: true,
    links: [
      { kind: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/juliana.prado' },
      { kind: 'lattes', label: 'Lattes', href: 'http://lattes.cnpq.br/0000000000000004' },
    ],
    displayOrder: 4,
    submissionStatus: 'approved',
    advisor: 'hemerson',
    hue: 30,
  },
  {
    key: 'lucas',
    name: 'Lucas Oliveira Santos',
    sex: 'male',
    status: 'current',
    category: 'researchers',
    researcherStage: 'undergraduate',
    role: 'Bolsista PIBIC',
    roleEn: 'PIBIC scholarship holder',
    researchArea: 'Classificação de folhas de soja',
    researchAreaEn: 'Soybean leaf classification',
    bio: 'Aluno de Engenharia de Computação. Anota bases de imagens e treina classificadores para identificar doenças em folhas de soja.',
    bioEn: 'Computer Engineering student. Annotates image datasets and trains classifiers to identify diseases in soybean leaves.',
    birthDate: '2003-02-14',
    links: [{ kind: 'github', label: 'GitHub', href: 'https://github.com/lucasoliveira' }],
    displayOrder: 5,
    submissionStatus: 'approved',
    advisor: 'marcia',
    hue: 100,
  },
  {
    key: 'sam',
    name: 'Sam Nakamura',
    sex: 'undisclosed',
    status: 'current',
    category: 'volunteers',
    role: 'Voluntário de pesquisa',
    roleEn: 'Research volunteer',
    researchArea: 'Anotação de dados e visão computacional',
    researchAreaEn: 'Data annotation and computer vision',
    bioOptOut: true,
    birthDateHidden: true,
    links: [{ kind: 'other', label: 'Portfólio', href: 'https://sam-nakamura.dev' }],
    displayOrder: 6,
    submissionStatus: 'approved',
    hue: 270,
  },
  {
    key: 'beatriz',
    name: 'Beatriz Lima Carvalho',
    sex: 'female',
    status: 'current',
    category: 'collaborators',
    role: 'Pesquisadora colaboradora (Embrapa Gado de Corte)',
    roleEn: 'Collaborating researcher (Embrapa Beef Cattle)',
    researchArea: 'Fenotipagem de bovinos por imagem',
    researchAreaEn: 'Image-based cattle phenotyping',
    bio: 'Pesquisadora da Embrapa que colabora com o laboratório em projetos de fenotipagem automática de bovinos de corte.',
    bioEn: 'Embrapa researcher collaborating with the lab on automatic phenotyping of beef cattle.',
    birthDate: '1979-09-30',
    links: [
      { kind: 'orcid', label: 'ORCID', href: 'https://orcid.org/0000-0003-0000-0007' },
      { kind: 'website', label: 'Embrapa', href: 'https://www.embrapa.br/gado-de-corte' },
    ],
    displayOrder: 7,
    submissionStatus: 'approved',
    hue: 190,
  },
  {
    key: 'ana',
    name: 'Ana Clara Ribeiro',
    sex: 'female',
    status: 'current',
    category: 'researchers',
    researcherStage: 'undergraduate',
    role: 'Aluna de iniciação científica',
    roleEn: 'Undergraduate research student',
    researchArea: 'Reconhecimento de espécies de peixes',
    researchAreaEn: 'Fish species recognition',
    bio: 'Recém-chegada ao laboratório. Está montando uma base de imagens de peixes do Pantanal para treinar um classificador.',
    bioEn: 'Recently joined the lab. Is building an image dataset of Pantanal fish to train a classifier.',
    birthDate: '2004-06-18',
    links: [{ kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/anaclararibeiro' }],
    displayOrder: 8,
    submissionStatus: 'pending',
    advisor: 'hemerson',
    owner: 'candidate',
    hue: 350,
  },
  {
    key: 'pedro',
    name: 'Pedro Henrique Souza',
    sex: 'male',
    status: 'current',
    category: 'volunteers',
    role: 'Voluntário',
    roleEn: 'Volunteer',
    researchArea: 'Visão computacional',
    researchAreaEn: 'Computer vision',
    bio: 'Cadastro de exemplo recusado pela auditoria: faltam detalhes sobre a atuação no laboratório.',
    bioEn: 'Sample registration rejected by the audit: it lacks details about the work in the lab.',
    birthDate: '2001-12-01',
    links: [],
    displayOrder: 9,
    submissionStatus: 'rejected',
    reviewNote: 'Complete a área de pesquisa e a bio com o que você faz no laboratório antes de reenviar.',
    hue: 60,
  },
  {
    key: 'carla',
    name: 'Carla Regina Nunes',
    sex: 'female',
    status: 'former',
    academicBackground: 'Doutora em Ciência da Computação (UFMS)',
    academicBackgroundEn: 'PhD in Computer Science (UFMS)',
    bio: 'Defendeu doutorado no laboratório com uma tese sobre detecção de plantas daninhas. Hoje é professora na UFGD.',
    bioEn: 'Completed her PhD in the lab with a thesis on weed detection. Currently a professor at UFGD.',
    birthDate: '1988-04-09',
    startDate: '2015-03-01',
    endDate: '2020-12-15',
    links: [
      { kind: 'lattes', label: 'Lattes', href: 'http://lattes.cnpq.br/0000000000000010' },
      { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/carlanunes' },
    ],
    displayOrder: 10,
    submissionStatus: 'approved',
    hue: 290,
  },
  {
    key: 'diego',
    name: 'Diego Martins Rocha',
    sex: 'male',
    status: 'former',
    academicBackground: 'Mestre em Desenvolvimento Local (UCDB)',
    academicBackgroundEn: 'MSc in Local Development (UCDB)',
    bioOptOut: true,
    birthDateHidden: true,
    startDate: '2018-08-01',
    endDate: '2021-07-30',
    links: [{ kind: 'github', label: 'GitHub', href: 'https://github.com/diegorocha' }],
    displayOrder: 11,
    submissionStatus: 'approved',
    hue: 20,
  },
  {
    key: 'tais',
    name: 'Taís Moreira',
    sex: 'undisclosed',
    status: 'former',
    academicBackground: 'Graduação em Engenharia de Computação (UCDB)',
    academicBackgroundEn: 'BSc in Computer Engineering (UCDB)',
    bio: 'Bolsista PIBIC por dois anos, trabalhou na primeira versão do sistema de contagem de gado.',
    bioEn: 'PIBIC scholarship holder for two years, worked on the first version of the cattle counting system.',
    birthDate: '1999-10-25',
    startDate: '2019-03-01',
    endDate: '2021-02-28',
    links: [],
    displayOrder: 12,
    submissionStatus: 'pending',
    hue: 240,
  },
];

interface SeedProject {
  key: string;
  title: string;
  titleEn: string;
  category: 'computerVision' | 'pibicArticles' | 'appliedResearch' | 'extension';
  summary: string;
  summaryEn: string;
  owner: string;
  team: string[];
  submissionStatus: 'pending' | 'approved' | 'rejected';
}

const PROJECTS: SeedProject[] = [
  {
    key: 'gado',
    title: 'Contagem automática de gado por drone',
    titleEn: 'Automatic cattle counting by drone',
    category: 'computerVision',
    summary: 'Detecção e contagem de bovinos em imagens aéreas de fazendas do Pantanal.',
    summaryEn: 'Detection and counting of cattle in aerial imagery of Pantanal farms.',
    owner: 'hemerson',
    team: ['juliana', 'beatriz', 'tais'],
    submissionStatus: 'approved',
  },
  {
    key: 'soja',
    title: 'Doenças em folhas de soja',
    titleEn: 'Soybean leaf diseases',
    category: 'pibicArticles',
    summary: 'Classificador de doenças foliares a partir de fotos de celular no campo.',
    summaryEn: 'Leaf disease classifier from phone photos taken in the field.',
    owner: 'marcia',
    team: ['lucas', 'sam'],
    submissionStatus: 'approved',
  },
  {
    key: 'ultrassom',
    title: 'Segmentação de exames de ultrassom',
    titleEn: 'Ultrasound exam segmentation',
    category: 'appliedResearch',
    summary: 'Modelos de segmentação em parceria com o hospital universitário.',
    summaryEn: 'Segmentation models in partnership with the university hospital.',
    owner: 'rafael',
    team: ['hemerson'],
    submissionStatus: 'pending',
  },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .filter((_, index, parts) => index === 0 || index === parts.length - 1)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

/** Avatar SVG com iniciais: dá cara aos cards sem depender de imagens no repositório. */
function avatarSvg(member: SeedMember): string {
  const bg = `hsl(${member.hue} 55% 42%)`;
  const accent = `hsl(${(member.hue + 40) % 360} 65% 62%)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800" viewBox="0 0 640 800">
  <rect width="640" height="800" fill="${bg}"/>
  <circle cx="320" cy="270" r="150" fill="${accent}" opacity="0.9"/>
  <path d="M60 800c0-190 116-320 260-320s260 130 260 320z" fill="${accent}" opacity="0.9"/>
  <text x="320" y="310" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="120" font-weight="700" fill="#ffffff">${initials(member.name)}</text>
</svg>`;
}

async function uploadAvatar(strapi: Core.Strapi, member: SeedMember): Promise<number | null> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'inovisao-seed-'));
  const filePath = path.join(dir, `${member.key}.svg`);
  try {
    const svg = avatarSvg(member);
    await fs.writeFile(filePath, svg, 'utf8');
    const [file] = await strapi.plugin('upload').service('upload').upload({
      data: { fileInfo: { name: `${member.key}.svg`, alternativeText: member.name } },
      files: { filepath: filePath, path: filePath, originalFilename: `${member.key}.svg`, name: `${member.key}.svg`, mimetype: 'image/svg+xml', type: 'image/svg+xml', size: Buffer.byteLength(svg) },
    });
    return file?.id ?? null;
  } catch (error) {
    strapi.log.warn(`Seed: não foi possível enviar o avatar de ${member.name}: ${(error as Error).message}`);
    return null;
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

async function ensureDemoUser(strapi: Core.Strapi, persona: DemoPersona, password: string) {
  const roleType = persona === 'coordinator' ? COORDINATOR_ROLE_TYPE : CANDIDATE_ROLE_TYPE;
  const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: roleType } });
  const { username, email } = DEMO_USERS[persona];
  const existing = await strapi.query('plugin::users-permissions.user').findOne({ where: { username } });
  if (existing) return existing;

  return strapi.plugin('users-permissions').service('user').add({
    username,
    email,
    password,
    provider: 'local',
    confirmed: true,
    blocked: false,
    role: role?.id,
  });
}

export async function seedDevData(strapi: Core.Strapi, password: string | undefined) {
  if (process.env.NODE_ENV === 'production' || process.env[DEV_SEED_ENABLED_ENV] !== 'true') return;

  const count = await strapi.db.query('api::member.member').count();
  if (count > 0) return;

  if (!password) {
    strapi.log.warn('Seed: INOVISAO_DEV_ADMIN_PASSWORD não foi definida; os dados de demonstração não foram criados.');
    return;
  }

  strapi.log.info('Seed: criando integrantes e projetos de demonstração…');

  const users: Partial<Record<DemoPersona, { id: number; username: string }>> = {};
  for (const persona of Object.keys(DEMO_USERS) as DemoPersona[]) {
    users[persona] = await ensureDemoUser(strapi, persona, password);
  }

  const reviewedAt = new Date().toISOString();
  const ids: Record<string, string> = {};

  // Orientadores primeiro, para a relação advisor apontar para um documentId existente.
  const ordered = [...MEMBERS].sort((a, b) => Number(Boolean(a.advisor)) - Number(Boolean(b.advisor)));
  for (const member of ordered) {
    const { key, advisor, owner, hue, ...fields } = member;
    const photo = await uploadAvatar(strapi, member);
    const user = owner ? users[owner] : undefined;
    const decided = member.submissionStatus !== 'pending';

    const created = await strapi.documents('api::member.member').create({
      data: {
        ...fields,
        photo,
        advisor: advisor ? ids[advisor] : null,
        submittedBy: user?.id ?? null,
        submittedByUsername: user?.username ?? null,
        accessGranted: member.submissionStatus === 'approved',
        reviewedAt: decided ? reviewedAt : null,
        reviewedByUsername: decided ? 'AdministradorProgramador' : null,
      } as never,
    });
    ids[key] = created.documentId;
  }

  for (const project of PROJECTS) {
    const { key, owner, team, ...fields } = project;
    const ownerMember = MEMBERS.find((member) => member.key === owner);
    const user = ownerMember?.owner ? users[ownerMember.owner] : undefined;
    const decided = project.submissionStatus !== 'pending';

    await strapi.documents('api::project.project').create({
      data: {
        ...fields,
        owner: ids[owner],
        team: team.map((memberKey) => ids[memberKey]),
        submittedBy: user?.id ?? null,
        submittedByUsername: user?.username ?? null,
        reviewedAt: decided ? reviewedAt : null,
        reviewedByUsername: decided ? 'AdministradorProgramador' : null,
      } as never,
    });
  }

  strapi.log.info(`Seed: ${MEMBERS.length} integrantes e ${PROJECTS.length} projetos criados.`);
}
