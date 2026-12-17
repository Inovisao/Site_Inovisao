const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { spawnSync } = require('node:child_process');

// Usa o compilador já instalado com o frontend; os bundles ficam em .tmp, fora do Git.
const frontendRequire = createRequire(path.resolve(__dirname, '../../frontend/package.json'));
const esbuild = frontendRequire('esbuild');
const outdir = path.resolve(__dirname, '../.tmp/tests');
fs.mkdirSync(outdir, { recursive: true });

const entryPoints = fs
  .readdirSync(__dirname)
  // O espaço fica de fora: "x.test 2.ts" é cópia criada pelo iCloud, não teste.
  .filter((file) => file.endsWith('.test.ts') && !file.includes(' '))
  .map((file) => path.join(__dirname, file));

const outfiles = entryPoints.map((entry) => {
  const outfile = path.join(outdir, `${path.basename(entry, '.ts')}.cjs`);
  esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile,
    // Código do site testado aqui: sem Vite, estes dois nomes não existem.
    define: { 'import.meta.env': '{}', 'import.meta.url': '"file:///teste/"' },
  });
  return outfile;
});

const result = spawnSync(process.execPath, ['--test', ...outfiles], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
