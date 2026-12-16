import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function compile(path) {
  return ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm, '').replace(/export /g, '');
}

function montar(status = 'PENDING') {
  const states = [], refs = [], calls = [], results = [], timers = [];
  let cursor = 0, refCursor = 0, onSocket, resolveConsulta;
  const ctx = vm.createContext({
    useState: initial => { const i = cursor++; if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial;
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useRef: initial => { const i = refCursor++; return refs[i] ||= { current: initial }; },
    useCallback: fn => fn, useEffect() {}, usePedidosAprobadosRealtime: fn => { onSocket = fn; },
    useTurnstile: () => ({ ready: true, token: 'simulado', reset() {} }),
    carritoService: {
      checkout: async () => calls.push('checkout'),
      ejecutarPagoWompi: async () => { calls.push('pago'); return { status, transactionId: 'tx', reference: 'ref', amount_in_cents: 10000 }; },
      consultarEstadoPagoWompi: () => { calls.push('consulta'); return new Promise(resolve => { resolveConsulta = resolve; }); },
    },
    readWompiRetornoContext: () => ({}), persistWompiRetornoContext() {},
    clearCachesTrasPagoRechazado() {}, marcarCheckoutDeclinadoActivo() {}, clearCheckoutCachesParaReintentoPago() {},
    toast: { error() {}, info() {}, success() {} },
    getNavigationSearch: () => '', URLSearchParams, window: {},
    setTimeout: fn => { timers.push(fn); }, clearTimeout() {},
  });
  vm.runInContext(compile('src/app/utils/wompiPaymentStatus.ts'), ctx);
  vm.runInContext(compile('src/app/utils/wompiMonitoreo.ts'), ctx);
  vm.runInContext(compile('src/app/utils/checkoutPagoRespuesta.ts'), ctx);
  vm.runInContext(compile('src/app/utils/checkoutPagoEstado.ts'), ctx);
  vm.runInContext(compile('src/app/hooks/useCartCheckoutPayment.ts') + '\nglobalThis.hook = useCartCheckoutPayment;', ctx);
  const render = () => { cursor = 0; refCursor = 0; return ctx.hook('carrito', 'cliente@example.test', null,
    async result => results.push(result), { monitoreoActivo: true }); };
  render().handleFormChange('paymentInfo', 'paymentMethod', 'nequi');
  render().handleFormChange('paymentInfo', 'nequiPhone', '3000000000');
  return { render, calls, results, timers, socket: () => onSocket({ scopes: ['pedidos'] }),
    finish: data => resolveConsulta(data) };
}

test('PENDING libera el envio y activa monitoreo sin ocho consultas bloqueantes', async () => {
  const m = montar();
  await m.render().handlePayment();
  const state = m.render();
  assert.equal(state.loading, false);
  assert.equal(state.monitoreandoPago, true);
  assert.equal(state.pagoEnviadoAWompi, true);
  assert.deepEqual(m.calls, ['checkout', 'pago']);
  assert.equal(m.timers.length, 0);
  assert.equal(m.results[0].estado, 'pendiente');
});

test('un aviso socket verifica en backend y comparte consulta con verificacion manual', async () => {
  const m = montar(); await m.render().handlePayment();
  const state = m.render();
  const socket = m.socket();
  const manual = state.verificarEstadoPagoAhora();
  assert.equal(m.calls.filter(c => c === 'consulta').length, 1);
  m.finish({ status: 'APPROVED', transactionId: 'tx', reference: 'ref' });
  await Promise.all([socket, manual]);
  assert.equal(m.results.filter(r => r.estado === 'aprobada').length, 1);
  assert.equal(m.render().monitoreandoPago, false);
});

test('APPROVED y DECLINED conservan su resultado sin monitoreo pendiente', async () => {
  for (const [status, expected] of [['APPROVED', 'aprobada'], ['DECLINED', 'rechazada']]) {
    const m = montar(status); await m.render().handlePayment();
    assert.equal(m.results[0].estado, expected);
    assert.equal(m.render().monitoreandoPago, false);
    assert.deepEqual(m.calls, ['checkout', 'pago']);
  }
});
