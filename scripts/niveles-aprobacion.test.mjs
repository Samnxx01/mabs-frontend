// Reglas puras del editor de niveles de aprobación de devoluciones.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/compras/nivelesAprobacion.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const m = modulo.exports;
const plano = (v) => JSON.parse(JSON.stringify(v));

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));
test('normaliza arreglo, JSON heredado, refs pobladas y orden con huecos', () => {
  assert.deepEqual(plano(m.normalizarNiveles([{ orden: 3, rolIds: [{ iud: 'a' }, 'b', 'b'], minimoAprobadores: 0 }, { orden: 1, rolIds: ['c'] }])),
    [{ orden: 1, rolIds: ['c'], minimoAprobadores: 1 }, { orden: 2, rolIds: ['a', 'b'], minimoAprobadores: 1 }]);
  assert.deepEqual(plano(m.normalizarNiveles('[{"orden":1,"rolIds":["x"],"minimoAprobadores":2}]')), [{ orden: 1, rolIds: ['x'], minimoAprobadores: 2 }]);
  assert.deepEqual(plano(m.normalizarNiveles('no json')), []);
  assert.deepEqual(plano(m.normalizarNiveles(null)), []);
});
test('agregar, quitar (reordena), alternar rol y mínimo', () => {
  let n = m.agregarNivel(m.agregarNivel([]));
  assert.deepEqual(plano(n.map((x) => x.orden)), [1, 2]);
  n = m.alternarRolNivel(n, 1, 'r1');
  assert.deepEqual(plano(n[1].rolIds), ['r1']);
  n = m.alternarRolNivel(n, 1, 'r1');
  assert.deepEqual(plano(n[1].rolIds), []);
  n = m.cambiarMinimoNivel(n, 0, '0');
  assert.equal(n[0].minimoAprobadores, 1);
  n = m.quitarNivel(m.alternarRolNivel(n, 1, 'r2'), 0);
  assert.deepEqual(plano(n), [{ orden: 1, rolIds: ['r2'], minimoAprobadores: 1 }]);
  assert.deepEqual(plano(m.alternarRol(['a'], 'b')), ['a', 'b']);
  assert.deepEqual(plano(m.alternarRol(['a', 'b'], 'a')), ['b']);
});
test('validación: al menos un nivel y un rol por nivel', () => {
  assert.match(m.validarNiveles([]), /al menos un nivel/);
  assert.match(m.validarNiveles([{ orden: 1, rolIds: [], minimoAprobadores: 1 }]), /nivel 1 necesita/);
  assert.equal(m.validarNiveles([{ orden: 1, rolIds: ['r'], minimoAprobadores: 1 }]), null);
});
