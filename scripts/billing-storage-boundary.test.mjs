import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';

test('billing cache imports the original storage key without loading the billing UI', async () => {
  const result = await build({
    entryPoints: ['src/app/utils/checkoutSessionCache.ts'],
    bundle: true, write: false, metafile: true, format: 'esm', platform: 'browser',
    alias: { '@': resolve('src') }, define: { 'import.meta.env': '{}' }, logLevel: 'silent',
  });
  assert.ok(Object.keys(result.metafile.inputs).some((file) => file.endsWith('/billingStorageKey.ts')));
  assert.ok(!Object.keys(result.metafile.inputs).some((file) => file.endsWith('/DatosFacturacionInvitadoModal.tsx')));
  const key = await build({ entryPoints: ['src/app/utils/billingStorageKey.ts'], bundle: true, write: false, format: 'esm' });
  const module = await import('data:text/javascript;base64,' + Buffer.from(key.outputFiles[0].text).toString('base64'));
  assert.equal(module.DATOS_FACTURACION_INVITADO_KEY, 'mabs_datos_facturacion_invitado');
});
