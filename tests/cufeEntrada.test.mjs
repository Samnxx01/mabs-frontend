// Entrada del CUFE en el consultor DIAN: un salto de línea pegado (convertido en espacio) ya no invalida el valor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const CUFE = '5e2b9ae4bd15838394845e6c2b1bcb91c81c716cc493bde5b0086a033244b1833ea54e230b6b98c1debc3aea3db47ebf';

test('normalizarCufe quita espacios, saltos y caracteres invisibles sin tocar los hexadecimales', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  assert.equal(CUFE.length, 96);
  assert.equal(s.normalizarCufe(`${CUFE.slice(0, 80)} \n${CUFE.slice(80)}`), CUFE);
  assert.equal(s.normalizarCufe(` \u200B${CUFE}\uFEFF\u00A0`), CUFE);
});

test('motivoCufeInvalido acepta 96 hex y explica cualquier otro caso', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  assert.equal(s.motivoCufeInvalido(CUFE), null);
  assert.match(s.motivoCufeInvalido(CUFE.slice(0, 95)), /tiene 95/);
  assert.match(s.motivoCufeInvalido(`${CUFE.slice(0, 95)}\u0435`), /no hexadecimal.*U\+0435/); // «е» cirílica, idéntica a la «e» latina
  assert.match(s.motivoCufeInvalido(`${CUFE.slice(0, 95)}g`), /«g»/);
});
