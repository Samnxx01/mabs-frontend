import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { UNSAFE_createBrowserHistory as createBrowserHistory } from 'react-router';

const context = vm.createContext({ exports: {}, URL, WeakSet });
vm.runInContext(ts.transpileModule(readFileSync('src/app/router/navegacionPrivada.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, context);
const { instalarNavegacionPrivada, leerUbicacionNavegacion } = context.exports;

function navegador(path) {
  let entries = [{ url: new URL(path, 'https://tienda.test'), state: null }];
  let index = 0;
  const listeners = new Set();
  const write = (state, value, push) => {
    const url = value == null ? entries[index].url : new URL(String(value), entries[index].url);
    if (url.origin !== 'https://tienda.test') throw new Error('SecurityError');
    const entry = { url, state: structuredClone(state) };
    if (push) { entries = entries.slice(0, ++index); entries.push(entry); } else entries[index] = entry;
  };
  return {
    get location() { return entries[index].url; },
    history: {
      get state() { return entries[index].state; },
      pushState(state, _unused, value) { write(state, value, true); },
      replaceState(state, _unused, value) { write(state, value, false); },
      go(delta) { index += delta; for (const listener of listeners) listener(); },
    },
    addEventListener(_name, listener) { listeners.add(listener); },
    removeEventListener(_name, listener) { listeners.delete(listener); },
  };
}

test('React Router lee parámetros de entrada mientras la barra queda limpia', () => {
  const browser = navegador('/activar-cuenta?nombre=Nombre&error=token-invalido');
  instalarNavegacionPrivada(browser);
  assert.equal(browser.location.search, '');
  const router = createBrowserHistory({ window: browser, v5Compat: true });
  assert.equal(new URLSearchParams(router.location.search).get('nombre'), 'Nombre');
  assert.equal(router.location.pathname, '/activar-cuenta');
  assert.equal(router.location.mask.search, '');
});

test('filtros y acciones conservan estado al navegar, recargar y volver atrás', () => {
  const browser = navegador('/productos?q=labial');
  instalarNavegacionPrivada(browser);
  const router = createBrowserHistory({ window: browser, v5Compat: true });
  const cambios = [];
  router.listen(({ location }) => cambios.push(location));
  router.push('/admin/gobernanza?accion=editar&tenantId=interno', { modal: true });
  assert.equal(browser.location.search, '');
  assert.equal(new URLSearchParams(cambios.at(-1).search).get('accion'), 'editar');
  assert.equal(cambios.at(-1).state.modal, true);
  instalarNavegacionPrivada(browser);
  const recarga = createBrowserHistory({ window: browser });
  assert.equal(recarga.location.search, '?accion=editar&tenantId=interno');
  router.go(-1);
  assert.equal(cambios.at(-1).search, '?q=labial');
  assert.equal(browser.location.pathname, '/productos');
  router.go(1);
  assert.equal(cambios.at(-1).search, '?accion=editar&tenantId=interno');
  router.replace('/admin/gobernanza');
  assert.equal(router.location.search, '');
  assert.equal(browser.history.state.masked, undefined);
});

test('recuperación, invitación y retorno de pago preservan tokens sin mostrarlos', () => {
  for (const [path, visible] of [
    ['/recuperar/token-firmado?correo=cuenta', '/recuperar-contrasena'],
    ['/membresia/pago/invitacion?compra=cuenta', '/membresia/pago'],
    ['/membresia/pago?wompi=retorno&flow=membresia&id=pago&reference=ref', '/membresia/pago'],
    ['/public/render/finalizar-compra#wompi=retorno&id=pago', '/public/render/finalizar-compra'],
  ]) {
    const browser = navegador(path);
    instalarNavegacionPrivada(browser);
    assert.equal(browser.location.pathname, visible);
    assert.equal(browser.location.search, '');
    assert.equal(browser.location.hash, '');
    const router = createBrowserHistory({ window: browser });
    const expected = new URL(path, 'https://tienda.test');
    assert.equal(router.location.pathname, expected.pathname);
    assert.equal(router.location.search, expected.search);
    assert.equal(leerUbicacionNavegacion(browser).hash, expected.hash);
  }
});

test('los anclajes de contenido se conservan y no permite cambiar a otro origen', () => {
  const browser = navegador('/home?ref=referido#contacto');
  instalarNavegacionPrivada(browser);
  assert.equal(browser.location.hash, '#contacto');
  assert.throws(() => browser.history.pushState({}, '', 'https://otro.test/?token=x'), /SecurityError/);
});
