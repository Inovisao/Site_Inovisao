import assert from 'node:assert/strict';
import { test } from 'node:test';
import eventSchema from '../src/api/event/content-types/event/schema.json';
import memberSchema from '../src/api/member/content-types/member/schema.json';
import projectSchema from '../src/api/project/content-types/project/schema.json';
import publicationSchema from '../src/api/publication/content-types/publication/schema.json';
import trailStepSchema from '../src/api/trail-step/content-types/trail-step/schema.json';
// @ts-expect-error -- a migration é JavaScript puro (o Strapi carrega o diretório sem passar pelo TypeScript).
import { INDICES, sqlCria, sqlApaga } from '../database/migrations/2026.12.08.00.00.01-indices-consultas-publicas';

/*
 * A migration de índices não pode ser conferida por teste de unidade rodando
 * SQL — isso é feito à mão nos dois bancos (ver docs/banco.md). O que se
 * confere aqui é o que custa caro descobrir em produção: índice apontando para
 * coluna que não existe (a migration quebra a subida e o Strapi não sobe),
 * nome repetido ou acima do limite do Postgres, e índice que deixou de ser
 * idempotente.
 */

interface Indice {
  tabela: string;
  nome: string;
  colunas: string[];
  porque: string;
}

const indices = INDICES as Indice[];

// As colunas de verdade vêm dos schemas do Strapi, que é quem cria as tabelas.
// camelCase do schema vira snake_case no banco (members.submittedByUsername →
// submitted_by_username), e as relações não são coluna: moram em tabela de
// ligação própria, já indexada pelo Strapi.
const paraColuna = (atributo: string): string =>
  atributo.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`);

type Schema = { attributes: Record<string, { type: string }> };

const colunasDoSchema = (schema: Schema): Set<string> =>
  new Set(
    Object.entries(schema.attributes)
      .filter(([, atributo]) => atributo.type !== 'relation')
      .map(([nome]) => paraColuna(nome)),
  );

// Nome da tabela no banco → schema do Strapi que a define.
const SCHEMA_DA_TABELA: Record<string, Schema> = {
  members: memberSchema as Schema,
  projects: projectSchema as Schema,
  publications: publicationSchema as Schema,
  events: eventSchema as Schema,
  trail_steps: trailStepSchema as Schema,
};

test('todo índice aponta para tabela e coluna que o Strapi realmente cria', () => {
  for (const indice of indices) {
    const schema = SCHEMA_DA_TABELA[indice.tabela];
    assert.ok(schema, `tabela desconhecida no índice ${indice.nome}: ${indice.tabela}`);

    const existentes = colunasDoSchema(schema);
    for (const coluna of indice.colunas) {
      // "year DESC" é coluna mais sentido de ordenação.
      const [nome] = coluna.split(' ');
      assert.ok(
        existentes.has(nome),
        `${indice.nome} indexa ${indice.tabela}.${nome}, que não existe no schema do Strapi`,
      );
    }
  }
});

test('nenhum nome de índice se repete nem passa do limite do Postgres', () => {
  const vistos = new Set<string>();

  for (const indice of indices) {
    assert.ok(!vistos.has(indice.nome), `nome de índice repetido: ${indice.nome}`);
    vistos.add(indice.nome);
    // O Postgres corta identificador em 63 bytes: dois nomes longos que só
    // diferem no fim viram o mesmo índice e o segundo CREATE é ignorado.
    assert.ok(indice.nome.length <= 63, `${indice.nome} tem ${indice.nome.length} caracteres (máximo 63)`);
  }
});

test('o SQL gerado é idempotente nos dois sentidos', () => {
  for (const indice of indices) {
    assert.match(sqlCria(indice), /CREATE INDEX IF NOT EXISTS/);
    assert.match(sqlApaga(indice), /DROP INDEX IF EXISTS/);
  }
});

test('cada índice diz a que consulta serve', () => {
  for (const indice of indices) {
    assert.ok(indice.porque.trim().length > 0, `${indice.nome} não explica para que serve`);
    assert.ok(indice.colunas.length > 0, `${indice.nome} não tem coluna nenhuma`);
  }
});

test('as consultas públicas que filtram por aprovação têm o filtro na frente do índice', () => {
  // Um índice (display_order, submission_status) não serve à consulta do site:
  // o filtro de igualdade tem de ser o primeiro degrau.
  for (const tabela of ['members', 'projects', 'publications']) {
    const comStatus = indices.filter(
      (indice) => indice.tabela === tabela && indice.colunas.includes('submission_status'),
    );

    assert.equal(comStatus.length, 1, `${tabela} deveria ter exatamente um índice de lista pública`);
    assert.equal(
      comStatus[0].colunas[0],
      'submission_status',
      `em ${comStatus[0].nome} o filtro de aprovação precisa vir primeiro`,
    );
  }
});
