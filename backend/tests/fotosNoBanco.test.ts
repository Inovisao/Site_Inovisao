import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { provedorNoBanco, tipoSeguro, usarBanco } from '../src/utils/fotosNoBanco';

test('photos go to the database only when the disk cannot be trusted and there is no bucket', () => {
  assert.equal(usarBanco({ DATABASE_CLIENT: 'postgres' }), true);
  assert.equal(usarBanco({ DATABASE_CLIENT: 'postgres', R2_BUCKET: 'fotos' }), false);
  assert.equal(usarBanco({ DATABASE_CLIENT: 'sqlite' }), false);
  assert.equal(usarBanco({ DATABASE_CLIENT: 'sqlite', INOVISAO_FOTOS_NO_BANCO: 'true' }), true);
});

test('only images are served as what they claim to be', () => {
  assert.equal(tipoSeguro('image/webp'), 'image/webp');
  assert.equal(tipoSeguro('text/html'), 'application/octet-stream');
  assert.equal(tipoSeguro('image/png\r\nX: y'), 'application/octet-stream');
});

test('what is uploaded comes back byte by byte, and deleting removes it', async () => {
  const linhas = new Map<string, { chave: string; conteudo: string }>();
  const strapi = {
    log: { error: () => undefined },
    db: {
      connection: () => ({
        sum: async () => [{ total: [...linhas.values()].reduce((soma, linha) => soma + linha.conteudo.length, 0) }],
      }),
      query: () => ({
        findOne: async ({ where }: { where: { chave: string } }) => linhas.get(where.chave) ?? null,
        create: async ({ data }: { data: { chave: string; conteudo: string } }) => linhas.set(data.chave, data),
        deleteMany: async ({ where }: { where: { chave: string } }) => linhas.delete(where.chave),
      }),
    },
  };
  const provedor = provedorNoBanco(strapi as never);
  const bytes = Buffer.from([0, 255, 137, 80, 78, 71]);
  const arquivo: { hash: string; ext: string; mime: string; url?: string; stream: Readable } = {
    hash: 'foto_1',
    ext: '.png',
    mime: 'image/png',
    stream: Readable.from([bytes.subarray(0, 2), bytes.subarray(2)]),
  };

  await provedor.uploadStream(arquivo);
  assert.equal(arquivo.url, '/api/arquivos/foto_1.png');
  assert.deepEqual(Buffer.from(linhas.get('foto_1.png')!.conteudo, 'base64'), bytes);

  await provedor.delete(arquivo);
  assert.equal(linhas.size, 0);
});
