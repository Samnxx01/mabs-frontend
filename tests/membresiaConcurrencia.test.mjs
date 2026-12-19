import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compilar = archivo => ts.transpileModule(fs.readFileSync(archivo, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ').replace(/export \{\};?/g, '');

test('invalidaciones de comisiones no solapan cargas y conservan un refresco pendiente', async () => {
  let listener, cleanup, terminar;
  const timers = new Map(); let secuencia = 0, llamadas = 0;
  const ctx = vm.createContext({
    useRef: current => ({ current }), useEffect: fn => { cleanup = fn(); },
    COMISIONES_BROWSER_EVENT: 'comisiones',
    window: { addEventListener: (_, fn) => { listener = fn; }, removeEventListener: () => {} },
    setTimeout: fn => { const id = ++secuencia; timers.set(id, fn); return id; },
    clearTimeout: id => timers.delete(id),
  });
  vm.runInContext(compilar('src/app/realtime/useComisionesRealtime.ts') + '\nglobalThis.hook = useComisionesRealtime;', ctx);
  ctx.hook(() => { llamadas++; return new Promise(resolve => { terminar = resolve; }); });
  const avanzar = async () => {
    const actual = [...timers.values()]; timers.clear(); actual.forEach(fn => fn());
    await Promise.resolve(); await Promise.resolve();
  };
  listener({ detail: { sec: 1 } }); await avanzar(); assert.equal(llamadas, 1);
  listener({ detail: { sec: 2 } }); await avanzar(); assert.equal(llamadas, 1);
  terminar(); await Promise.resolve(); await Promise.resolve();
  await avanzar(); assert.equal(llamadas, 2);
  listener({ detail: { sec: 3 } }); cleanup(); terminar();
  await avanzar(); assert.equal(llamadas, 2);
});

for (const accion of ['handleCrear', 'handleCrearParametrizacion', 'guardarTipoPago', 'guardarVigencia']) {
  test(`${accion}: bloqueo inmediato y reintento tras error`, async () => {
    const states = [], refs = []; let s = 0, r = 0, rechazar, llamadas = 0;
    const escribir = () => { llamadas++; return new Promise((_, reject) => { rechazar = reject; }); };
    const ctx = vm.createContext({
      renovacionVacia: () => ({}), DEFAULT_MEMBERSHIP_BENEFITS: [],
      valorDuracionPago: () => '',
      useRef: current => refs[r++] ||= { current },
      useState: initial => { const i = s++; if (!(i in states)) states[i] = initial;
        return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
      useCallback: fn => fn, useEffect() {}, useParametrizacionRealtime() {},
      useReglasContables: () => ({ reglas: [], loading: false }), reglasContablesMembresia: () => [],
      toast: { error() {}, success() {} }, setTimeout() {},
      crearCompraMembresia: escribir, crearConfiguracionMembresia: escribir,
      guardarTipoPagoMembresia: escribir, guardarVigenciaMembresia: escribir,
    });
    vm.runInContext(compilar('src/app/hooks/useConfiguracionMembresia.ts') + '\nglobalThis.hook = useConfiguracionMembresia;', ctx);
    const form = ctx.hook();
    const primero = form[accion](); await form[accion](); assert.equal(llamadas, 1);
    rechazar(new Error('fallo simulado')); await primero;
    const segundo = form[accion](); assert.equal(llamadas, 2);
    rechazar(new Error('fallo simulado')); await segundo;
  });
}
