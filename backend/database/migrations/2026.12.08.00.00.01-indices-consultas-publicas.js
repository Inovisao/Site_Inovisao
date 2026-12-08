'use strict';

/**
 * Índices das consultas que o site e o portal realmente fazem.
 *
 * O Strapi cria as tabelas sozinho, mas só indexa o que ele mesmo precisa
 * (document_id/locale/published_at e as chaves estrangeiras). As consultas
 * desta aplicação não aparecem em nenhuma delas: em SQLite o banco é pequeno e
 * a varredura completa passa desapercebida, em Postgres de produção cada página
 * do site vira um sequential scan sobre a tabela inteira.
 *
 * Cada índice abaixo copia uma consulta de verdade — o filtro primeiro, depois
 * as colunas de ordenação na mesma ordem e no mesmo sentido, para o banco
 * conseguir atender filtro e ordenação de uma só leitura.
 *
 * A lista é exportada porque backend/tests/migrations.test.ts a confere (nomes
 * únicos, nada acima do limite de identificador do Postgres, nenhuma coluna
 * inventada).
 */

/**
 * @typedef {{ tabela: string, nome: string, colunas: string[], porque: string }} Indice
 */

/** @type {Indice[]} */
const INDICES = [
  // frontend/src/lib/strapi.ts → fetchMembers:
  // filters[submissionStatus]=approved & sort=displayOrder:asc,name:asc
  {
    tabela: 'members',
    nome: 'members_submission_status_display_order_name_idx',
    colunas: ['submission_status', 'display_order', 'name'],
    porque: 'lista pública de integrantes: filtro de aprovação e as duas chaves de ordenação',
  },
  // backend/src/utils/submission.ts → restrictReads/ensureOwnership: o portal
  // lê as próprias submissões (e as da equipe) por nome de usuário.
  {
    tabela: 'members',
    nome: 'members_submitted_by_username_idx',
    colunas: ['submitted_by_username'],
    porque: 'portal: as submissões de quem está logado e as da equipe do coordenador',
  },

  // fetchProjects: filters[submissionStatus]=approved & sort=displayOrder:asc,title:asc
  {
    tabela: 'projects',
    nome: 'projects_submission_status_display_order_title_idx',
    colunas: ['submission_status', 'display_order', 'title'],
    porque: 'lista pública de projetos: filtro de aprovação e as duas chaves de ordenação',
  },
  {
    tabela: 'projects',
    nome: 'projects_submitted_by_username_idx',
    colunas: ['submitted_by_username'],
    porque: 'portal: os projetos de quem está logado',
  },

  // fetchPublications: filters[submissionStatus]=approved & sort=year:desc,displayOrder:asc.
  // O sentido de cada coluna importa: ordenação em sentidos trocados não é
  // atendida por um índice de sentido único.
  {
    tabela: 'publications',
    nome: 'publications_submission_status_year_display_order_idx',
    colunas: ['submission_status', 'year DESC', 'display_order'],
    porque: 'lista pública de publicações: ano decrescente e, no empate, a ordem definida à mão',
  },
  {
    tabela: 'publications',
    nome: 'publications_submitted_by_username_idx',
    colunas: ['submitted_by_username'],
    porque: 'portal: as publicações de quem está logado e as dos orientandos do coordenador',
  },

  // fetchEvents: sort=startsAt:asc. A agenda é interna e não passa por
  // auditoria — não existe submission_status aqui.
  {
    tabela: 'events',
    nome: 'events_starts_at_idx',
    colunas: ['starts_at'],
    porque: 'agenda ordenada por data',
  },
  {
    tabela: 'events',
    nome: 'events_submitted_by_username_idx',
    colunas: ['submitted_by_username'],
    porque: 'dono do compromisso: só quem criou, ou o Host, edita e apaga',
  },

  // A trilha também não passa por auditoria: só é ordenada por displayOrder.
  {
    tabela: 'trail_steps',
    nome: 'trail_steps_display_order_idx',
    colunas: ['display_order'],
    porque: 'etapas da trilha na ordem definida por quem coordena',
  },
  {
    tabela: 'trail_steps',
    nome: 'trail_steps_submitted_by_username_idx',
    colunas: ['submitted_by_username'],
    porque: 'dono da etapa, para a regra de edição',
  },
];

/*
 * SQL cru em vez do construtor do Knex porque ele não oferece IF NOT EXISTS, e
 * sem IF NOT EXISTS a migration quebraria ao rodar sobre um banco que já tem os
 * índices.
 *
 * Aspas duplas nos identificadores: é a citação que SQLite e Postgres aceitam.
 */
const comoColuna = (coluna) => {
  const [nome, sentido] = coluna.split(' ');
  return sentido ? `"${nome}" ${sentido}` : `"${nome}"`;
};

const sqlCria = (indice) =>
  `CREATE INDEX IF NOT EXISTS "${indice.nome}" ON "${indice.tabela}" (${indice.colunas
    .map(comoColuna)
    .join(', ')})`;

const sqlApaga = (indice) => `DROP INDEX IF EXISTS "${indice.nome}"`;

/**
 * Cria os índices que faltarem e devolve o que ficou pendente por a tabela
 * ainda não existir.
 *
 * ATENÇÃO à ordem de subida do Strapi 5: o diretório database/migrations roda
 * ANTES da criação das tabelas — em @strapi/database, schema.sync() chama
 * migrations.up() e só então syncSchema(). Num banco vazio (uma base nova de
 * produção, por exemplo) esta migration é executada quando nenhuma tabela de
 * conteúdo existe ainda, é marcada como concluída em strapi_migrations e não
 * roda de novo. Por isso ela não é a única porta:
 *
 *  - scripts/migrar-banco.sh aplica esta mesma lista DEPOIS do import, que é o
 *    caminho de ida para produção;
 *  - num banco que já tem as tabelas (o SQLite de desenvolvimento, ou um
 *    Postgres já subido uma vez) a migration cria tudo normalmente.
 *
 * Nada é engolido em silêncio: o que ficar pendente é dito no log, com o nome
 * do script que resolve.
 */
async function criarIndices(knex) {
  const pendentes = [];

  for (const indice of INDICES) {
    if (!(await knex.schema.hasTable(indice.tabela))) {
      pendentes.push(indice.nome);
      continue;
    }
    await knex.raw(sqlCria(indice));
  }

  return pendentes;
}

async function up(knex) {
  const pendentes = await criarIndices(knex);

  if (pendentes.length > 0) {
    // Avisar e deixar a subida seguir: derrubar a aplicação aqui impediria o
    // Strapi de criar justamente as tabelas que estão faltando.
    console.warn(
      `[indices] ${pendentes.length} índice(s) não criado(s) porque as tabelas ainda não existem ` +
        `(primeira subida deste banco): ${pendentes.join(', ')}. ` +
        'Aplique com scripts/migrar-banco.sh ou veja docs/banco.md.',
    );
  }
}

async function down(knex) {
  for (const indice of INDICES) {
    await knex.raw(sqlApaga(indice));
  }
}

module.exports = { up, down, criarIndices, INDICES, sqlCria, sqlApaga };
