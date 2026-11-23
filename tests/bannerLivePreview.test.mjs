import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const exports = {};
const DIR = 'src/app/presentation/components/admin';
const compilar = (archivo) => ts.transpileModule(readFileSync(archivo, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
// El componente separó su lógica en un hook y un archivo de tipos: se cargan con la misma resolución simulada.
const cargarLocal = (archivo) => {
  const modulo = {};
  vm.runInNewContext(compilar(archivo), { exports: modulo, require: resolver });
  return modulo;
};
function resolver(name) {
  if (name.includes('/ui/button')) return { Button: ({ children, variant, size, ...props }) => React.createElement('button', props, children) };
  if (name.includes('AboutUsWidget')) return { __esModule: true, default: () => null };
  if (name.startsWith('./hooks/')) return cargarLocal(`${DIR}/hooks/${name.slice('./hooks/'.length)}.ts`);
  if (name.startsWith('./')) return cargarLocal(`${DIR}/${name.slice(2)}.ts`);
  return require(name);
}
vm.runInNewContext(compilar(`${DIR}/BannerLivePreview.tsx`), { exports, require: resolver });
const render = (form, imagenActual) => renderToStaticMarkup(React.createElement(exports.default, { form, imagenActual }));
const form = { tittle: 'Título', subtittle: '', body: 'Descripción', buttonText: 'Visítanos', buttonLink: '/destino', imagenModo: 'FONDO', ajusteImagen: 'COVER' };

test('la vista previa ofrece móvil y PC dentro de un viewport independiente', () => {
  const html = render(form, '/imagen-guardada.jpg');
  assert.match(html, />Móvil<\/button>/);
  assert.match(html, />PC<\/button>/);
  assert.match(html, /<iframe[^>]*title="Vista previa del banner en PC"/);
  assert.match(html, /width:1216px/);
  assert.match(html, /sandbox="allow-same-origin"/);
  assert.doesNotMatch(html, /Selecciona una imagen/);
});
test('orienta sobre la imagen pendiente sin bloquear la previsualización de solo texto', () => {
  assert.match(render(form), /Selecciona una imagen/);
  assert.doesNotMatch(render({ ...form, imagenModo: 'TEXTO' }), /Selecciona una imagen/);
});
