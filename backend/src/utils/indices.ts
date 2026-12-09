import fs from 'fs';
import path from 'path';
import type { Core } from '@strapi/strapi';

/**
 * Garante os índices depois que as tabelas existem.
 *
 * A migration que os descreve (database/migrations/*indices*) roda ANTES de o
 * Strapi criar as tabelas: numa base nova — justamente a de produção — ela não
 * encontra nada para indexar, avisa, e é marcada como concluída, de modo que
 * nunca mais roda. O resultado seria o pior possível: o banco grande, o do
 * laboratório inteiro, sem nenhum dos índices que as consultas do site pedem.
 *
 * Por isso a mesma lista é aplicada aqui, no bootstrap, quando as tabelas já
 * foram criadas. É idempotente (CREATE INDEX IF NOT EXISTS), então repetir não
 * custa nada, e a lista continua morando num lugar só: a migration.
 */
const PASTA = path.resolve(process.cwd(), 'database', 'migrations');

interface MigrationDeIndices {
  INDICES: Array<{ nome: string }>;
  criarIndices: (knex: unknown) => Promise<string[]>;
}

function carregar(): MigrationDeIndices | null {
  if (!fs.existsSync(PASTA)) return null;
  const arquivo = fs.readdirSync(PASTA).find((nome) => nome.includes('indices') && nome.endsWith('.js'));
  if (!arquivo) return null;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require(path.join(PASTA, arquivo)) as MigrationDeIndices;
}

export async function ensureIndices(strapi: Core.Strapi): Promise<void> {
  let migration: MigrationDeIndices | null = null;
  try {
    migration = carregar();
  } catch (erro) {
    strapi.log.warn(`[indices] não foi possível ler a lista de índices: ${(erro as Error).message}`);
    return;
  }
  if (!migration?.criarIndices) return;

  try {
    const pendentes = await migration.criarIndices(strapi.db.connection);
    if (pendentes.length > 0) {
      strapi.log.warn(`[indices] ainda faltam: ${pendentes.join(', ')}`);
      return;
    }
    strapi.log.info(`[indices] ${migration.INDICES.length} índice(s) conferido(s).`);
  } catch (erro) {
    // Índice é desempenho, não correção: avisar e deixar a aplicação subir.
    strapi.log.warn(`[indices] falha ao criar: ${(erro as Error).message}`);
  }
}
