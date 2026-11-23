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
const source = ts.transpileModule(readFileSync('src/app/presentation/components/about/AboutUsWidget.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
vm.runInNewContext(source, { exports, require(name) {
  if (name.endsWith('.css')) return {};
  if (name.includes('ImagenDinamica')) return { __esModule: true, default: props => React.createElement('img', props) };
  if (name.includes('/ui/button')) return { Button: ({ children, variant, size, ...props }) => React.createElement('button', props, children) };
  if (name.includes('/ui/badge')) return { Badge: ({ children, variant, ...props }) => React.createElement('span', props, children) };
  if (name === 'lucide-react') return { X: () => null };
  if (name.includes('sanitizeRichText')) return { sanitizeRichText: value => value, richTextToPlain: value => value.replace(/<[^>]*>/g, '') };
  return require(name);
} });
const contenido = { imagen: '/banner.jpg', badge: 'Oferta', tituloHtml: 'Mi título', descripcionHtml: '<p>Mi descripción</p>',
  puntosClave: [], botonTexto: 'Visítanos', botonLink: '/destino' };
const render = cambios => renderToStaticMarkup(React.createElement(exports.default, {
  contenido: { ...contenido, ...cambios }, visual: { flotante: false, cerrable: true, ancho: '100%' },
}));

test('la imagen completa conserva el botón y permite ocultar los textos', () => {
  const html = render({ imagenModo: 'FONDO', ajusteImagen: 'COVER' });
  assert.match(html, /object-cover/);
  assert.match(html, /Visítanos/);
  assert.doesNotMatch(html, /<h2/);
});
test('permite conservar título, descripción y etiqueta sobre la imagen', () => {
  const html = render({ imagenModo: 'FONDO', bannerResponsive: { mostrarTextos: true } });
  assert.match(html, /<h2[^>]*>Mi título/);
  assert.match(html, /Mi descripción/);
  assert.match(html, /Oferta/);
  assert.match(html, /Visítanos/);
});
test('solo textos oculta la imagen y conserva el contenido y botón', () => {
  const html = render({ imagenModo: 'TEXTO' });
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<h2/);
  assert.match(html, /Visítanos/);
});
test('aplica medidas distintas por dispositivo y permite mostrar la imagen sin recorte', () => {
  const html = render({ imagenModo: 'FONDO', ajusteImagen: 'CONTAIN',
    bannerResponsive: { movil: { ancho: 100, alto: 240 }, escritorio: { ancho: 80, alto: 520 } } });
  assert.match(html, /--banner-ancho-movil:100%/);
  assert.match(html, /--banner-ancho-pc:80%/);
  assert.match(html, /--banner-alto-movil:240px/);
  assert.match(html, /--banner-alto-pc:520px/);
  assert.match(html, /object-contain/);
});
