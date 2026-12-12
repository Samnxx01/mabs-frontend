import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync('src/app/services/rutas/clasificacionRutas.ts', 'utf8');
const code = ts.transpileModule(source.replaceAll('import.meta.env', '({})'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const exports = {};
vm.runInNewContext(code, { exports, console, require: () => ({
  normalizeRoutePath: path => '/' + String(path || '').replace(/^\/+|\/+$/g, ''),
  toRelativeRoutePath: path => String(path || '').replace(/^\/+/, ''),
}) });
const route = { path: '/public/render/estado-sistema/configuracion-sistemas', component: 'ConfiguracionDiagnostico', estadoRuta: true, accessTypeCodes: ['PRIVATE'] };

test('subformulario privado conserva el path completo fuera del prefijo admin', () => {
  const rows = exports.resolvePrivateStandaloneRoutes([route]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].path, 'public/render/estado-sistema/configuracion-sistemas');
  assert.equal(rows[0].component, 'ConfiguracionDiagnostico');
});
test('no inventa rutas autorizadas ni duplica públicas, híbridas, admin o inactivas', () => {
  assert.equal(exports.resolvePrivateStandaloneRoutes([]).length, 0);
  const rows = exports.resolvePrivateStandaloneRoutes([
    { ...route, path: '/admin/ajustes' }, { ...route, estadoRuta: false },
    { ...route, accessTypeCodes: ['PUBLIC'] }, { ...route, accessTypeCodes: ['PUBLIC', 'PRIVATE'] },
  ]);
  assert.equal(rows.length, 0);
});
