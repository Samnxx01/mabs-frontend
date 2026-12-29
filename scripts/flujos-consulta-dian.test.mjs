// Valores puros de los flujos de consulta DIAN: filtro de facturación, estado de clave técnica y ayudas.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/dian/flujosConsultaDian.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { consultaFactura, resultadoDesdeZip, parametrosFacturas, estadoClave, etiquetaPrefijo, etiquetaTipoFactura, AYUDA_FLUJOS_DIAN, interpretarResultadoDian, terceroFactura } = modulo.exports;
const plano = (v) => JSON.parse(JSON.stringify(v));

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));
test('filtro: TODAS no envía tipo; página mínima 1; búsqueda recortada', () => {
  assert.deepEqual(plano(parametrosFacturas({ busqueda: '', tipo: 'TODAS', page: 0 })), { page: '1' });
  assert.deepEqual(plano(parametrosFacturas({ busqueda: ' FE1 ', tipo: 'PURCHASE', page: 3 })), { page: '3', tipo: 'PURCHASE', busqueda: 'FE1' });
  assert.equal(parametrosFacturas({ busqueda: 'x'.repeat(200), tipo: 'SALE', page: 1 }).busqueda.length, 120);
  assert.deepEqual(plano(parametrosFacturas({ busqueda: '', tipo: 'TODAS', page: 2, limite: 10 })), { page: '2', limite: '10' });
  assert.deepEqual(plano(parametrosFacturas({ busqueda: '', tipo: 'TODAS', page: 1, limite: 30 })), { page: '1' });
});
test('estado y etiquetas', () => {
  assert.equal(estadoClave('COINCIDE'), 'COINCIDE');
  assert.equal(estadoClave('otro'), 'PENDIENTE');
  assert.equal(etiquetaPrefijo('DIST'), 'Factura electrónica');
  assert.equal(etiquetaPrefijo('DS'), 'Documento soporte');
  assert.equal(etiquetaTipoFactura('PURCHASE'), 'Compra');
});
test('cada flujo tiene ayuda con pasos', () => {
  for (const clave of ['resoluciones', 'claveTecnica', 'facturacion']) assert.ok(AYUDA_FLUJOS_DIAN[clave].pasos.length >= 4, clave);
});
test('consulta por ZipKey si hubo envío; sin envío no consulta; si no, por CUFE', () => {
  assert.equal(consultaFactura({ cufe: 'a', transmission: { status: 'ACCEPTED', responseMetadata: { zipKey: 'z-1' } } }), 'ZIP');
  assert.equal(consultaFactura({ cufe: 'a', transmission: { status: 'NOT_REQUESTED' } }), 'SIN_ENVIAR');
  assert.equal(consultaFactura({ cufe: 'a' }), 'SIN_ENVIAR');
  assert.equal(consultaFactura({ cufe: 'a', transmission: { status: 'ACCEPTED' } }), 'CUFE');
  const ok = resultadoDesdeZip('c', { ok: true, data: { ok: true, status: 'Procesado Correctamente.', raw: [{ StatusCode: '00' }] } });
  assert.deepEqual(plano([ok.data.esValida, ok.data.codigoEstado, ok.data.mensajeError]), [true, '00', null]);
  const mal = resultadoDesdeZip('c', { ok: true, data: { ok: false, status: 'Rechazado', errores: ['FAD09e', 'FAJ28'] } });
  assert.equal(mal.data.mensajeError, 'FAD09e; FAJ28');
});
test('interpretación: válida, 66 por CUFE explica set de pruebas, 66 por ZIP, 99 y genérico', () => {
  assert.equal(interpretarResultadoDian({ esValida: true, codigoEstado: '00' }, 'CUFE').tono, 'exito');
  const cufe66 = interpretarResultadoDian({ esValida: false, codigoEstado: '66' }, 'CUFE');
  assert.equal(cufe66.tono, 'aviso');
  assert.match(cufe66.explicacion, /ZipKey/);
  assert.match(interpretarResultadoDian({ codigoEstado: '66' }, 'ZIP').explicacion, /ZipKey/);
  assert.equal(interpretarResultadoDian({ codigoEstado: '99' }, 'XML').tono, 'error');
  assert.equal(interpretarResultadoDian({ codigoEstado: '90', descripcion: 'X' }, 'XML').explicacion, 'X');
});
test('tercero: proveedor en compras, cliente en ventas', () => {
  const f = { customer: { name: 'Cli', nit: '1' }, supplier: { name: 'Prov', nit: '9' } };
  assert.deepEqual(plano(terceroFactura({ ...f, type: 'PURCHASE' })), { nombre: 'Prov', nit: '9' });
  assert.deepEqual(plano(terceroFactura({ ...f, type: 'SALE' })), { nombre: 'Cli', nit: '1' });
  assert.deepEqual(plano(terceroFactura({})), { nombre: '—', nit: '' });
});
