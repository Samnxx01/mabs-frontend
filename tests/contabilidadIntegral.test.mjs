import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, montar, diferida, espia } from './helpers/montarConReact.mjs';

/** Pruebas de aplicación con React real y transporte simulado, sin red ni datos de usuario. */
const fuente = 'src/app/hooks/contabilidad/useContabilidadIntegral.ts';
const entidad = (id) => ({ _id: id, razonSocial: id, identificacionTributaria: id, pais: 'ZZ', activo: true, version: 1, propietarioId: 'u', autorizaciones: [] });
const catalogo = { acciones: ['LEER', 'CONTABILIZAR'], tiposParametro: ['FISCAL', 'REGLA'], estadosPeriodo: [], agrupaciones: [], redondeos: [], columnasLibro: [] };
function caso(extra = {}) {
  const api = { entidades: espia(async () => [entidad('A'), entidad('B')]), catalogo: espia(async () => catalogo),
    cuentas: espia(async (id) => [{ _id: `c-${id}`, codigo: id, nombre: 'Cuenta', naturaleza: 'DEBITO', clasificacion: 'ACTIVO', nivel: 1, permiteMovimientos: true, activo: true, version: 7, vigenteDesde: '2026-01-01T00:00:00Z' }]), parametros: espia(async () => []), periodos: espia(async () => [{ _id: 'p', codigo: '2026', estado: 'OPEN', desde: '2026-01-01T00:00:00Z', hasta: '2027-01-01T00:00:00Z', revision: 1, controles: [] }]),
    guardarCuenta: espia(async () => ({})), crearConciliacion: espia(async () => ({})), conciliaciones: espia(async () => ({ data: [], total: 0 })), simular: espia(async () => ({ omitido: false, planes: [] })), encolar: espia(async () => ({ _id: 'solicitud', status: 'pending' })), procesar: espia(async () => []), ...extra };
  const { useContabilidadIntegral } = cargar(fuente, { '@/app/services/contabilidad/contabilidadApi': { contabilidadApi: api } });
  return { api, montar: () => montar(() => useContabilidadIntegral(), {}) };
}
test('cerrado no consulta; abrir obtiene catálogos y datos autorizados una vez', async () => {
  const c = caso(); const h = await c.montar();
  assert.equal(c.api.entidades.llamadas.length, 0);
  await h.actuar(() => h.actual.cambiarAbierto(true)); await h.asentar();
  assert.equal(c.api.entidades.llamadas.length, 1); assert.equal(c.api.cuentas.llamadas.length, 1);
  assert.equal(h.actual.entidadId, 'A'); assert.equal(h.actual.tablas.cuentas.filas[0].celdas[0], 'A');
  await h.desmontar();
});
test('una respuesta tardía de la empresa anterior no sustituye el catálogo actual', async () => {
  const deA = diferida(); const deB = diferida();
  const c = caso({ cuentas: espia((id) => id === 'A' ? deA.promise : deB.promise) }); const h = await c.montar();
  await h.actuar(() => h.actual.cambiarAbierto(true));
  await h.actuar(() => h.actual.cambiarEntidad('B'));
  await h.actuar(() => deB.resolve([{ _id: 'cb', codigo: 'B', nombre: 'B', naturaleza: 'DEBITO', nivel: 1, activo: true }]));
  await h.actuar(() => deA.resolve([{ _id: 'ca', codigo: 'A', nombre: 'A', naturaleza: 'DEBITO', nivel: 1, activo: true }]));
  assert.equal(h.actual.entidadId, 'B'); assert.equal(h.actual.tablas.cuentas.filas[0].celdas[0], 'B');
  await h.desmontar();
});
test('editar cuenta conserva el token de concurrencia y el ámbito seleccionado', async () => {
  const c = caso(); const h = await c.montar(); await h.actuar(() => h.actual.cambiarAbierto(true)); await h.asentar();
  await h.actuar(() => h.actual.accionTabla('cuentas', 'c-A', 'editar'));
  await h.actuar(() => h.actual.modal.cambiar('nombre', 'Actualizada'));
  await h.actuar(() => h.actual.modal.guardar());
  const [id, body, cuentaId] = c.api.guardarCuenta.llamadas[0];
  assert.equal(id, 'A'); assert.equal(cuentaId, 'c-A'); assert.equal(body.version, 7); assert.equal(body.nombre, 'Actualizada');
  assert.equal(body.tenantId, undefined);
  await h.desmontar();
});
test('reintentar una conciliación conserva clave idempotente ante fallo de red', async () => {
  let falla = true;
  const c = caso({ crearConciliacion: espia(async () => { if (falla) throw new Error('Fallo de red'); return {}; }) });
  const h = await c.montar(); await h.actuar(() => h.actual.cambiarAbierto(true)); await h.asentar();
  await h.actuar(() => h.actual.nuevaConciliacion());
  await h.actuar(() => { h.actual.modal.cambiar('valorContable', '100.01'); h.actual.modal.cambiar('valorFiscal', '80.01'); });
  await h.actuar(() => h.actual.modal.guardar()); assert.equal(h.actual.error, 'Fallo de red');
  falla = false; await h.actuar(() => h.actual.modal.guardar());
  assert.equal(c.api.crearConciliacion.llamadas.length, 2);
  assert.equal(c.api.crearConciliacion.llamadas[0][1].clave, c.api.crearConciliacion.llamadas[1][1].clave);
  assert.equal(c.api.crearConciliacion.llamadas[0][1].valorContableCentavos, 10001);
  await h.desmontar();
});
test('simular valida y convierte importes sin invocar solicitudes ni reservas', async () => {
  const c = caso(); const h = await c.montar(); await h.actuar(() => h.actual.cambiarAbierto(true)); await h.asentar();
  await h.actuar(() => { h.actual.hecho.cambiar('modulo', 'VENTAS'); h.actual.hecho.cambiar('evento', 'CONFIRMADA'); h.actual.hecho.cambiar('moneda', 'COP'); h.actual.hecho.cambiar('documentoTipo', 'SOPORTE'); h.actual.hecho.cambiar('documentoNumero', 'DOC'); h.actual.repetibles.valores.cambiar(0, 'importe', '100.05'); });
  await h.actuar(() => h.actual.hecho.simular());
  assert.equal(c.api.simular.llamadas[0][1].valores.total, 10005);
  assert.equal(c.api.encolar.llamadas.length, 0); assert.equal(c.api.procesar.llamadas.length, 0);
  await h.desmontar();
});
test('transformaciones monetarias preservan centavos grandes y no aceptan más decimales', () => {
  const { aCentavosContables } = cargar('src/app/services/contabilidad/contabilidadFormulariosPayload.ts');
  assert.equal(aCentavosContables('90071992547409.91'), Number.MAX_SAFE_INTEGER);
  assert.equal(aCentavosContables('-0.01'), -1);
  assert.throws(() => aCentavosContables('10.005'));
});
test('adaptador HTTP conserva IDs públicos iud en entidades, revisiones y documentos anidados', async () => {
  const original = { data: [{ iud: 'pid2_empresa', datos: { revision: { iud: 'pid2_revision' } } }] };
  const { contabilidadApi } = cargar('src/app/services/contabilidad/contabilidadApi.ts', { '@/app/services/api': { apiFetch: async () => original } });
  const rows = await contabilidadApi.entidades();
  assert.equal(rows[0]._id, 'pid2_empresa'); assert.equal(rows[0].datos.revision._id, 'pid2_revision'); assert.equal(original.data[0]._id, undefined);
});
test('presentación existente y nueva no contiene HTTP, estado, sumas o mutación de formulario', () => {
  for (const file of ['src/app/presentation/pages/admin/components/ConfigComprobanteVista.tsx', 'src/app/presentation/pages/admin/components/asientos/AsientosTabla.tsx', 'src/app/presentation/pages/admin/components/asientos/VisorAsientoModal.tsx', 'src/app/presentation/components/contabilidad/ContabilidadIntegralVista.tsx', 'src/app/presentation/components/contabilidad/TablaContable.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /\b(?:apiFetch|fetch|useState|useEffect|setForm)\s*[<(]|\.reduce\s*\(/, file);
  }
});
