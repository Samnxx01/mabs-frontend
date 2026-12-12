// Fija dos correcciones: respaldo del consecutivo recalculado y contadores inventados en las publicaciones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const js = ts.transpileModule(readFileSync('src/app/services/billing/proximoConsecutivo.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText.replace(/export const /g, 'const ');
const contexto = vm.createContext({});
vm.runInContext(`${js}\nglobalThis.f = proximoTrasRecalculo;`, contexto);
const proximo = contexto.f;

test('el consecutivo recalculado usa «siguiente» cuando no viene «proximoConsecutivo»', () => {
  assert.equal(proximo({ proximoConsecutivo: 12, siguiente: 99 }), 12);
  assert.equal(proximo({ siguiente: 7 }), 7);
  assert.equal(proximo({ proximoConsecutivo: null, siguiente: '8' }), 8);
  assert.equal(proximo({ proximoConsecutivo: 0, siguiente: 5 }), 0);
  assert.equal(proximo({}), 0);
  assert.equal(proximo({ proximoConsecutivo: -3 }), 0);
});

test('las publicaciones no inventan contadores al azar', () => {
  // El estado de la tarjeta vive en su hook: se revisan los dos archivos.
  for (const ruta of ['src/app/presentation/components/posts/PostCard.tsx', 'src/app/hooks/contenido/useTarjetaPost.ts']) {
    assert.equal(readFileSync(ruta, 'utf8').includes('Math.random'), false);
  }
});
