import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function runtime({ key = 'public-key', api, activo = true } = {}) {
  const effects = [];
  const state = [];
  let cursor = 0;
  const source = readFileSync('src/app/hooks/useTurnstile.tsx', 'utf8').replaceAll('import.meta.env', 'ENV');
  const compiled = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX,
  } }).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');
  const jsx = (type, props, key) => ({ type, props, key });
  const context = vm.createContext({
    ENV: { SiteKey: key },
    useCaptchaActivo: () => activo,
    useConfiguracionPublica: () => ({ siteKey: key, cargada: true }),
    window: { turnstile: api }, document: {},
    useCallback: fn => fn, useRef: () => ({ current: {} }),
    useEffect: fn => effects.push(fn),
    useState: initial => {
      const index = cursor++;
      if (!(index in state)) state[index] = initial;
      return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; }];
    },
    _jsx: jsx, _jsxs: jsx,
  });
  vm.runInContext(`${compiled}\nglobalThis.hook = useTurnstile; globalThis.Widget = TurnstileWidget;`, context);
  return { effects, context, render: () => { cursor = 0; return context.hook('login'); } };
}

test('el formulario exige token y reset invalida el token consumido', () => {
  const app = runtime();
  const first = app.render();
  assert.equal(first.ready, false);
  first.widget.props.onToken('token-unico');
  const solved = app.render();
  assert.equal(solved.ready, true);
  assert.equal(solved.token, 'token-unico');
  solved.reset();
  const reset = app.render();
  assert.equal(reset.ready, false);
  assert.equal(reset.token, '');
  assert.notEqual(reset.widget.key, first.widget.key);
});

test('sin SiteKey no carga widget; con SiteKey exige la verificacion', () => {
  const disabled = runtime({ key: '' }).render();
  assert.equal(disabled.ready, true);
  assert.equal(disabled.widget, null);
  const enabled = runtime().render();
  assert.equal(enabled.ready, false);
  assert.ok(enabled.widget);
});

test('con el captcha desactivado en parametrizacion no hay widget ni se exige token', () => {
  const apagado = runtime({ activo: false }).render();
  assert.equal(apagado.ready, true);
  assert.equal(apagado.enabled, false);
  assert.equal(apagado.widget, null);
  assert.equal(apagado.status, 'deshabilitada');
});

test('el widget invalida tokens por expiracion o error y se elimina al desmontar', async () => {
  let options;
  let removed;
  const tokens = [];
  const api = {
    ready: callback => callback(),
    render: (_container, params) => { options = params; return 'widget-id'; },
    remove: id => { removed = id; },
  };
  const app = runtime({ api });
  app.context.Widget({ sitekey: 'public-key', action: 'register', onToken: token => tokens.push(token), onRetry: () => {} });
  const cleanup = app.effects[0]();
  await Promise.resolve(); await Promise.resolve();
  assert.equal(options.sitekey, 'public-key');
  assert.equal(options.action, 'register');
  assert.equal(options['response-field'], false);
  options.callback('token');
  options['expired-callback']();
  options['error-callback']();
  assert.deepEqual(tokens, ['token', '', '']);
  cleanup();
  assert.equal(removed, 'widget-id');
  options.callback('tarde');
  assert.deepEqual(tokens, ['token', '', '']);
});

test('los servicios envian el token al login normal, Google y registro', async () => {
  const calls = [];
  for (const [file, exported] of [['authService.ts', 'login'], ['clientService.ts', 'registerClient']]) {
    const source = readFileSync(`src/app/services/${file}`, 'utf8');
    const compiled = ts.transpileModule(source, { compilerOptions: {
      target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext,
    } }).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
    const context = vm.createContext({ apiFetch: async (url, options) => { calls.push({ url, body: options.body }); return {}; } });
    vm.runInContext(`${compiled}\nglobalThis.call = ${exported};`, context);
    if (exported === 'login') {
      await context.call({ correo: 'a@example.com', password: 'test', turnstileToken: 'login-token' });
      await context.call({ id_token: 'google-identity', turnstileToken: 'google-token' });
    } else {
      await context.call({ email: 'a@example.com', password: 'test', rol: 'CLIENTE', turnstileToken: 'register-token' });
    }
  }
  assert.deepEqual(calls.map(call => [call.url, call.body.turnstileToken]), [
    ['/api/login/cliente', 'login-token'], ['/api/login/google', 'google-token'], ['/api/registro/client', 'register-token'],
  ]);
});
