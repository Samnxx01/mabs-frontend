import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/presentation/components/common/CorporateFavicon.tsx', import.meta.url), 'utf8');
const compilado = ts.transpileModule(`${fuente}\nexport { applyCorporateMetadata, applyFavicon };`, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function preparar() {
  const elementos = new Map();
  const elemento = () => ({ setAttribute(k, v) { this[k] = v; }, removeAttribute(k) { delete this[k]; } });
  const document = {
    title: 'Título parametrizado anterior',
    querySelector(selector) {
      if (!elementos.has(selector)) elementos.set(selector, elemento());
      return elementos.get(selector);
    },
    createElement: elemento, head: { appendChild() {} },
  };
  const exports = {};
  vm.runInNewContext(compilado, { exports, require: () => ({}), document,
    window: { location: { origin: 'https://entorno.example', pathname: '/home' } } });
  return { document, exports };
}
test('la pestaña toma el título de SEO o perfil y conserva el anterior si la API falla', () => {
  const { document, exports } = preparar();
  exports.applyCorporateMetadata({ razon_social: 'Empresa parametrizada' }, null, { title: 'Título SEO guardado' });
  assert.equal(document.title, 'Título SEO guardado');
  exports.applyCorporateMetadata({ razon_social: 'Empresa parametrizada' }, null, null);
  assert.equal(document.title, 'Empresa parametrizada');
  exports.applyCorporateMetadata(null, null, null);
  assert.equal(document.title, 'Empresa parametrizada');
});
test('favicon y apple icon se actualizan con el logo parametrizado y no se reemplazan al fallar', () => {
  const { document, exports } = preparar();
  exports.applyFavicon('https://imagen.example/logo.png', 'image/png');
  exports.applyFavicon(null);
  assert.equal(document.querySelector('link[rel="icon"]').href, 'https://imagen.example/logo.png');
  assert.equal(document.querySelector('link[rel="apple-touch-icon"]').href, 'https://imagen.example/logo.png');
});
