import assert from 'node:assert/strict';
import { test } from 'node:test';
import middlewares from '../config/middlewares';

/*
 * Quem pode falar com a API pelo navegador.
 *
 * O padrão do Strapi é liberar qualquer origem. A configuração troca isso por
 * uma lista, e é justamente o tipo de ajuste que alguém desfaz sem perceber ao
 * mexer na cadeia de middlewares — por isso o teste olha o valor final.
 */

const comAmbiente = (valores: Record<string, string>) => {
  const env = ((chave: string, padrao?: string) => valores[chave] ?? padrao ?? '') as never;
  const lista = middlewares({ env } as never);
  const cors = lista.find(
    (item): item is { name: string; config: { origin: string[] } } =>
      typeof item === 'object' && item.name === 'strapi::cors',
  );
  assert.ok(cors, 'a cadeia precisa continuar passando pelo CORS');
  return cors.config.origin;
};

test('production only accepts the origins the deploy declares', () => {
  const origens = comAmbiente({
    NODE_ENV: 'production',
    INOVISAO_SITE_ORIGINS: 'https://inovisao.exemplo.br, https://www.inovisao.exemplo.br',
  });

  assert.deepEqual(origens, ['https://inovisao.exemplo.br', 'https://www.inovisao.exemplo.br']);
  // Em produção é lista fixa, não função: nada decide por requisição.
  assert.equal(typeof origens, 'object');
});

test('production without the variable accepts nobody, instead of everybody', () => {
  assert.deepEqual(comAmbiente({ NODE_ENV: 'production' }), []);
});

test('development accepts any local address, whatever the port', () => {
  const decidir = comAmbiente({ NODE_ENV: 'development' }) as (ctx: unknown) => string[];
  assert.equal(typeof decidir, 'function');

  const pedir = (origin?: string) => decidir({ request: { header: { origin } } });
  // Porta diferente é o caso comum: o site de desenvolvimento muda de porta.
  assert.ok(pedir('http://localhost:4346').includes('http://localhost:4346'));
  assert.ok(pedir('http://127.0.0.1:5173').includes('http://127.0.0.1:5173'));
  // Nem em desenvolvimento se aceita um site qualquer da internet.
  assert.deepEqual(pedir('https://site-de-fora.exemplo'), []);
  assert.deepEqual(pedir(undefined), []);
  // E o que o ambiente declara continua valendo.
  const comDeclarada = comAmbiente({ NODE_ENV: 'development', INOVISAO_SITE_ORIGINS: 'https://previa.exemplo.br' }) as (
    ctx: unknown,
  ) => string[];
  assert.ok(comDeclarada({ request: { header: {} } }).includes('https://previa.exemplo.br'));
});

test('with photos in a bucket, the panel is allowed to show them', () => {
  const env = ((chave: string, padrao?: string) =>
    ({ R2_PUBLIC_URL: 'https://arquivos.inovisao.exemplo.br' }[chave] ?? padrao ?? '')) as never;
  const seguranca = middlewares({ env } as never).find(
    (item): item is { name: string; config: { contentSecurityPolicy: { directives: Record<string, string[]> } } } =>
      typeof item === 'object' && item.name === 'strapi::security',
  );

  assert.ok(seguranca, 'a cadeia precisa continuar passando pela segurança');
  // Sem isto, a miniatura aparece quebrada e parece que o envio falhou.
  assert.ok(seguranca.config.contentSecurityPolicy.directives['img-src'].includes('arquivos.inovisao.exemplo.br'));
});

test('without a bucket, the default security stays untouched', () => {
  const env = ((_: string, padrao?: string) => padrao ?? '') as never;
  assert.ok(middlewares({ env } as never).includes('strapi::security'));
});
