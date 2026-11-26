import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const estado = {
  datos: { corporativos: [{ id: 'corporativo', nombre: 'Empresa' }],
    usuarios: [{ id: 'usuario', corporativoId: 'corporativo', nombre: 'Ana', correo: 'ana@example.com' }], siguiente: null },
  buscar: '', setBuscar() {}, valorConsultado: '', cargando: false, error: '', cargarMas() {}, actualizar() {},
};
const ui = new Proxy({}, { get: () => ({ children, id }) => React.createElement('div', { id }, children) });
function cargar(archivo) {
  const exports = {};
  const compiled = ts.transpileModule(readFileSync(archivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(compiled, { exports, require(name) {
    if (name === '@/app/hooks/usePatrocinadoresPublicidad') return { usePatrocinadoresPublicidad: () => estado };
    if (name.startsWith('@/components/ui/')) return ui;
    if (name === '@/app/presentation/components/common/Precarga') return { default: () => null };
    return require(name);
  } });
  return exports.default;
}
const Selector = cargar('src/app/presentation/components/admin/PatrocinadorPublicidadSelect.tsx');
const Catalogo = cargar('src/app/presentation/pages/admin/PatrocinadoresPublicidad.tsx');

test('el editor agrupa usuarios por corporativo sin mostrar el campo de todos los corporativos', () => {
  const html = renderToStaticMarkup(React.createElement(Selector, { value: '', onChange() {} }));
  assert.doesNotMatch(html, /Todos los corporativos autorizados|patrocinador-corporativo/);
  assert.match(html, /Empresa/);
  assert.match(html, /Ana/);
  assert.match(html, /Usar USER_REFERIDOS_PADRE/);
});
test('el componente independiente muestra el catálogo consumido del endpoint', () => {
  const html = renderToStaticMarkup(React.createElement(Catalogo));
  assert.match(html, /Patrocinadores de referidos/);
  assert.match(html, /Empresa/);
  assert.match(html, /ana@example.com/);
});
test('el manifiesto descubre el GET tanto para el catálogo como para Publicidad', () => {
  const manifiesto = JSON.parse(readFileSync('src/app/generated/endpointsPorVista.json', 'utf8'));
  for (const componente of ['PublicidadPanel', 'PatrocinadoresPublicidad']) {
    assert.ok(manifiesto.componentes[componente].some(endpoint => endpoint.method === 'GET'
      && endpoint.path === '/api/configuration/contenido/patrocinadores'));
  }
});
