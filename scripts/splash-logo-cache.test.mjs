import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';

test('logo cache preserves request deduplication, auth fallback, TTL and shared invalidation', async () => {
  const result = await build({
    stdin: {
      contents: `export * from './src/app/services/splashLogoService';
        export { invalidateSplashLogoCache as invalidateFromApi } from './src/app/services/splashLogoCache';`,
      resolveDir: process.cwd(),
    },
    bundle: true, write: false, platform: 'node', format: 'esm',
    alias: { '@': resolve('src') },
    define: { 'import.meta.env': '{}' },
    plugins: [{
      name: 'mock-logo-network',
      setup(builder) {
        builder.onResolve({ filter: /^@\/app\/services\/api$/ }, () => ({ path: 'api', namespace: 'logo-test' }));
        builder.onResolve({ filter: /^@\/app\/realtime\/contenidoPublicoRealtime$/ }, () => ({ path: 'event', namespace: 'logo-test' }));
        builder.onLoad({ filter: /.*/, namespace: 'logo-test' }, ({ path }) => ({ contents: path === 'api'
          ? 'export const apiFetch = (...args) => globalThis.__mabsLogoRequest(...args);'
          : 'export const CONTENIDO_PUBLICO_EVENT = "mabs:contenido-publico-actualizado";' }));
      },
    }],
  });
  const previousWindow = globalThis.window;
  const previousRequest = globalThis.__mabsLogoRequest;
  const now = Date.now;
  const calls = [];
  const payload = { ok: true, logo: { dataUrl: 'data:image/png;base64,AAAA' } };
  let complete;
  globalThis.window = new EventTarget();
  globalThis.__mabsLogoRequest = (_url, options) => {
    calls.push(options.useAuth);
    return new Promise((resolveRequest) => { complete = resolveRequest; });
  };
  try {
    const logo = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
    assert.equal(logo.invalidateFromApi, logo.invalidateSplashLogoCache);
    const first = logo.fetchSplashLogo(false);
    const second = logo.fetchSplashLogo(false);
    assert.deepEqual(calls, [false]);
    complete(payload);
    assert.deepEqual(await first, payload);
    assert.deepEqual(await second, payload);
    await logo.fetchSplashLogo(false);
    assert.equal(calls.length, 1);

    globalThis.__mabsLogoRequest = async (_url, options) => {
      calls.push(options.useAuth);
      if (options.useAuth) throw new Error('403');
      return payload;
    };
    await logo.fetchSplashLogo(true);
    assert.deepEqual(calls, [false, true, false]);
    await logo.fetchSplashLogo(true);
    assert.equal(calls.length, 3);

    Date.now = () => now() + 600_001;
    await logo.fetchSplashLogo(false);
    assert.equal(calls.length, 4);
    Date.now = now;

    logo.invalidateFromApi();
    await logo.fetchSplashLogo(false);
    assert.equal(calls.length, 5);
    window.dispatchEvent(new CustomEvent('mabs:contenido-publico-actualizado', { detail: { recurso: 'otros' } }));
    await logo.fetchSplashLogo(false);
    assert.equal(calls.length, 5);
    let updates = 0;
    window.addEventListener('mabs-corporate-logo-updated', () => { updates++; });
    window.dispatchEvent(new CustomEvent('mabs:contenido-publico-actualizado', { detail: { recurso: 'logos-corporativos' } }));
    await logo.fetchSplashLogo(false);
    assert.equal(calls.length, 6);
    assert.equal(updates, 1);
    await logo.fetchSplashLogo(false, { forceRefresh: true });
    assert.equal(calls.length, 7);
  } finally {
    Date.now = now;
    globalThis.window = previousWindow;
    globalThis.__mabsLogoRequest = previousRequest;
  }
});
