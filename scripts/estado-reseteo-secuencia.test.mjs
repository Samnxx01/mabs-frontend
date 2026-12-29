// Mapeo puro del estado de reseteo de una secuencia (sandbox/producción, ciclo e historial).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/billing/estadoReseteoSecuencia.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { mapearEstadoReseteo, textoCiclo, opcionesAmbienteSecuencia, avisoAmbienteSecuencia } = modulo.exports;
const plano = (v) => JSON.parse(JSON.stringify(v));

const respuesta = {
  codigo: 'INVOICE_ELECTRONIC', esFacturaElectronica: true, reseteoPermitido: false, motivoBloqueo: 'faltan 6',
  ambientes: [
    { ambiente: 'HABILITACION', activo: true, configuracion: { version: 2 }, resolucion: { numeroResolucion: '187', prefijo: 'SETP', rangoDesde: 1, rangoHasta: 10 }, facturas: { registradas: 4, aceptadas: 3, ultimoNumero: 'SETP4' }, ciclo: { completo: false, ultimoNumero: 4, restantes: 6 } },
    { ambiente: 'PRODUCCION', activo: false, configuracion: null, resolucion: null, facturas: { registradas: 0, aceptadas: 0 }, ciclo: null },
    { ambiente: 'OTRO' },
  ],
  historial: [{ ciclo: 1, createdAt: '2026-12-27T10:00:00Z', usuarioId: 'u', usuarioNombre: 'Ana Ruiz', contadorAnterior: 8, emisionesArchivadas: 6, emisionesLegacyArchivadas: 2, origen: 'LOTE', facturaElectronica: { ambiente: 'HABILITACION' } }, { ciclo: 2, usuarioId: 'u2' }],
};

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));
test('mapea ambientes válidos con su etiqueta sandbox/producción', () => {
  const e = mapearEstadoReseteo(respuesta);
  assert.deepEqual(plano(e.ambientes.map((a) => [a.ambiente, a.etiqueta, a.activo, a.configurado])), [['HABILITACION', 'Sandbox (habilitación)', true, true], ['PRODUCCION', 'Producción', false, false]]);
  assert.equal(e.reseteoPermitido, false);
  assert.equal(e.ambientes[0].facturas.registradas, 4);
});
test('historial: solo nombre, archivadas sumadas, origen y ambiente', () => {
  const [h1, h2] = mapearEstadoReseteo(respuesta).historial;
  assert.equal(h1.usuario, 'Ana Ruiz');
  assert.equal(h1.archivadas, 8);
  assert.equal(h1.origen, 'LOTE');
  assert.equal(h1.ambiente, 'HABILITACION');
  assert.equal(h2.usuario, 'Usuario sin nombre registrado');
});
test('texto del ciclo por caso', () => {
  const [hab, prod] = mapearEstadoReseteo(respuesta).ambientes;
  assert.match(textoCiclo(hab), /número 4 de 10 \(faltan 6\)/);
  assert.match(textoCiclo(prod), /Sin resolución/);
  assert.match(textoCiclo({ ...hab, ciclo: { completo: true, ultimoNumero: 10, restantes: 0 } }), /Ciclo completo/);
});
test('respuesta vacía no rompe y permite reseteo', () => {
  const e = mapearEstadoReseteo(null);
  assert.equal(e.reseteoPermitido, true);
  assert.deepEqual(plano(e.ambientes), []);
});
test('auditoría general: tipo, nombre, paginas y valores por defecto', () => {
  const { mapearAuditoriaReseteos } = modulo.exports;
  const p = mapearAuditoriaReseteos({ items: [{ codigoConfig: 'INVOICE_ELECTRONIC', nombreTipo: 'Factura electronica', ciclo: 2, usuarioNombre: 'Ana', emisionesArchivadas: 3 }], total: 120, page: 2, limit: 50 });
  assert.equal(p.items[0].codigo, 'INVOICE_ELECTRONIC');
  assert.equal(p.items[0].nombreTipo, 'Factura electronica');
  assert.equal(p.items[0].usuario, 'Ana');
  assert.equal(p.paginas, 3);
  const vacia = mapearAuditoriaReseteos(undefined);
  assert.equal(vacia.page, 1); assert.equal(vacia.paginas, 1); assert.equal(vacia.items.length, 0);
});

test('ambiente de la secuencia: mapeo, opciones y aviso cuando no coincide con la configuración activa', () => {
  const e = mapearEstadoReseteo({ ...respuesta, ambienteSecuencia: 'HABILITACION', ambienteConfiguracion: 'PRODUCCION' });
  assert.equal(e.ambienteSecuencia, 'HABILITACION');
  assert.equal(e.ambienteConfiguracion, 'PRODUCCION');
  assert.equal(mapearEstadoReseteo({ ...respuesta, ambienteSecuencia: 'QA' }).ambienteSecuencia, null);
  assert.deepEqual(plano(opcionesAmbienteSecuencia('PRODUCCION')).map((o) => o.valor), ['', 'HABILITACION', 'PRODUCCION']);
  assert.match(opcionesAmbienteSecuencia('PRODUCCION')[0].etiqueta, /Seguir la Configuración DIAN activa \(Producción\)/);
  assert.match(avisoAmbienteSecuencia(e), /Sandbox \(habilitación\).*Producción.*no emitirá/);
  assert.equal(avisoAmbienteSecuencia({ ambienteSecuencia: null, ambienteConfiguracion: 'PRODUCCION' }), null);
  assert.equal(avisoAmbienteSecuencia({ ambienteSecuencia: 'PRODUCCION', ambienteConfiguracion: 'PRODUCCION' }), null);
});
