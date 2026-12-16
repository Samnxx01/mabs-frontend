import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const storage = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
};
function fixture() {
  const sessionStorage = storage(), localStorage = storage();
  const load = (file, imports = {}) => {
    const source = fs.readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
    const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const context = vm.createContext({ exports: {}, URL, URLSearchParams, sessionStorage, localStorage,
      require: name => {
        if (name in imports) return imports[name];
        throw Error('Unexpected dependency: ' + name);
      } });
    vm.runInContext(code, context);
    return context.exports;
  };
  const invalidation = load('app/services/attributionInvalidation.ts');
  const cart = load('app/utils/cartSessionAttribution.ts');
  const attribution = load('app/services/publicAttributionParams.ts', {
    '@/app/services/attributionInvalidation': invalidation,
    '@/app/utils/cartSessionAttribution': cart,
  });
  const seed = () => {
    sessionStorage.setItem('mabs_public_attribution_v1', JSON.stringify({ ref: 'test-token', guestSessionId: 'test-guest', linkCode: 'MABS-TEST', flow: 'referidos' }));
    sessionStorage.setItem('mabs_guest_session_id', 'test-guest');
    sessionStorage.setItem('mabs_referidos_flow', '1');
  };
  return { sessionStorage, localStorage, load, invalidation, cart, attribution, seed };
}

test('cancelar elimina las claves del intento y su sesion de carrito', () => {
  const f = fixture(); f.seed();
  f.localStorage.setItem('mabs_cart_session_id', 'test-guest');
  f.localStorage.setItem('mabs_cart_attribution_session', 'test-guest');
  f.invalidation.invalidateAttributionAttempt();
  for (const key of ['mabs_public_attribution_v1', 'mabs_guest_session_id', 'mabs_referidos_flow']) assert.equal(f.sessionStorage.getItem(key), null);
  assert.equal(f.localStorage.getItem('mabs_cart_session_id'), null);
  assert.equal(f.localStorage.getItem('mabs_cart_attribution_session'), null);
});

test('una URL antigua no restaura la atribucion invalidada', () => {
  const f = fixture(); f.seed(); f.invalidation.invalidateAttributionAttempt();
  f.attribution.capturePublicAttributionFromSearch('?ref=test-token&guestSessionId=test-guest');
  assert.equal(f.attribution.resolvePublicAttributionContext('?ref=test-token').ref, '');
  assert.equal(f.sessionStorage.getItem('mabs_public_attribution_v1'), null);
  assert.equal(f.invalidation.isInvalidatedAttributionSearch('?at=MABS-TEST'), true);
  assert.equal(f.invalidation.isInvalidatedAttributionSearch('?guestSessionId=new-guest'), false);
});

test('la limpieza conserva parametros ajenos y no elimina otro carrito', () => {
  const f = fixture(); f.seed();
  f.localStorage.setItem('mabs_cart_session_id', 'unrelated-cart');
  f.invalidation.invalidateAttributionAttempt();
  assert.equal(f.localStorage.getItem('mabs_cart_session_id'), 'unrelated-cart');
  assert.equal(f.invalidation.stripAttributionFromPath('/home?ref=test-token&categoria=skin#productos'), '/home?categoria=skin#productos');
});

test('una nueva pestana no reutiliza la sesion de carrito atribuida anterior', () => {
  const f = fixture(); f.seed(); f.cart.syncCartSessionWithAttribution();
  assert.equal(f.localStorage.getItem('mabs_cart_attribution_session'), 'test-guest');
  for (const key of ['mabs_public_attribution_v1', 'mabs_guest_session_id', 'mabs_referidos_flow']) f.sessionStorage.removeItem(key);
  f.cart.syncCartSessionWithAttribution();
  assert.equal(f.localStorage.getItem('mabs_cart_session_id'), null);
});

test('la membresia se abandona al volver al home; venta conserva tienda y checkout', () => {
  const f = fixture();
  const hook = f.load('app/hooks/useAttributionLifecycle.ts', {
    react: {}, 'react-router-dom': {}, 'react-toastify': { toast: { info: () => {} } },
    '@/app/services/publicAttributionParams': f.attribution,
    '@/app/services/attributionInvalidation': f.invalidation,
    '@/app/services/referralAttributionService': { isMembresiaReferidosPath: path => path.startsWith('/membresia/pago') },
    '@/app/services/governedNavigation': {
      getGovernedLoginPath: () => '/login', getGovernedRegisterPath: () => '/registro',
      getGovernedPublicHomePath: () => '/home', getGovernedPath: () => '/productos',
    }, '@/app/utils/wompiRetornoRedirect': {},
  });
  assert.equal(hook.isAttributionFlowPath('/membresia/pago/token', { flow: 'referidos' }), true);
  assert.equal(hook.isAttributionFlowPath('/home', { flow: 'referidos' }), false);
  assert.equal(hook.isAttributionFlowPath('/login', { flow: 'referidos' }), true);
  assert.equal(hook.isAttributionFlowPath('/producto/item', { flow: 'venta' }), true);
  assert.equal(hook.isAttributionFlowPath('/checkout', { flow: 'venta' }), true);
  assert.equal(hook.isAttributionFlowPath('/quienes-somos', { flow: 'venta' }), false);
});

test('al salir notifica con un solo toast aunque el efecto se ejecute dos veces', () => {
  const f = fixture(); f.seed();
  const avisos = [], navegaciones = [];
  const location = { pathname: '/home', search: '?ref=test-token&guestSessionId=test-guest', hash: '' };
  const hook = f.load('app/hooks/useAttributionLifecycle.ts', {
    react: { useLayoutEffect: effect => { effect(); effect(); }, useEffect: () => {} },
    'react-router-dom': { useLocation: () => location, useNavigate: () => (path, options) => navegaciones.push([path, options]) },
    'react-toastify': { toast: { info: (message, options) => avisos.push([message, options]) } },
    '@/app/services/publicAttributionParams': f.attribution,
    '@/app/services/attributionInvalidation': f.invalidation,
    '@/app/services/referralAttributionService': { isMembresiaReferidosPath: path => path.startsWith('/membresia/pago') },
    '@/app/services/governedNavigation': {
      getGovernedLoginPath: () => '/login', getGovernedRegisterPath: () => '/registro',
      getGovernedPublicHomePath: () => '/home', getGovernedPath: () => '/productos',
    }, '@/app/utils/wompiRetornoRedirect': { esRetornoWompiEnSearch: () => false },
  });
  hook.useAttributionLifecycle();
  assert.equal(avisos.length, 1);
  assert.ok(avisos[0][0].includes('invalid\u00f3'));
  assert.equal(avisos[0][1].toastId, 'attribution-invalidated');
  assert.equal(avisos[0][1].autoClose, 5000);
  assert.equal(navegaciones[0][0], '/home');
});


test('abrir enlace corto espera su resolucion y conserva venta en home', () => {
  const f = fixture();
  const avisos = [], navegaciones = [];
  const location = { pathname: '/home', search: '?at=MABS-VENTA', hash: '' };
  let efecto;
  const hook = f.load('app/hooks/useAttributionLifecycle.ts', {
    react: { useLayoutEffect: fn => { efecto = fn; }, useEffect: () => {} },
    'react-router-dom': { useLocation: () => location, useNavigate: () => path => navegaciones.push(path) },
    'react-toastify': { toast: { info: msg => avisos.push(msg) } },
    '@/app/services/publicAttributionParams': f.attribution,
    '@/app/services/attributionInvalidation': f.invalidation,
    '@/app/services/referralAttributionService': { isMembresiaReferidosPath: path => path.startsWith('/membresia/pago') },
    '@/app/services/governedNavigation': {
      getGovernedLoginPath: () => '/login', getGovernedRegisterPath: () => '/registro',
      getGovernedPublicHomePath: () => '/home', getGovernedPath: () => '/productos',
    }, '@/app/utils/wompiRetornoRedirect': { esRetornoWompiEnSearch: () => false },
  });
  for (const search of ['?at=MABS-VENTA', '?st=MABS-VENTA']) {
    location.search = search;
    hook.useAttributionLifecycle(); efecto();
    assert.equal(f.invalidation.isInvalidatedAttributionSearch(search), false);
    assert.equal(avisos.length, 0);
  }
  // El API resuelve el enlace de ventas aunque originType sea membresia.
  f.attribution.applyResolvedAttributionToStorage({ ref: 'token-venta', guestSessionId: 'guest-venta',
    originType: 'membresia', flow: 'venta', pipelineB: true, redirectTo: 'home', linkCode: 'MABS-VENTA' });
  location.search = '';
  hook.useAttributionLifecycle(); efecto();
  assert.equal(avisos.length, 0);
  assert.equal(navegaciones.length, 0);
  assert.equal(f.attribution.getStoredPublicAttribution().guestSessionId, 'guest-venta');
  // Salir realmente del flujo sigue invalidando el intento.
  location.pathname = '/quienes-somos';
  hook.useAttributionLifecycle(); efecto();
  assert.equal(avisos.length, 1);
  assert.equal(f.invalidation.isInvalidatedAttributionSearch('?at=MABS-VENTA'), true);
});

test('un codigo corto nuevo no invalida por anticipado el contexto previo de membresia', () => {
  const f = fixture(); f.seed();
  const avisos = [];
  const hook = f.load('app/hooks/useAttributionLifecycle.ts', {
    react: { useLayoutEffect: fn => fn(), useEffect: () => {} },
    'react-router-dom': { useLocation: () => ({ pathname: '/home', search: '?at=MABS-NUEVO', hash: '' }), useNavigate: () => () => {} },
    'react-toastify': { toast: { info: msg => avisos.push(msg) } },
    '@/app/services/publicAttributionParams': f.attribution,
    '@/app/services/attributionInvalidation': f.invalidation,
    '@/app/services/referralAttributionService': {},
    '@/app/services/governedNavigation': {},
    '@/app/utils/wompiRetornoRedirect': { esRetornoWompiEnSearch: () => false },
  });
  hook.useAttributionLifecycle();
  assert.equal(avisos.length, 0);
  assert.equal(f.invalidation.isInvalidatedAttributionSearch('?at=MABS-NUEVO'), false);
});
