import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const compilar = (source) => ts.transpileModule(source, { compilerOptions: {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
} }).outputText;

function modulo(source, stubs = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(compilar(source), { exports, require: (name) => {
    if (name in stubs) return stubs[name];
    return require(name);
  }, console, URLSearchParams, ...globals });
  return exports;
}

const original = execFileSync('git', ['show', 'HEAD:src/app/presentation/pages/recuperar-contrasena/RecuperarContrasena.tsx'], { encoding: 'utf8' });
const cuerpoOriginal = original.slice(original.indexOf('    const captcha ='), original.indexOf('    if (enviado)'));
const schema = modulo(readFileSync('src/app/types/acceso/recuperarContrasenaFormulario.ts', 'utf8'));
const schemaAnterior = modulo(original.slice(original.indexOf('const schema ='), original.indexOf('export default function')).replace('const schema =', 'export const schema =').replace('type FormData =', 'export type FormData ='), {}, { z: require('zod').z });

function recuperar(antes, { ready = true, fallo = false } = {}) {
  const slots = [], trace = []; let cursor = 0;
  const captcha = { ready, reset: () => trace.push(['reset']) };
  const react = { useState: (initial) => {
    const index = cursor++;
    if (!(index in slots)) slots[index] = initial;
    return [slots[index], (value) => { slots[index] = value; }];
  }, useEffect: () => {} };
  const enviar = async (...args) => { trace.push(['enviar', args[0], args[1] === captcha]); if (fallo) throw new Error('Fallo vigente'); };
  const stubs = {
    react,
    '@/app/hooks/useTurnstile': { useTurnstile: () => captcha },
    'react-hook-form': { useForm: () => ({}) },
    '@hookform/resolvers/zod': { zodResolver: () => null },
    '@/app/services/splashLogoService': {},
    '@/app/services/acceso/recuperarContrasenaService': { postRecuperacionSeguridadPasswordTodos: enviar },
    '@/app/types/acceso/recuperarContrasenaFormulario': schema,
  };
  const source = antes
    ? `export function useRecuperarContrasena() { ${cuerpoOriginal} return { enviado, loading, errorApi, correoEnviado, onSubmit }; }`
    : readFileSync('src/app/hooks/acceso/useRecuperarContrasena.ts', 'utf8');
  const hook = modulo(source, stubs, { ...react, useTurnstile: () => captcha, useForm: () => ({}), zodResolver: () => null,
    schema: schemaAnterior.schema, postRecuperacionSeguridadPasswordTodos: enviar,
  }).useRecuperarContrasena;
  return { trace, render: () => { cursor = 0; return hook(); } };
}

for (const escenario of [{ ready: false }, { ready: true }, { ready: true, fallo: true }]) {
  test(`recuperación conserva efectos y estado: ${JSON.stringify(escenario)}`, async () => {
    const ejecutar = async (antes) => {
      const m = recuperar(antes, escenario);
      await m.render().onSubmit({ correo: 'usuario@example.com' });
      const { enviado, loading, errorApi, correoEnviado } = m.render();
      return { trace: m.trace, enviado, loading, errorApi, correoEnviado };
    };
    assert.deepEqual(await ejecutar(false), await ejecutar(true));
  });
}

test('la validación de correo conserva exactamente aceptación y mensajes', () => {
  for (const correo of ['', 'sin-arroba', 'a@example.com', '  a@example.com  ']) {
    const serializar = (form) => { const result = form.safeParse({ correo }); return result.success ? result.data : result.error.issues.map(({ path, message }) => ({ path, message })); };
    assert.deepEqual(serializar(schema.schema), serializar(schemaAnterior.schema));
  }
});

test('el adaptador Google comparte la carga y conserva recuperación tras error', async () => {
  const scripts = []; const window = {};
  const sdk = modulo(readFileSync('src/app/services/acceso/googleIdentityService.ts', 'utf8'), {}, {
    window, document: { createElement: () => ({}), head: { appendChild: (script) => scripts.push(script) } },
  });
  const failed = sdk.loadIdentity(); const concurrent = sdk.loadIdentity();
  assert.equal(failed, concurrent);
  assert.equal(scripts.length, 1);
  scripts[0].onerror();
  await assert.rejects(failed, /No se pudo conectar con Google/);
  const retry = sdk.loadIdentity();
  assert.equal(scripts.length, 2);
  const identity = { initialize() {}, renderButton() {} };
  window.google = { accounts: { id: identity } };
  scripts[1].onload();
  assert.equal(await retry, identity);
  assert.equal(await sdk.loadIdentity(), identity);
  assert.equal(scripts.length, 2);
});

test('el retorno tras activación conserva las rutas y rechazos existentes', () => {
  const { resolveRedirectPath } = modulo(readFileSync('src/app/services/acceso/activacionCuentaVista.ts', 'utf8'));
  for (const [query, expected] of [
    ['redirect=/perfil', '/perfil'], ['returnTo=/productos?categoria=x', '/productos?categoria=x'],
    ['redirect=https://externo.example', ''], ['redirect=//externo.example', ''],
    ['redirect=/a%5Cb', ''], ['redirect=&returnTo=/login', '/login'],
  ]) assert.equal(resolveRedirectPath(new URLSearchParams(query)), expected);
});

test('el botón Google conserva callback vigente, bloqueo y desmontaje sin reinicializar', async () => {
  const refs = []; let cursor = 0, effect, notify, initializes = 0;
  const trace = [];
  const identity = {
    initialize: (options) => { initializes++; notify = options.callback; },
    renderButton: (_container, options) => trace.push(['render', options.locale]),
  };
  const react = {
    useRef: (initial) => { const index = cursor++; return refs[index] ||= { current: initial }; },
    useState: (initial) => [initial, () => {}],
    useEffect: (callback) => { effect = callback; },
  };
  const { useGoogleSignInButton } = modulo(readFileSync('src/app/hooks/acceso/useGoogleSignInButton.ts', 'utf8'), {
    react,
    '@/app/hooks/useConfiguracionPublica': { useConfiguracionPublica: () => ({ googleClientId: 'cliente' }) },
    '@/app/services/acceso/googleIdentityService': { loadIdentity: async () => identity },
  });
  const render = (disabled, callback) => { cursor = 0; return useGoogleSignInButton(disabled, callback); };
  render(false, (credential) => trace.push(['primero', credential])).container.current = { replaceChildren: () => trace.push(['vaciar']) };
  const cleanup = effect();
  await Promise.resolve(); await Promise.resolve();
  notify({ credential: 'uno' });
  render(true, (credential) => trace.push(['nuevo', credential]));
  notify({ credential: 'bloqueado' });
  render(false, (credential) => trace.push(['nuevo', credential]));
  notify({ credential: 'dos' });
  cleanup();
  notify({ credential: 'desmontado' });
  assert.equal(initializes, 1);
  assert.deepEqual(trace, [['vaciar'], ['render', 'es'], ['primero', 'uno'], ['nuevo', 'dos']]);
});
