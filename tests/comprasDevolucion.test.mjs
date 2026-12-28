// Módulo devolución de compras / notas / DIAN (§12 del diseño): services, traducción de errores, idempotencia,
// store de caché e invalidación por eventos. La red va SIMULADA (tests/helpers/bundleServicio.mjs); no sale ninguna petición.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const SVC = 'src/app/services/compras';

test('devolución: lista mapea DTO, arma query sin vacíos y calcula páginas', async () => {
  const s = await cargarServicio(`${SVC}/devolucionCompraService.ts`);
  prepararRed({ ok: true, total: 45, page: 2, limit: 20, items: [{ iud: 'd1', numero: 'DEV-1', estadoCodigo: 'BORRADOR', totales: { total: 1500 }, items: [], historialEstados: [{ hacia: 'BORRADOR', accion: 'CREAR', fecha: '2026-01-01T10:00:00Z' }] }] });
  const r = await s.listarDevoluciones({ numero: 'DEV', estadoCodigo: '', page: 2, limit: 20 });
  assert.equal(llamadasSerializadas()[0].a[0], '/api/inventario/compras/devoluciones?numero=DEV&page=2&limit=20');
  assert.equal(r.paginas, 3);
  assert.equal(r.items[0].id, 'd1');
  assert.equal(r.items[0].historial[0].accionTexto, 'Crear');
});

test('devolución: los botones salen de transicionesPermitidas (slug y flags contables)', async () => {
  const s = await cargarServicio(`${SVC}/devolucionCompraService.ts`);
  prepararRed({ ok: true, data: { iud: 'd1', estadoCodigo: 'APROBADA' }, transicionesPermitidas: [
    { accion: 'REGISTRAR_NC', estadoDestinoCodigo: 'NC_REGISTRADA' },
    { accion: 'DESPACHAR', estadoDestinoCodigo: 'DESPACHADA', aplicaKardex: true, nombre: 'Despachar' },
    { accion: 'ANULAR', estadoDestinoCodigo: 'ANULADA', esFinal: true },
  ] });
  const { transiciones } = await s.obtenerDevolucion('d1');
  assert.deepEqual(transiciones.map((t) => [t.slug, t.contable, t.destructiva]), [['registrar-nc', false, false], ['despachar', true, false], ['anular', false, true]]);
});

test('devolución: acción contable envía Idempotency-Key, evita doble envío y reutiliza llave tras error de red', async () => {
  const s = await cargarServicio(`${SVC}/devolucionCompraService.ts`);
  prepararRed({ ok: true, idempotente: false, data: { iud: 'd1', estadoCodigo: 'DESPACHADA' } });
  const [a, b] = await Promise.all([
    s.ejecutarAccionDevolucion({ id: 'd1', accion: 'DESPACHAR', comentario: ' ok ' }),
    s.ejecutarAccionDevolucion({ id: 'd1', accion: 'DESPACHAR', comentario: ' ok ' }),
  ]);
  assert.equal(a, b, 'el segundo disparo comparte la promesa del primero');
  const llamadas = llamadasSerializadas();
  assert.equal(llamadas.length, 1);
  assert.equal(llamadas[0].a[0], '/api/inventario/compras/devoluciones/d1/acciones/despachar');
  assert.deepEqual(llamadas[0].a[1].body, { comentario: 'ok' });
  assert.match(llamadas[0].a[1].headers['Idempotency-Key'], /^[0-9a-f-]{16,}$/);

  // Sin respuesta (status 0): el reintento reenvía la MISMA llave.
  prepararRed(null, new Error('Network Error'));
  await assert.rejects(() => s.ejecutarAccionDevolucion({ id: 'd2', accion: 'enviar' }));
  const llave1 = llamadasSerializadas()[0].a[1].headers['Idempotency-Key'];
  prepararRed({ ok: true, data: { iud: 'd2' } }, null);
  await s.ejecutarAccionDevolucion({ id: 'd2', accion: 'enviar' });
  assert.equal(llamadasSerializadas()[0].a[1].headers['Idempotency-Key'], llave1);
});

test('errores: gana el texto del backend, la tabla cubre respuestas sin texto e ignora cancelaciones', async () => {
  const s = await cargarServicio(`${SVC}/erroresComprasService.ts`);
  const dian = s.traducirErrorCompras(Object.assign(new Error('[409] DIAN_NIT_RECEPTOR: NIT distinto'), { status: 409, codigo: 'DIAN_NIT_RECEPTOR' }));
  assert.equal(dian.message, 'NIT distinto');
  assert.equal(dian.codigo, 'DIAN_NIT_RECEPTOR');
  const certificado = s.traducirErrorCompras(Object.assign(new Error('[400] La contraseña del certificado es incorrecta.'), { status: 400, codigo: 'DIAN_CONFIG_CERTIFICADO' }));
  assert.equal(certificado.message, 'La contraseña del certificado es incorrecta.');
  const periodo = s.traducirErrorCompras(Object.assign(new Error('[409] El periodo 2026-01 está cerrado'), { status: 409 }));
  assert.equal(periodo.message, 'El periodo 2026-01 está cerrado');
  const sinTexto = s.traducirErrorCompras(Object.assign(new Error('[400] {"ok":false}'), { status: 400, codigo: 'DIAN_CUDE_INVALIDO' }));
  assert.match(sinTexto.message, /CUFE\/CUDE/);
  assert.equal(s.traducirErrorCompras(Object.assign(new Error('x'), { name: 'CanceledError' })).cancelado, true);
  const lista = s.traducirListaErrores([{ codigo: 'DIAN_FACTURA_REFERENCIA', mensaje: '' }]);
  assert.match(lista[0].mensaje, /factura registrada/);
});

test('notas: importar XML devuelve errores traducidos; transiciones salen del catálogo NOTA_COMPRA', async () => {
  const s = await cargarServicio(`${SVC}/notaCompraService.ts`);
  prepararRed({ ok: true, inconsistente: true, errores: [{ codigo: 'DIAN_NIT_RECEPTOR', mensaje: 'NIT ajeno' }], data: { iud: 'n1', numero: 'NC-1', validacion: { estado: 'INCONSISTENTE', mensajes: ['DIAN_CUDE_INVALIDO: malo'] } } });
  const r = await s.importarXmlNota({ xml: '<xml/>', conceptoCodigo: 'DEVOLUCION' });
  assert.equal(r.inconsistente, true);
  assert.equal(r.errores[0].mensaje, 'NIT ajeno');
  assert.equal(r.nota.mensajesValidacion[0].mensaje, 'malo');
  assert.equal(llamadasSerializadas()[0].a[0], '/api/inventario/compras/notas/importar-xml');

  prepararRed({ ok: true, data: [{ accion: 'APLICAR', estadoDestinoCodigo: 'APLICADA', generaComprobanteContable: true }] });
  const t = await s.transicionesPermitidasNota('APROBADA');
  assert.equal(llamadasSerializadas()[0].a[0], '/api/inventario/compras/devoluciones/config/transiciones/permitidas?estadoCodigo=APROBADA&dominio=NOTA_COMPRA');
  assert.equal(t[0].contable, true);
});

test('DIAN: guardar reenvía secretos enmascarados, envía idempotencyKey y valida local', async () => {
  const s = await cargarServicio(`${SVC}/dianConfigService.ts`);
  const form = s.mapearConfigAForm({
    version: 3, ambiente: 'PRODUCCION', vigenteDesde: '2026-01-01T00:00:00Z',
    emisor: { nit: '900123456', dv: '1', razonSocial: 'ACME', responsabilidadesFiscales: ['O-13', 'O-15'] },
    software: { nombre: 'MABS', pin: '********', pinConfigurado: true, testSetId: 'T1' },
    certificado: { archivo: '********', clave: '********', configurado: true },
    resoluciones: [{ tipoDocumento: 'NOTA_CREDITO', numeroResolucion: '18760', rangoDesde: 1, rangoHasta: 100, vigenciaDesde: '2026-01-01', vigenciaHasta: '2027-01-01', claveTecnica: '********', claveTecnicaConfigurada: true }],
  });
  assert.deepEqual(s.validarConfigLocal(form), []);
  prepararRed({ ok: true, data: { version: 4, ambiente: 'PRODUCCION', emisor: { nit: '900123456', dv: '1', razonSocial: 'ACME' } } });
  const guardada = await s.guardarConfigDian(form);
  const llamada = llamadasSerializadas()[0];
  assert.equal(llamada.a[0], '/api/dian/configuracion');
  assert.equal(llamada.a[1].method, 'POST');
  assert.equal(llamada.a[1].body.software.pin, '********');
  assert.equal(llamada.a[1].body.software.nombre, 'MABS');
  assert.deepEqual(llamada.a[1].body.emisor.responsabilidadesFiscales, ['O-13', 'O-15']);
  assert.equal(llamada.a[1].body.resoluciones[0].rangoHasta, 100);
  assert.ok(llamada.a[1].headers['Idempotency-Key']);
  assert.equal(guardada.version, 4);
  const sinTestSet = { ...form, software: { ...form.software, testSetId: '' } };
  assert.match(s.validarConfigLocal(sinTestSet)[0], /TestSetId/);
});

test('catálogos: guarda con dominio, parsea JSON de niveles y activa con PATCH', async () => {
  const s = await cargarServicio(`${SVC}/catalogosDevolucionService.ts`);
  prepararRed({ ok: true, data: { iud: 'e1', activo: true } });
  await s.guardarCatalogo('estados', null, { codigo: 'X', nombre: 'X', orden: '2' });
  let c = llamadasSerializadas()[0];
  assert.equal(c.a[0], '/api/inventario/compras/devoluciones/config/estados');
  assert.equal(c.a[1].body.dominio, 'DEVOLUCION_COMPRA');
  assert.equal(c.a[1].body.orden, 2);
  prepararRed({ ok: true, data: { iud: 'r1' } });
  await s.guardarCatalogo('reglas-aprobacion', 'r1', { montoDesde: '0', montoHasta: '', niveles: '[{"orden":1}]' });
  c = llamadasSerializadas()[0];
  assert.equal(c.a[1].method, 'PUT');
  assert.deepEqual(c.a[1].body.niveles, [{ orden: 1 }]);
  assert.equal(c.a[1].body.montoHasta, null);
  prepararRed({ ok: true, data: { iud: 'm1', activo: false } });
  await s.cambiarActivoCatalogo('motivos', 'm1', false);
  c = llamadasSerializadas()[0];
  assert.equal(c.a[0], '/api/inventario/compras/devoluciones/config/motivos/m1/estado');
  assert.equal(c.a[1].method, 'PATCH');
});

test('store: single-flight, invalidación por prefijo con stale-while-revalidate y rollback optimista', async () => {
  const s = await cargarServicio('src/app/stores/comprasCacheStore.ts');
  const { comprasCacheStore: store } = s;
  let llamadas = 0;
  const fetcher = async () => { llamadas += 1; return { n: llamadas }; };
  const [a, b] = await Promise.all([store.cargar('devoluciones-compra:list:{}', fetcher), store.cargar('devoluciones-compra:list:{}', fetcher)]);
  assert.equal(llamadas, 1);
  assert.equal(a, b);
  await store.cargar('devoluciones-compra:list:{}', fetcher);
  assert.equal(llamadas, 1, 'sirve de caché vigente');
  store.invalidar('devoluciones-compra:');
  const entrada = store.leer('devoluciones-compra:list:{}');
  assert.equal(entrada.obsoleta, true);
  assert.deepEqual(entrada.data, { n: 1 }, 'conserva el dato viejo mientras reconsulta');
  await store.cargar('devoluciones-compra:list:{}', fetcher);
  assert.equal(llamadas, 2);
  const rollback = store.actualizarOptimista('devoluciones-compra:list:{}', () => ({ n: 99 }));
  assert.equal(store.leer('devoluciones-compra:list:{}').data.n, 99);
  rollback();
  assert.equal(store.leer('devoluciones-compra:list:{}').data.n, 2);
});

test('invalidación por eventos: scopes e id afectan solo las claves del dominio', async () => {
  const s = await cargarServicio('src/app/stores/comprasInvalidacion.ts');
  const dev = s.prefijosAInvalidar('devolucion-compra', { id: 'abc' });
  assert.ok(dev.includes('devoluciones-compra:list:') && dev.includes('devoluciones-compra:detail:abc'));
  assert.ok(!dev.some((p) => p.startsWith('notas-compra')));
  assert.deepEqual(s.prefijosAInvalidar('dian-config'), ['dian:']);
  assert.deepEqual(s.prefijosAInvalidar('dian-alerta'), ['dian:alertas']);
  const inv = s.prefijosAInvalidar('inventario', { scopes: ['notas-compra', 'stock'] });
  assert.ok(inv.includes('notas-compra:') && inv.includes('devoluciones-compra:disponible:'));
  assert.ok(!inv.includes('devoluciones-compra:'));
  assert.deepEqual(s.prefijosAInvalidar('parametrizacion', { scopes: ['x'] }), ['catalogos-devolucion:']);
  assert.ok(s.prefijosAInvalidar('inventario', { scopes: ['*'] }).includes('devoluciones-compra:'));
});

test('crear devolución: validación anticipada contra lo disponible que entrega la API', async () => {
  const s = await cargarServicio(`${SVC}/devolucionCompraService.ts`);
  const disp = [s.mapearDisponible({ recepcionItemIndex: 0, sku: 'A', recibida: 10, devuelta: 4, disponible: 6, costoUnitario: 100 })];
  assert.match(s.validarCreacion({ tipoDevolucionId: 't', motivoId: 'm', recepcionId: 'r', items: [{ recepcionItemIndex: 0, cantidad: 7 }] }, disp)[0], /supera lo disponible/);
  assert.deepEqual(s.validarCreacion({ tipoDevolucionId: 't', motivoId: 'm', recepcionId: 'r', items: [{ recepcionItemIndex: 0, cantidad: 6 }] }, disp), []);
  assert.equal(s.calcularTotalesSeleccion([{ recepcionItemIndex: 0, cantidad: 3 }], disp).subtotal, 300);
});

test('crear devolución: el kardex limita lo devolvible solo si el tipo mueve inventario', async () => {
  const s = await cargarServicio(`${SVC}/devolucionCompraService.ts`);
  const linea = (indice, existencia) => s.mapearDisponible({ recepcionItemIndex: indice, sku: 'A', bodega: 'B1', disponible: 20, existencia });
  assert.equal(s.maximoDevolvible(linea(0, 5)), 5);
  assert.equal(s.maximoDevolvible(linea(0, 50)), 20);
  assert.equal(s.maximoDevolvible(linea(0, 5), false), 20);
  assert.equal(s.maximoDevolvible(linea(0, undefined)), 20);
  const input = { tipoDevolucionId: 't', motivoId: 'm', recepcionId: 'r', items: [{ recepcionItemIndex: 0, cantidad: 3 }, { recepcionItemIndex: 1, cantidad: 3 }] };
  const disp = [linea(0, 5), linea(1, 5)];
  assert.match(s.validarCreacion(input, disp)[0], /existencia en kardex/);
  assert.deepEqual(s.validarCreacion(input, disp, false), []);
});

test('crear devolución: avisa al escribir más de lo que hay en stock', async () => {
  const s = await cargarServicio(`${SVC}/devolucionCompraService.ts`);
  const d = s.mapearDisponible({ recepcionItemIndex: 0, sku: 'A', disponible: 20, existencia: 8 });
  assert.equal(s.avisoCantidad(d, 8), '');
  assert.match(s.avisoCantidad(d, 9), /Supera el stock/);
  assert.match(s.avisoCantidad(d, 21, false), /pendiente de la recepción/);
});

test('nota de ajuste: el concepto decide qué se captura y arma los ítems', async () => {
  const s = await cargarServicio('src/app/utils/compras/notaAjuste.ts');
  assert.equal(s.modoPorBanderas(undefined), 'GLOBAL');
  assert.equal(s.modoPorBanderas({ permiteSinItems: true }), 'GLOBAL');
  assert.equal(s.modoPorBanderas({ afectaCantidad: true, requiereDevolucionCompra: true }), 'DEVOLUCION');
  assert.equal(s.modoPorBanderas({ afectaCantidad: true }), 'CANTIDAD');
  assert.equal(s.modoPorBanderas({ afectaCosto: true }), 'PRECIO');
  assert.equal(s.modoPorBanderas({}), 'FALTANTE');
  const lineas = s.lineasDeOrden([{ sku: 'a', cantidadRecibida: 20, costoUnitario: 595 }]);
  assert.deepEqual(s.armarItemsAjuste(lineas, { A: { cantidad: '2', precio: '500' } }, 'PRECIO', 'CREDITO').items, [{ sku: 'A', cantidad: 2, valorUnitarioNuevo: 500 }]);
  assert.match(s.armarItemsAjuste(lineas, { A: { cantidad: '2', precio: '600' } }, 'PRECIO', 'CREDITO').errores[0], /menor a 595/);
  assert.match(s.armarItemsAjuste(lineas, { A: { cantidad: '25' } }, 'FALTANTE', 'CREDITO').errores[0], /supera lo recibido/);
  assert.equal(s.armarItemsAjuste(lineas, { A: { cantidad: '25' } }, 'CANTIDAD', 'DEBITO').items[0].cantidad, 25);
  assert.match(s.armarItemsAjuste(lineas, {}, 'FALTANTE', 'CREDITO').errores[0], /al menos un producto/);
});
