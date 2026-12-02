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

test('avisa solo tras varias lecturas estables con la versión nueva', () => {
  assert.deepEqual(correr([['f1', 'b1'], ['f2', 'b1'], ['f2', 'b1'], ['f2', 'b1']]), [false, false, false, true]);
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
