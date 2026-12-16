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

function montar(status = 'PENDING', diferirCheckout = false) {
  const states = [], refs = [], calls = [], results = [], timers = [];
  let cursor = 0, refCursor = 0, onSocket, resolveConsulta, resolveCheckout, rejectCheckout;
  let carritoActual = 'carrito';
  const consultas = [];
  const ctx = vm.createContext({
    useState: initial => { const i = cursor++; if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial;
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useRef: initial => { const i = refCursor++; return refs[i] ||= { current: initial }; },
    useCallback: fn => fn, useEffect() {}, usePedidosAprobadosRealtime: fn => { onSocket = fn; },
    useTurnstile: () => ({ ready: true, token: 'simulado', reset() {} }),
    carritoService: {
      checkout: async () => { calls.push('checkout'); if (diferirCheckout) await new Promise((resolve,reject) => { resolveCheckout=resolve; rejectCheckout=reject; }); },
      ejecutarPagoWompi: async () => { calls.push('pago'); return { status, transactionId: 'tx', reference: 'ref', amount_in_cents: 10000 }; },
      consultarEstadoPagoWompi: () => { calls.push('consulta'); return new Promise(resolve => { resolveConsulta = resolve; consultas.push(resolve); }); },
    },
    readWompiRetornoContext: () => ({}), persistWompiRetornoContext() {},
    clearCachesTrasPagoRechazado() {}, marcarCheckoutDeclinadoActivo() {}, clearCheckoutCachesParaReintentoPago() {},
    clearWompiRetornoContext() {}, isReferenciaWompiDuplicadaError: () => false,
    CARRITO_AJUSTADO_POR_REGLAS: 'CARRITO_AJUSTADO_POR_REGLAS',
    toast: { error() {}, info() {}, success() {} },
    getNavigationSearch: () => '', URLSearchParams, window: {},
    setTimeout: fn => { timers.push(fn); }, clearTimeout() {},
  });
  vm.runInContext(compile('src/app/utils/wompiPaymentStatus.ts'), ctx);
  vm.runInContext(compile('src/app/utils/wompiMonitoreo.ts'), ctx);
  vm.runInContext(compile('src/app/utils/checkoutPagoRespuesta.ts'), ctx);
  vm.runInContext(compile('src/app/utils/checkoutPagoEstado.ts'), ctx);
  vm.runInContext(compile('src/app/hooks/useCartCheckoutPayment.ts') + '\nglobalThis.hook = useCartCheckoutPayment;', ctx);
  const render = () => { cursor = 0; refCursor = 0; return ctx.hook(carritoActual, 'cliente@example.test', null,
    async result => results.push(result), { monitoreoActivo: true }); };
  render().handleFormChange('paymentInfo', 'paymentMethod', 'nequi');
  render().handleFormChange('paymentInfo', 'nequiPhone', '3000000000');
  return { render, calls, results, timers, socket: () => onSocket({ scopes: ['pedidos'] }),
    finish: data => resolveConsulta(data), finishAt: (i,data) => consultas[i](data),
    cambiarCarrito: id => { carritoActual=id; }, continuarCheckout: () => resolveCheckout(), fallarCheckout: () => rejectCheckout(Error('fallo checkout')) };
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

test('doble clic en pagar comparte un solo intento mientras checkout esta pendiente', async () => {
  const m=montar('PENDING',true),h=m.render();const a=h.handlePayment(),b=h.handlePayment();
  assert.deepEqual(m.calls,['checkout']);m.continuarCheckout();await Promise.all([a,b]);assert.deepEqual(m.calls,['checkout','pago']);
});
test('una consulta del carrito anterior no confirma el carrito nuevo', async () => {
  const m=montar();await m.render().handlePayment();const p=m.render().verificarEstadoPagoAhora();m.cambiarCarrito('otro');m.render();
  m.finish({status:'APPROVED',transactionId:'tx',reference:'ref'});await p;assert.equal(m.results.filter(r=>r.estado==='aprobada').length,0);
});
test('reintentar invalida la consulta anterior y permite consultar el nuevo intento', async () => {
  const m=montar();await m.render().handlePayment();let h=m.render();const vieja=h.verificarEstadoPagoAhora();h.reintentarPago();h=m.render();const nueva=h.verificarEstadoPagoAhora();
  m.finishAt(0,{status:'APPROVED',transactionId:'vieja',reference:'ref'});await vieja;assert.equal(m.results.filter(r=>r.estado==='aprobada').length,0);assert.equal(m.render().loading,true);
  m.finishAt(1,{status:'APPROVED',transactionId:'nueva',reference:'ref2'});await nueva;assert.equal(m.results.filter(r=>r.estado==='aprobada').length,1);
});
test('un checkout fallido libera el envio para un reintento explicito', async () => {
  const m=montar('PENDING',true);const a=m.render().handlePayment();m.fallarCheckout();await a;
  const b=m.render().handlePayment();m.continuarCheckout();await b;assert.deepEqual(m.calls,['checkout','checkout','pago']);
});
