import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const codigo = ts.transpileModule(readFileSync('src/app/services/pagos/conciliacionPago.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { ESTADOS_AUDITORIA_PRODUCTO, describirConciliacion, conDetalleConciliacion } = await import(
  `data:text/javascript;base64,${Buffer.from(codigo).toString('base64')}`
);

test('el filtro de auditoria de productos incluye ERROR', () => {
  assert.ok(ESTADOS_AUDITORIA_PRODUCTO.some((e) => e.valor === 'ERROR'));
});

test('describe el motivo con los montos esperado y recibido convertidos desde centavos', () => {
  const texto = describirConciliacion({
    motivo: 'MONTO_DISTINTO', montoEsperado: 500000, monedaEsperada: 'COP', montoRecibido: 100, monedaRecibida: 'COP',
  });
  assert.match(texto, /Monto distinto: esperado 5\.000 COP, recibido 1 COP/);
});

test('sin conciliacion la fila queda con detalle vacio', () => {
  assert.deepEqual(conDetalleConciliacion([{ id: 1 }]), [{ id: 1, detalleConciliacion: '' }]);
});
