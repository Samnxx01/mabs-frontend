// Contrato de services/compras/dianConfigService con /api/dian/configuracion. La red va SIMULADA
// (tests/helpers/bundleServicio.mjs): por cada llamada se comprueba URL, método, body, mapeo del éxito y cada status.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const RUTA = 'src/app/services/compras/dianConfigService.ts';
const BASE = '/api/dian/configuracion';
const fallo = (status, msg) => Object.assign(new Error(`[${status}] ${msg}`), { status });
const llamada = () => {
  const [c] = llamadasSerializadas();
  return { url: c.a[0], opciones: c.a[1] };
};

const s = await cargarServicio(RUTA);

const CASOS = [
  {
    nombre: 'GET /api/dian/configuracion',
    ejecutar: () => s.obtenerConfigDian(),
    url: BASE, metodo: 'GET', statuses: [401, 500, 503],
    respuesta: { ok: true, data: { version: 3, ambiente: 'PRODUCCION', emisor: { nit: '900111222' }, software: { pin: '********', pinConfigurado: true } } },
    comprobar: (r) => { assert.equal(r.existe, true); assert.equal(r.form.version, 3); assert.equal(r.form.software.pin, '********'); },
  },
  {
    nombre: 'POST /api/dian/configuracion',
    // Cada status usa un intento nuevo; con respuesta HTTP la llave de idempotencia se libera.
    ejecutar: () => s.guardarConfigDian(s.crearConfigVacia()),
    url: BASE, metodo: 'POST', statuses: [400, 401, 403, 409, 500, 503],
    respuesta: { ok: true, data: { version: 4, ambiente: 'HABILITACION' } },
    comprobar: (r, o) => {
      assert.equal(r.version, 4);
      assert.equal(o.body.ambiente, 'HABILITACION');
      assert.ok(Array.isArray(o.body.resoluciones));
      assert.ok(o.headers['Idempotency-Key']);
    },
  },
  {
    nombre: 'GET /api/dian/configuracion/versiones',
    ejecutar: () => s.listarVersiones(),
    url: `${BASE}/versiones?limit=50`, metodo: 'GET', statuses: [401, 500, 503],
    respuesta: { ok: true, total: 2, data: [{ version: 2, ambiente: 'HABILITACION' }, { version: 1, ambiente: 'HABILITACION' }] },
    comprobar: (r) => assert.deepEqual(r.map((v) => [v.version, v.vigente]), [[2, true], [1, false]]),
  },
  {
    nombre: 'GET /api/dian/configuracion/alertas',
    ejecutar: () => s.listarAlertas(),
    url: `${BASE}/alertas`, metodo: 'GET', statuses: [401, 500, 503],
    respuesta: { ok: true, total: 1, data: [{ tipoDocumento: 'POS', numeroResolucion: '1', prefijo: 'P', alertas: [{ mensaje: 'Por vencer' }] }] },
    comprobar: (r) => assert.deepEqual(r[0].mensajes, ['Por vencer']),
  },
  {
    nombre: 'POST /api/dian/configuracion/resoluciones/{tipoDocumento}/validar-numero',
    ejecutar: () => s.validarNumeroResolucion('POS', 7),
    url: `${BASE}/resoluciones/POS/validar-numero`, metodo: 'POST', statuses: [400, 401, 409, 500, 503],
    respuesta: { ok: true, data: { valido: true, errores: [], alertas: [] } },
    comprobar: (r, o) => { assert.equal(r.valido, true); assert.equal(o.body.numero, 7); },
  },
  {
    nombre: 'POST /api/dian/configuracion/validar-documento',
    ejecutar: () => s.validarDocumentoRecibido({ xml: '<x/>', tipoEsperado: 'FACTURA', proveedorNit: '800000001' }),
    url: `${BASE}/validar-documento`, metodo: 'POST', statuses: [400, 401, 500, 503],
    respuesta: { ok: true, data: { valido: false, errores: [{ codigo: 'DIAN_NIT_EMISOR', mensaje: 'x' }], datos: { numero: 'F1' } } },
    comprobar: (r, o) => {
      assert.equal(r.valido, false);
      assert.equal(r.errores[0].codigo, 'DIAN_NIT_EMISOR');
      assert.deepEqual(r.datos, { numero: 'F1' });
      assert.equal(o.body.proveedorNit, '800000001');
    },
  },
];

for (const caso of CASOS) {
  test(`${caso.nombre}: URL, método, body y mapeo del éxito`, async () => {
    prepararRed(caso.respuesta);
    const r = await caso.ejecutar();
    const { url, opciones } = llamada();
    assert.equal(url, caso.url);
    assert.equal(opciones.method, caso.metodo);
    caso.comprobar(r, opciones);
  });

  for (const status of caso.statuses) {
    test(`${caso.nombre} -> ${status}: lanza ErrorCompras con el status`, async () => {
      prepararRed(null, fallo(status, 'mensaje del servidor'));
      await assert.rejects(caso.ejecutar, (e) => e.name === 'ErrorCompras' && e.status === status && e.message.length > 0);
    });
  }

  test(`${caso.nombre} -> fallo de red: lanza ErrorCompras con status 0`, async () => {
    prepararRed(null, new Error('Network Error'));
    await assert.rejects(caso.ejecutar, (e) => e.name === 'ErrorCompras' && e.status === 0);
  });
}
