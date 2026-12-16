import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/app/hooks/useMiniCartCheckout.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');

function montar({ token = null, contexto = {}, error = null } = {}) {
  const traza = [], estados = [];
  let cursor = 0;
  const sandbox = vm.createContext({
    useRef: (initial) => { const index=cursor++; if (!(index in estados)) estados[index]={current:initial}; return estados[index]; },
    useState: (initial) => {
      const index = cursor++;
      if (!(index in estados)) estados[index] = initial;
      return [estados[index], (value) => { estados[index] = value; }];
    },
    useNavigate: () => (...args) => traza.push(['navigate', ...args]),
    getNavigationSearch: () => '?referido=abc',
    capturePublicAttributionFromSearch: (search) => traza.push(['capture', search]),
    hydrateGeneradorEnlaceVentasAttribution: async (search) => traza.push(['hydrate', search]),
    getAuthToken: () => token,
    getCheckoutPaymentPath: () => '/checkout',
    buildCheckoutNavigationState: (options) => options,
    persistCheckoutFacturacionHandoff: (datos) => traza.push(['persist', datos]),
    terceroService: { obtenerMiContextoFacturacion: async () => {
      traza.push(['contexto']);
      if (error) throw error;
      return contexto;
    } },
    toast: { error: (message) => traza.push(['error', message]) },
    Error,
  });
  vm.runInContext(`${source}\nglobalThis.hook = useMiniCartCheckout;`, sandbox);
  return { traza, render: () => { cursor = 0; return sandbox.hook(); } };
}

test('invitado conserva atribucion y entra al checkout sin consultar tercero', async () => {
  const m = montar();
  await m.render().finalizarCompra();
  assert.deepEqual(m.traza.map(([step]) => step), ['capture', 'hydrate', 'navigate']);
  assert.equal(m.render().billingOpen, false);
});

test('doble clic al finalizar consulta una sola vez la identidad fiscal', async () => {
  const m=montar({token:'sesion'}),h=m.render();await Promise.all([h.finalizarCompra(),h.finalizarCompra()]);
  assert.equal(m.traza.filter(x=>x[0]==='contexto').length,1);
});

test('usuario con sesion abre confirmacion precargada y puede facturar a otra persona', async () => {
  const datos = { tipoPersona: 'NATURAL', nombreCompleto: 'Comprador', numeroDocumento: '123' };
  const m = montar({ token: 'sesion', contexto: { existeTercero: true, datosFacturacion: datos } });
  await m.render().finalizarCompra();
  assert.deepEqual(m.traza.map(([step]) => step), ['capture', 'hydrate', 'contexto']);
  assert.equal(m.render().billingOpen, true);
  assert.equal(m.render().permitirOtro, true);
  assert.equal(m.render().datosSugeridos, datos);
  m.render().continuarCheckout({ ...datos, esTerceroAlterno: true });
  assert.equal(m.traza.at(-1)[2].state.datosFacturacion.esTerceroAlterno, true);
});

test('usuario sin tercero abre formulario con sugerencias y no navega', async () => {
  const datos = { email: 'comprador@example.com' };
  const m = montar({ token: 'sesion', contexto: { datosSugeridos: datos } });
  await m.render().finalizarCompra();
  assert.equal(m.render().billingOpen, true);
  assert.equal(m.render().datosSugeridos, datos);
  assert.equal(m.traza.some(([step]) => step === 'navigate'), false);
});

test('error de consulta informa el mensaje y no inicia checkout', async () => {
  const m = montar({ token: 'sesion', error: new Error('No disponible') });
  await m.render().finalizarCompra();
  assert.deepEqual(m.traza.at(-1), ['error', 'No disponible']);
  assert.equal(m.traza.some(([step]) => step === 'navigate'), false);
});
