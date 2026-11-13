import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Azure recibe solo dist: incluye la consola privada en un servidor autonomo.
export async function packageFrontendServer(outfile = path.join(root, 'dist/azure-static-server.mjs')) {
  await build({
    absWorkingDir: root,
    entryPoints: [path.join(root, 'scripts/azure-static-server.mjs')],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    tsconfigRaw: {},
    sourcemap: false,
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await packageFrontendServer();
}
