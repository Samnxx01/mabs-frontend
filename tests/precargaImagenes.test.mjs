import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const codigo = ts.transpileModule(fs.readFileSync(new URL('../src/app/utils/precargarImagen.ts', import.meta.url), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
const { precargarImagen, decodificarImagen } = await import('data:text/javascript;base64,' + Buffer.from(codigo).toString('base64'));
test('no revela una imagen descargada hasta terminar decode()', async () => {
  let terminar;
  let lista = false;
  const tarea = decodificarImagen({ complete: true, naturalWidth: 100, decode: () => new Promise(r => { terminar = r; }) }).then(() => { lista = true; });
  await Promise.resolve(); assert.equal(lista, false);
  terminar(); await tarea; assert.equal(lista, true);
});
test('precarga comparte solicitudes y espera carga y decodificacion', async () => {
  const original = globalThis.Image;
  const imagenes = []; let terminar; let lista = false;
  globalThis.Image = class { constructor() { this.complete = false; this.naturalWidth = 0; imagenes.push(this); } decode() { return new Promise(r => { terminar = r; }); } };
  try {
    const a = precargarImagen('/imagen-completa.jpg'); const b = precargarImagen('/imagen-completa.jpg');
    assert.equal(a, b); assert.equal(imagenes.length, 1);
    void a.then(() => { lista = true; });
    imagenes[0].complete = true; imagenes[0].naturalWidth = 100; imagenes[0].onload();
    await Promise.resolve(); assert.equal(lista, false);
    terminar(); assert.equal(await a, '/imagen-completa.jpg');
  } finally { globalThis.Image = original; }
});
test('una imagen fallida permite reintento sin quedarse bloqueada en cache', async () => {
  const original = globalThis.Image; const imagenes = [];
  globalThis.Image = class { constructor() { imagenes.push(this); } };
  try {
    const a = precargarImagen('/fallida.jpg'); imagenes[0].onerror(); await assert.rejects(a);
    const b = precargarImagen('/fallida.jpg'); assert.equal(imagenes.length, 2); imagenes[1].onerror(); await assert.rejects(b);
  } finally { globalThis.Image = original; }
});
test('rechaza imagen incompleta y admite navegadores sin decode', async () => {
  await assert.rejects(decodificarImagen({ complete: false, naturalWidth: 100 }));
  await decodificarImagen({ complete: true, naturalWidth: 100 });
});
