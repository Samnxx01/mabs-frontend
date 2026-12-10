import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/services/comun/compuertaDespliegue.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
const { evaluarDespliegue, estadoInicialCompuerta, registrarAviso } = await import(`data:text/javascript,${encodeURIComponent(js)}`);

const correr = (muestras) => {
  let estado = estadoInicialCompuerta();
  return muestras.map(([front, back, backDisponible = true]) => {
    const r = evaluarDespliegue(estado, { front, back, backDisponible }, 'f1');
    estado = r.estado;
    return r.listo;
  });
};

test('sin cambios no se avisa', () => {
  assert.deepEqual(correr([['f1', 'b1'], ['f1', 'b1'], ['f1', 'b1'], ['f1', 'b1']]), [false, false, false, false]);
});

const veces = (n, muestra) => Array.from({ length: n }, () => muestra);

test('si cambiaron ambos, avisa tras tres lecturas estables', () => {
  assert.deepEqual(correr([['f1', 'b1'], ['f2', 'b2'], ['f2', 'b2'], ['f2', 'b2']]), [false, false, false, true]);
});

test('si solo cambió uno, espera quince lecturas por si el otro viene en camino', () => {
  for (const muestra of [['f2', 'b1'], ['f1', 'b2']]) {
    const listos = correr([['f1', 'b1'], ...veces(15, muestra)]);
    assert.equal(listos.indexOf(true), 15);
  }
});

test('backend y luego frontend producen un solo aviso, con los dos ya publicados', () => {
  const listos = correr([['f1', 'b1'], ...veces(9, ['f1', 'b2']), ...veces(3, ['f2', 'b2'])]);
  assert.equal(listos.indexOf(true), listos.length - 1);
});

test('mientras el backend no responde o vuelve a cambiar, se sigue esperando', () => {
  assert.deepEqual(
    correr([['f1', 'b1'], ['f2', 'b1'], ['f2', null, false], ['f2', 'b2'], ['f2', 'b2'], ['f2', 'b2']]),
    [false, false, false, false, false, true],
  );
});

test('si el frontend aún no responde no se ofrece recargar', () => {
  assert.deepEqual(correr([['f1', 'b1'], [null, 'b2'], [null, 'b2'], [null, 'b2']]), [false, false, false, false]);
});

test('el aviso de una versión se muestra máximo dos veces y una versión nueva vuelve a contar', () => {
  let registro = null;
  const vistos = ['v2', 'v2', 'v2', 'v2', 'v3'].map((clave) => {
    const r = registrarAviso(registro, clave);
    registro = r.registro;
    return r.mostrar;
  });
  assert.deepEqual(vistos, [true, true, false, false, true]);
});
