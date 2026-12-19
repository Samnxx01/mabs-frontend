import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const adapterCode = ts.transpileModule(readFileSync('src/app/services/membresia/crearCompraMembresiaService.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');

const code = ts.transpileModule(readFileSync('src/app/hooks/useMembershipPaymentForm.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ').replace(/import\.meta\.env/g, '({})');

function hook({ session = 'sesion', loggedIn = true, email = 'cuenta@ejemplo.com', responder } = {}) {
  const states = [];
  const requests = [];
  const errors = [];
  let cursor = 0;
  // El hook usa useRef/useEffect: las referencias se conservan entre renders, igual que el estado.
  const refs = [];
  let refCursor = 0;
  // Efectos: se ejecutan tras cada render si cambiaron sus dependencias, y un cambio de estado provoca otro render (como React).
  const efectos = [];
  let efectoCursor = 0;
  let versionEstado = 0;
  const pendientes = [];
  const context = vm.createContext({
    console: { log() {}, error() {} },
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = initial;
      return [states[index], (next) => { versionEstado += 1; states[index] = typeof next === 'function' ? next(states[index]) : next; }];
    },
    useRef(initial) {
      const index = refCursor++;
      if (!(index in refs)) refs[index] = { current: initial };
      return refs[index];
    },
    useEffect(fn, deps) {
      const index = efectoCursor++;
      const previo = efectos[index];
      const cambio = !previo || !deps || deps.length !== previo.length || deps.some((d, i) => !Object.is(d, previo[i]));
      if (cambio) pendientes.push({ index, fn, deps });
    },
    toast: { error: (message) => errors.push(message), success() {} },
    getAuthToken: () => session,
    useTurnstile: () => ({ token: 'captcha-test', ready: true, reset() {} }),
    persistMembershipPaymentReturn: () => {},
    TOKEN_CENTINELA: 'cookie',
    sessionStorage: { getItem: () => '' },
    axiosClient: { post: async (...args) => { requests.push(args); return responder ? responder(...args) : { status: 201, data: { success: true, reference: 'pago', status: 'PENDING' } }; } },
  });
  vm.runInContext(`${adapterCode}\n${code}\nglobalThis.hook = useMembershipPaymentForm;`, context);
  const renderUna = () => {
    cursor = 0;
    refCursor = 0;
    efectoCursor = 0;
    return context.hook({
      initialFormData: { personalInfo: { email: 'otro@ejemplo.com' }, paymentInfo: { paymentMethod: 'qr' } },
      steps: [{}, {}, {}], token: 'referido', membresiaPlanId: 'plan',
      compraConSesion: loggedIn, correoSesion: email, onPagoTerminado() {}, navigate() {},
    });
  };
  const render = () => {
    let resultado;
    for (let vuelta = 0; vuelta < 6; vuelta += 1) {
      const antes = versionEstado;
      resultado = renderUna();
      pendientes.splice(0).forEach(({ index, fn, deps }) => { efectos[index] = deps; fn(); });
      if (versionEstado === antes) return resultado;
    }
    return resultado;
  };
  return { render, requests, errors };
}

test('con sesion, el correo de la sesion sustituye al inicial y la compra va con la sesion', async () => {
  const api = hook();
  let form = api.render();
  assert.equal(form.formData.personalInfo.email, 'cuenta@ejemplo.com');
  form.setActiveStep(2);
  form = api.render();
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

// Decisión del usuario (2026-12-02): el correo es editable aunque haya sesión. Si lo cambia, ya no es la cuenta de la
// sesión, así que la compra se trata como de invitado (endpoint público, sin credenciales de sesión).
test('si el usuario edita el correo, la compra deja de ir con la sesion y se trata como invitado', async () => {
  const api = hook();
  let form = api.render();
  form.handleFormChange('personalInfo', 'email', 'otra.persona@ejemplo.com');
  form.setActiveStep(2);
  form = api.render();
  assert.equal(form.formData.personalInfo.email, 'otra.persona@ejemplo.com');
  await form.handlePayment();
  assert.equal(api.requests.length, 1);
  const [url, body, config] = api.requests[0];
  assert.match(url, /crear\/crearmembresia\/referido$/);
  assert.equal(body.emailInvitado, 'otra.persona@ejemplo.com');
  assert.equal(config.headers['x-sin-sesion'], '1');
  assert.equal(config.headers.Authorization, undefined);
  assert.equal(config.headers.metasploit, undefined);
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

test('doble clic antes del render solo envia una compra y libera el bloqueo al fallar', async () => {
  let rechazar;
  const api = hook({ responder: () => new Promise((_, reject) => { rechazar = reject; }) });
  const form = api.render();
  const primero = form.handlePayment();
  await form.handlePayment();
  assert.equal(api.requests.length, 1);
  rechazar(new Error('fallo simulado'));
  await primero;
  const reintento = form.handlePayment();
  assert.equal(api.requests.length, 2);
  rechazar(new Error('segundo fallo simulado'));
  await reintento;
});
