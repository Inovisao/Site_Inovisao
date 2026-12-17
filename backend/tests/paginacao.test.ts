import assert from 'node:assert/strict';
import { test } from 'node:test';
import apiConfig from '../config/api';
import { listEntries } from '../../frontend/src/lib/adminApi';
import { fetchPublications } from '../../frontend/src/lib/strapi';

/*
 * A API devolve no máximo maxLimit registros por página, peça-se quanto pedir.
 * O site pedia 200, recebia 100 e tratava como a lista inteira: do 101º em
 * diante o registro sumia sem aviso — inclusive o cadastro da própria pessoa.
 */
const TETO = (apiConfig as { rest: { maxLimit: number } }).rest.maxLimit;

const comServidorDe = async (total: number, caso: () => Promise<void>) => {
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string) => {
    const busca = new URL(url).searchParams;
    const tamanho = Math.min(Number(busca.get('pagination[pageSize]') ?? 25), TETO);
    const pagina = Number(busca.get('pagination[page]') ?? 1);
    const todos = Array.from({ length: total }, (_, i) => ({ documentId: `d${i}`, title: `t${i}`, startsAt: '2026-01-01' }));
    return Response.json({
      data: todos.slice((pagina - 1) * tamanho, pagina * tamanho),
      meta: { pagination: { page: pagina, pageSize: tamanho, pageCount: Math.ceil(total / tamanho), total } },
    });
  }) as typeof fetch;
  try {
    await caso();
  } finally {
    globalThis.fetch = original;
  }
};

test('o painel lê todos os registros, e não só a primeira página', () =>
  comServidorDe(TETO * 2 + 30, async () => {
    const lidos = await listEntries<{ documentId: string }>('members', 'jwt');
    assert.equal(new Set(lidos.map((m) => m.documentId)).size, TETO * 2 + 30);
  }));

test('o site público também lê todas as páginas', () =>
  comServidorDe(TETO + 1, async () => {
    assert.equal((await fetchPublications('pt-BR')).length, TETO + 1);
  }));

test('lista vazia continua vazia', () =>
  comServidorDe(0, async () => {
    assert.deepEqual(await listEntries('projects', 'jwt'), []);
  }));
