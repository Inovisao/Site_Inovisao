/*
 * Procura marcas de conflito de merge esquecidas nos arquivos do projeto.
 *
 * Quando o GitHub Desktop troca de branch levando alterações junto (ou
 * restaura um stash) e o mesmo trecho mudou dos dois lados, ele escreve as
 * duas versões no arquivo, entre marcas assim:
 *
 *     <<<<<<< Updated upstream
 *     (versão de um lado)
 *     =======
 *     (versão do outro)
 *     >>>>>>> Stashed changes
 *
 * Commitado desse jeito, o arquivo deixa de ser código válido: o site responde
 * erro 500 e o `npm run dev` não abre o navegador. Já aconteceu duas vezes
 * (routes.ts e translations.ts), por isso esta verificação roda em três lugares:
 *
 *   node scripts/verificar-conflitos.mjs           antes do `npm run dev` (predev)
 *   node scripts/verificar-conflitos.mjs --staged  antes de cada commit (.githooks/pre-commit)
 *   o mesmo comando no CI do GitHub                antes do merge
 *
 * Com --instalar-hook, também liga os hooks da pasta .githooks neste clone
 * (git config core.hooksPath .githooks), uma vez só.
 */
import { execFileSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
const git = (gitArgs) => execFileSync('git', gitArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

if (args.has('--instalar-hook')) {
  try {
    if (git(['config', '--get', 'core.hooksPath']).trim() !== '.githooks') throw new Error('não configurado');
  } catch {
    try {
      git(['config', 'core.hooksPath', '.githooks']);
      console.log('[conflitos] Verificação antes de cada commit ligada (.githooks/pre-commit).');
    } catch {
      // Fora de um repositório Git (ex.: código baixado em .zip): nada a ligar.
    }
  }
}

// Só as marcas de abertura e fechamento: "=======" sozinho também é título em Markdown.
const MARKER = '^(<<<<<<<|>>>>>>>)( |$)';
const scope = args.has('--staged') ? ['--cached'] : ['--untracked'];

let found = '';
try {
  // As opções vêm antes do padrão: depois dele o git grep as lê como nomes de arquivo.
  found = git(['grep', '-n', '-I', ...scope, '-E', '-e', MARKER]);
} catch (error) {
  // Sem Git instalado (ou fora de um repositório) não há o que verificar.
  if (error.code === 'ENOENT') process.exit(0);
  // git grep sai com 1 quando não encontra nada; qualquer outro erro não pode passar em silêncio.
  if (error.status !== 1) {
    console.error(`[conflitos] Não foi possível verificar: git grep saiu com ${error.status}.`);
    process.exit(1);
  }
}

if (found.trim()) {
  console.error('\n[conflitos] Há marcas de conflito de merge esquecidas nestes arquivos:\n');
  console.error(
    found
      .trim()
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n'),
  );
  console.error(
    '\nAbra cada arquivo, escolha (ou junte) as duas versões entre as marcas e apague as linhas' +
      '\n<<<<<<<, ======= e >>>>>>>. Depois rode o comando de novo.\n',
  );
  process.exit(1);
}
