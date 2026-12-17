import type { Revision } from './strapi';

type Pessoa = { documentId: string; name: string };

const LISTAS = new Set(['team', 'members']);

/**
 * O registro como ficaria com a revisão aplicada.
 *
 * Serve a quem edita de novo (o formulário parte do último pedido, e não do que
 * está no ar) e a quem audita (o "depois" da comparação). A revisão guarda as
 * relações como foram enviadas, { set: [documentId] }; aqui elas voltam ao
 * formato da leitura, com o nome de quem foi escolhido.
 */
export function comRevisao<T extends { pendingChanges?: Revision<unknown> | null }>(
  registro: T,
  pessoas: Pessoa[] = [],
): T {
  const campos = (registro.pendingChanges?.fields ?? {}) as Record<string, unknown>;
  const lidos = Object.entries(campos).map(([campo, valor]) => {
    const ids = (valor as { set?: unknown } | null)?.set;
    if (!Array.isArray(ids)) return [campo, valor];
    const escolhidos = ids.map((id) => pessoas.find((pessoa) => pessoa.documentId === id) ?? { documentId: String(id), name: '—' });
    return [campo, LISTAS.has(campo) ? escolhidos : (escolhidos[0] ?? null)];
  });
  return { ...registro, ...Object.fromEntries(lidos) };
}
