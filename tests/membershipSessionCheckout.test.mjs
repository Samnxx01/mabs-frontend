import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync('src/app/hooks/useMembershipPaymentForm.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ').replace(/import\.meta\.env/g, '({})');

function hook({ session = 'sesion', loggedIn = true, email = 'cuenta@ejemplo.com' } = {}) {
  const states = [];
  const requests = [];
  const errors = [];
  let cursor = 0;
  const context = vm.createContext({
    console: { log() {}, error() {} },
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = initial;
      return [states[index], (next) => { states[index] = typeof next === 'function' ? next(states[index]) : next; }];
    },
    toast: { error: (message) => errors.push(message), success() {} },
    getAuthToken: () => session,
    useTurnstile: () => ({ token: 'captcha-test', ready: true, reset() {} }),
    persistMembershipPaymentReturn: () => {},
    TOKEN_CENTINELA: 'cookie',
    sessionStorage: { getItem: () => '' },
    axiosClient: { post: async (...args) => { requests.push(args); return { status: 201, data: { success: true, reference: 'pago', status: 'PENDING' } }; } },
  });
  vm.runInContext(`${code}\nglobalThis.hook = useMembershipPaymentForm;`, context);
  const render = () => {
    cursor = 0;
    return context.hook({
      initialFormData: { personalInfo: { email: 'otro@ejemplo.com' }, paymentInfo: { paymentMethod: 'qr' } },
      steps: [{}, {}, {}], token: 'referido', membresiaPlanId: 'plan',
      compraConSesion: loggedIn, correoSesion: email, onPagoTerminado() {}, navigate() {},
    });
  };
  return { render, requests, errors };
}

test('usa el correo de la sesion aunque el formulario inicial o un cambio indiquen otro', async () => {
  const api = hook();
  let form = api.render();
  assert.equal(form.formData.personalInfo.email, 'cuenta@ejemplo.com');
  form.handleFormChange('personalInfo', 'email', 'manipulado@ejemplo.com');
  form.setActiveStep(2);
  form = api.render();
  assert.equal(form.formData.personalInfo.email, 'cuenta@ejemplo.com');
  await form.handlePayment();
  assert.equal(api.requests.length, 1);
  const [url, body, config] = api.requests[0];
  assert.match(url, /crear\/mi-membresia\/referido$/);
  assert.equal(body.emailInvitado, 'cuenta@ejemplo.com');
  assert.equal(config.headers.metasploit, 'sesion');
  assert.equal(config.headers.Authorization, 'Bearer sesion');
  assert.equal(config.headers.referidos, 'referido');
  assert.equal(config.headers['x-sin-sesion'], undefined);
});

test('la compra publica conserva su correo editable y endpoint original', async () => {
  const api = hook({ loggedIn: false, session: null });
  let form = api.render();
  form.handleFormChange('personalInfo', 'email', 'visitante@ejemplo.com');
  form.setActiveStep(2);
  form = api.render();
  await form.handlePayment();
  assert.equal(api.requests.length, 1);
  assert.match(api.requests[0][0], /crear\/crearmembresia\/referido$/);
  assert.equal(api.requests[0][1].emailInvitado, 'visitante@ejemplo.com');
  assert.equal(api.requests[0][2].headers['x-sin-sesion'], '1');
});

test('si la sesion expira no degrada la compra a invitado ni inicia pagos', async () => {
  const api = hook({ session: null });
  const form = api.render();
  await form.handlePayment();
  assert.equal(api.requests.length, 0);
  assert.equal(api.errors.length, 1);
});

test('modo cookie no envia el token centinela como credencial', async () => {
  const api = hook({ session: 'cookie' });
  const form = api.render();
  await form.handlePayment();
  assert.equal(api.requests.length, 1);
  assert.equal(api.requests[0][2].headers.metasploit, undefined);
  assert.equal(api.requests[0][2].headers.Authorization, undefined);
  assert.equal(api.requests[0][2].headers.referidos, 'referido');
  assert.match(api.requests[0][0], /mi-membresia/);
  assert.equal(api.requests[0][2].headers['x-sin-sesion'], undefined);
});

test('el checkout invitado ignora una sesión anterior y conserva únicamente la invitación', async () => {
  const api = hook({ loggedIn: false, session: 'sesion-anterior' });
  const form = api.render();
  await form.handlePayment();
  assert.equal(api.requests.length, 1);
  const config = api.requests[0][2];
  assert.equal(config.headers['x-sin-sesion'], '1');
  assert.equal(config.headers.referidos, 'referido');
  assert.equal(config.headers.Authorization, undefined);
  assert.equal(config.headers.metasploit, undefined);
});
