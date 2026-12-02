import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync('src/app/services/routeActionLinks.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext },
}).outputText;
const { resolveRouteActionLink: resolve, resolveRoutePageLink } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const route = { component: 'EditarRuta', estadoRuta: true, path: '/admin/editor?modo=detalle#datos' };

test('la entrada al subformulario conserva el path completo parametrizado', () => {
  const path = '/public/render/estado-sistema/configuracion-sistemas';
  assert.equal(resolveRoutePageLink({ path, component: 'ConfiguracionDiagnostico' }), path);
  assert.equal(resolveRoutePageLink({ path: path + '?modo=detalle#configuracion' }), path + '?modo=detalle#configuracion');
  for (const path of ['', 'ConfiguracionDiagnostico', '//externo.com', '/\\externo.com', '/ruta con espacio']) {
    assert.equal(resolveRoutePageLink({ path }), undefined);
  }
});

test('usa el path registrado y conserva parámetros y fragmento al pasar el ID', () => {
  assert.equal(resolve([route], 'EditarRuta', 'a/b'), '/admin/editor?modo=detalle&rutaId=a%2Fb#datos');
  assert.equal(resolve([{ ...route, path: '/admin/nuevo-editor' }], 'EditarRuta', 'id'), '/admin/nuevo-editor?rutaId=id');
});

test('no inventa enlaces cuando falta configuración, está inactiva o es ambigua', () => {
  for (const routes of [[], [route, route], [{ ...route, estadoRuta: false }]]) {
    assert.equal(resolve(routes, 'EditarRuta', 'id'), undefined);
  }
  assert.equal(resolve([route], 'EditarRuta', ''), undefined);
});

test('rechaza destinos externos y rutas con barras inversas', () => {
  for (const path of ['//externo.com', '/\\externo.com', 'https://externo.com']) {
    assert.equal(resolve([{ ...route, path }], 'EditarRuta', 'id'), undefined);
  }
});
