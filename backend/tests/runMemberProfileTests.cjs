const path = require('node:path');
const { createRequire } = require('node:module');
const { spawnSync } = require('node:child_process');

// Usa o compilador já instalado com o frontend; o bundle de teste fica ignorado pelo Git.
const frontendRequire = createRequire(path.resolve(__dirname, '../../frontend/package.json'));
const outfile = path.resolve(__dirname, '../.tmp/member-profile-tests.cjs');
frontendRequire('esbuild').buildSync({
  entryPoints: [path.join(__dirname, 'memberProfile.test.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile,
  define: { 'import.meta.env': '{}' },
});
const result = spawnSync(process.execPath, ['--test', outfile], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
