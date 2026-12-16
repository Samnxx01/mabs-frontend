import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');

function montar() {
  const states = [], refs = [], effects = [], timers = new Map(), requests = [], avisos = [];
  let stateIndex = 0, refIndex = 0, effectIndex = 0, timerId = 0, ahora = 0;
  let resultado = { estado: 'pendiente', referencia: 'referencia-a', monto: 10 };
  const context = vm.createContext({
    useState(initial) { const i = stateIndex++; if (!(i in states)) states[i] = initial;
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useRef(initial) { return refs[refIndex++] ||= { current: initial }; },
    useEffect(fn, deps) {
      const i = effectIndex++, old = effects[i];
      if (old && deps.every((value, j) => Object.is(value, old.deps[j]))) return;
      old?.cleanup?.(); effects[i] = { deps, cleanup: fn() };
    },
    setTimeout(fn, delay) { const id = ++timerId; timers.set(id, { fn, delay }); return id; },
    clearTimeout: id => timers.delete(id),
    Date: class extends Date { static now() { return ahora; } },
    console: { log() {}, warn() {}, error() {} },
    toast: Object.fromEntries(['success', 'error', 'info'].map(type => [type, message => avisos.push([type, message])])),
    membershipRequestHeaders: (token, guest) => ({ token, guest }),
    normalizeMembershipPriceFromApiLegacy: value => Number(value) || 0,
    consultarEstadoPagoMembresia: (reference, headers) => new Promise(resolve => requests.push({ reference, headers, resolve })),
  });
  vm.runInContext(compile('src/app/utils/wompiMonitoreo.ts') + '\n' +
    compile('src/app/hooks/membresia/useMembresiaPagoSeguimiento.ts') + '\nglobalThis.hook = useMembresiaPagoSeguimiento;', context);
  return {
    timers, requests, avisos, resultado: () => resultado, avanzar: value => { ahora += value; },
    cambiarReferencia: reference => { resultado = { ...resultado, referencia: reference }; },
    render() { stateIndex = refIndex = effectIndex = 0; return context.hook({ resultado,
      setResultado: value => { resultado = typeof value === 'function' ? value(resultado) : value; },
      token: 'token-simulado', resolveGuestSessionId: () => 'guest-simulado', inicialActivo: true,
    }); },
    ejecutarTimer() { const [id, timer] = timers.entries().next().value; timers.delete(id); return timer.fn(); },
    desmontar() { effects.forEach(effect => effect.cleanup?.()); },
  };
}

test('el seguimiento conserva referencia, cabeceras, QR y resultado aprobado', async () => {
  const m = montar(); m.render();
  assert.equal([...m.timers.values()][0].delay, 5000);
  const consulta = m.ejecutarTimer();
  assert.equal(m.requests[0].reference, 'referencia-a');
  assert.equal(m.requests[0].headers.guest, 'guest-simulado');
  m.requests[0].resolve({ status: 200, data: { status: 'APPROVED', monto: 25, moneda: 'COP', qr: { image: 'qr' } } });
  await consulta;
  assert.equal(m.resultado().estado, 'aprobada');
  assert.equal(m.resultado().monto, 25);
  assert.equal(m.resultado().qr.image, 'qr');
  m.render(); assert.equal(m.timers.size, 0);
});

test('una respuesta de otra referencia o de un sondeo desmontado se descarta', async () => {
  const m = montar(); m.render();
  const anterior = m.ejecutarTimer();
  m.cambiarReferencia('referencia-b'); m.render();
  m.requests[0].resolve({ status: 200, data: { status: 'APPROVED' } }); await anterior;
  assert.equal(m.resultado().estado, 'pendiente');
  const actual = m.ejecutarTimer(); m.desmontar();
  m.requests[1].resolve({ status: 200, data: { status: 'DECLINED' } }); await actual;
  assert.equal(m.resultado().estado, 'pendiente');
  assert.equal(m.avisos.length, 0);
});

test('el plazo detiene la espera automatica sin convertir el pago en rechazado', async () => {
  const m = montar();
  m.render().handlePagoTerminado({ estado: 'pendiente', referencia: 'referencia-a',
    tiemposPagoWompi: { configurado: true, esperaConfirmacionMs: 60000 } });
  m.render(); m.avanzar(60000); await m.ejecutarTimer();
  assert.equal(m.requests.length, 0);
  assert.equal(m.resultado().estado, 'pendiente');
  m.render(); assert.equal(m.timers.size, 0);
  assert.equal(m.avisos[0][0], 'info');
});

test('refresco manual conserva montos previos cuando el proveedor no devuelve un monto positivo', async () => {
  const m = montar();
  const refresh = m.render().handleRefresh();
  m.requests[0].resolve({ status: 200, data: { status: 'APPROVED', monto: 0 } }); await refresh;
  assert.equal(m.resultado().monto, 10);
  assert.equal(m.resultado().estado, 'aprobada');
  assert.equal(m.render().isRefreshing, false);
});
