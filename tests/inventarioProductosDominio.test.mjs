import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const datos = await cargarServicio('src/app/services/admin/gestionProductosDatosService.ts');
const reglas = await cargarServicio('src/app/services/admin/gestionProductosReglasService.ts');
const media = await cargarServicio('src/app/services/admin/gestionProductosMediaService.ts');
const calculos = await cargarServicio('src/app/services/inventario/inventarioCalculosService.ts');
const skuService = await cargarServicio('src/app/services/inventario/inventarioSkuService.ts');
const catalogos = await cargarServicio('src/app/services/inventario/inventarioCatalogosFormService.ts');
const movimientos = await cargarServicio('src/app/services/inventario/inventarioMovimientosService.ts');

const producto = () => ({ ...structuredClone(datos.EMPTY_PRODUCT), nombre: 'Producto', productoOrigenId: 'origen', precio: '100', tipo: 'FISICO' });
const skuForm = () => ({ sku: ' abc-123 ', codigoBarras: 'AB123456', nombre: ' Nombre ', precio: '100', tipo: 'FISICO', unidadMedida: 'UNIDAD', stockMinimo: '2', stockKardex: '4', descripcion: ' Texto ' });
const movimientoForm = () => ({ tipo: 'ENTRADA', tipoMovimientoConfigId: 'tipo', ordenCompraId: '', ordenCompraItemIndex: '', recepcionCompraId: 'r1', recepcionLineaKey: '0', sku: 'SKU', bodega: 'A', bodegaDestino: '', cantidad: '2', costoUnitario: '100', motivo: 'COMPRA', motivoPersonalizado: '', documentoTipo: 'FACTURA', documentoNumero: 'F1' });

test('stock: agrega cantidades por SKU normalizado y mantiene valoración con/sin IVA', () => {
    const rows = [
        { sku: ' abc ', cantidadDisponible: 2, costoPromedioUnitario: 100, valorConIva: 238, valorSinIva: 200 },
        { sku: 'ABC', cantidadDisponible: 3, costoPromedioUnitario: 50 },
    ];
    const copia = structuredClone(rows);
    assert.deepEqual(datos.stockKardexPorSku(rows), { ABC: 5 });
    assert.equal(calculos.resolverStockKardexSku(' abc ', rows), 5);
    const resumen = calculos.resumenInventario(rows, [{ estado: 'SOLICITADO' }, { estado: 'APROBADO' }]);
    assert.equal(resumen.unidades, 5);
    assert.equal(resumen.valorConIva, 388);
    assert.equal(resumen.valorSinIva, 350);
    assert.equal(resumen.pendientes, 1);
    assert.deepEqual(calculos.buildResumenStockConsulta(rows, { sku: ' ABC ' }, ''), { sku: 'ABC', bodega: 'TODAS', cantidadDisponible: 5, costoPromedioUnitario: 70 });
    assert.equal(calculos.buildResumenStockConsulta([], { sku: '' }, ''), null);
    assert.deepEqual(rows, copia);
});

test('compras: conserva subtotal, descuento, impuesto y redondeo del costo unitario', () => {
    const linea = { cantidadOrdenada: 3, costoUnitario: 100, impuestoPorcentaje: 19, descuento: 10 };
    assert.equal(calculos.sumSubtotalOrdenCompra({ items: [linea] }), 347);
    assert.equal(calculos.calcularCostoUnitarioOrdenCompra(linea), 115.67);
    assert.equal(calculos.calcularCostoUnitarioOrdenCompra({ cantidadOrdenada: 0, costoUnitario: 10.129 }), 10.13);
    assert.equal(calculos.sumSubtotalOrdenCompra({ items: [{ ...linea, subtotal: 123.456 }] }), 123.46);
});

test('productos: adapta relaciones, conserva precio comercial y excluye previews del payload', () => {
    const raw = { iud: 'venta', nombre: 'Venta', estadoProducto: true, estadoCatalogo: 'ACTIVO', productoVentaRelacion: { iud: 'rel', precio: 250, productoOrigenId: { iud: 'sku1', sku: 'SKU1', nombre: 'Origen' }, reglasVentas: [{ codigo: 'dto', aplica: true, valor: '15' }] } };
    const copia = structuredClone(raw);
    const row = datos.mapProduct(raw);
    assert.equal(row.precio, 250);
    assert.equal(row.sku, 'SKU1');
    assert.equal(row.productoOrigenId, 'sku1');
    assert.equal(row.publicado, true);
    assert.equal(row.reglasVentas[0].codigo, 'DTO');
    assert.deepEqual(datos.toPayload({ ...row, imagen: 'blob:preview' }).imagenes, []);
    assert.equal(datos.toPayload(row).sku, undefined);
    assert.deepEqual(raw, copia);
});

test('productos: filtra tipos base y nombres duplicados sin modificar el catálogo', () => {
    const rows = [{ iud: 'a', nombre: ' Fisico ' }, { iud: 'b', nombre: 'fisico' }, { iud: 'c', nombre: 'Base', base: true }];
    assert.equal(datos.tiposPersistidosUnicos(rows).length, 1);
    assert.equal(datos.resolverCodigoTipoProducto(' fisico ', [{ codigo: 'FIS', nombre: 'Fisico' }]), 'FIS');
    assert.equal(rows.length, 3);
});

test('productos: valida stock, precio mínimo, límites y descuento fijo antes de guardar', () => {
    const form = producto(), limites = { nombreMax: 100, descripcionMax: 100 };
    assert.equal(reglas.validarGuardadoProducto(form, 5, limites, 80, [], []), null);
    assert.match(reglas.validarGuardadoProducto(form, 0, limites, 80, [], []), /stock/);
    assert.match(reglas.validarGuardadoProducto(form, 5, limites, 120, [], []), /precio/);
    assert.match(reglas.validarGuardadoProducto({ ...form, precio: 'NaN' }, 5, limites, 0, [], []), /precio/);
    const asignada = { codigo: 'DTO', valor: 101 };
    assert.match(reglas.validarReglasVentasProducto({ ...form, reglasVentas: [asignada] }, [{ codigo: 'DTO', tipo: 'FIJO', nombre: 'Descuento' }], []), /superar/);
    assert.throws(() => reglas.buildProductoPayload({ ...form, reglasVentas: [{ codigo: 'DTO' }] }, [], []), /Falta valor/);
    const payload = reglas.buildProductoPayload({ ...form, reglasVentas: [{ codigo: 'DTO', valor: 150 }] }, [{ codigo: 'DTO', tipo: 'PORCENTAJE' }], []);
    assert.equal(payload.reglasVentas[0].valor, 100);
});

test('productos: colores se limitan a 50 y conservan las posiciones existentes', () => {
    const colores = [{ nombre: 'Rojo', valor: '#ff0000' }];
    const nuevos = reglas.syncColoresPermitidos(100, colores);
    assert.equal(nuevos.length, 50);
    assert.deepEqual(nuevos[0], colores[0]);
    assert.equal(nuevos[1].nombre, 'Color 2');
    assert.equal(colores.length, 1);
});

test('SKU: permite conservar el código propio pero rechaza códigos duplicados y stock mínimo excesivo', () => {
    const form = skuForm(), copia = structuredClone(form);
    assert.throws(() => skuService.prepararSkuInventario(form, null, [], ['AB123456']), /unico/);
    const preparado = skuService.prepararSkuInventario(form, 'p1', [{ iud: 'p1', codigoBarras: 'AB123456' }], ['AB123456']);
    assert.equal(preparado.sku, 'ABC-123');
    assert.equal(preparado.payloadBase.nombre, 'Nombre');
    assert.equal(preparado.payloadBase.precio, 100);
    assert.throws(() => skuService.prepararSkuInventario({ ...form, stockMinimo: '5' }, 'p1', [], []), /stock minimo/);
    assert.throws(() => skuService.prepararSkuInventario({ ...form, codigoBarras: 'CORTO' }, null, [], []), /8 y 14/);
    assert.deepEqual(form, copia);
});

test('catálogos: valida conversión de unidades, municipios únicos y requisitos de ajustes', () => {
    const unidad = { codigo: ' CJ ', nombre: ' Caja ', descripcion: '', tipoUnidad: 'UNIDAD', estado: true, esUnidadBaseInventario: false, unidadBaseRelacionadaId: ' base ', factorConversionHaciaBase: '2,5' };
    const payload = catalogos.prepararUnidadMedida(unidad);
    assert.equal(payload.factorConversionHaciaBase, 2.5);
    assert.equal(payload.unidadBaseRelacionadaId, 'base');
    assert.throws(() => catalogos.prepararUnidadMedida({ ...unidad, factorConversionHaciaBase: '0' }), /factor/);
    assert.deepEqual(catalogos.prepararBodegaInventario({ nombre: 'Bodega', depId: '1', ciudadId: '10', municipiosExtra: ['10', '20'] }, [{ ciudadId: '10', nombre_ciudad: 'Ciudad' }]), [{ ciudadId: '10', nombre: 'Ciudad' }, { ciudadId: '20', nombre: '20' }]);
    assert.throws(() => catalogos.prepararSolicitudAjuste({ recepcionCompraId: 'r', sku: 'S', bodega: 'A', tipoAjusteCodigo: 'AJUSTE', cantidad: 1, causal: 'TRASLADO', bodegaDestino: 'A' }), /diferente/);
});

test('movimientos: bloquea traslados inválidos y cantidades superiores al pendiente de compra', () => {
    const form = movimientoForm(), traslado = [{ iud: 'tipo', naturaleza: 'SALIDA', codigo: 'TRASLADO_BODEGA' }];
    assert.throws(() => movimientos.prepararMovimientoInventario({ ...form, bodegaDestino: 'A' }, traslado, []), /distinta/);
    assert.equal(movimientos.prepararMovimientoInventario({ ...form, bodegaDestino: 'B' }, traslado, []).esTraslado, true);
    const compra = [{ iud: 'tipo', naturaleza: 'ENTRADA', codigo: 'ENTRADA_COMPRA' }];
    const orden = { iud: 'oc', items: [{ sku: 'SKU', bodega: 'A', cantidadOrdenada: 3, cantidadRecibida: 2 }] };
    assert.throws(() => movimientos.prepararMovimientoInventario({ ...form, ordenCompraId: 'oc', ordenCompraItemIndex: '0' }, compra, [orden]), error => /pendiente/.test(error.message) && error.opciones.autoClose === 9000);
    assert.throws(() => movimientos.prepararMovimientoInventario({ ...form, recepcionCompraId: '' }, compra, []), /comprobante/);
});

test('movimientos: conserva método, documento y selección entre entrada y salida', async () => {
    prepararRed({ data: { iud: 'mov' } });
    const form = movimientoForm();
    await movimientos.registrarMovimientoSimple(form, 2, 100, 'COMPRA', { naturaleza: 'ENTRADA' });
    await movimientos.registrarMovimientoSimple(form, 2, 100, 'COMPRA', { naturaleza: 'SALIDA' });
    const calls = llamadasSerializadas();
    assert.equal(calls[0].a[0], '/api/inventario/movimientos/entrada');
    assert.equal(calls[1].a[0], '/api/inventario/movimientos/salida');
    assert.equal(calls[0].a[1].body.documentoRelacionado.idExterno, 'r1');
    assert.equal(calls[0].a[1].body.cantidad, 2);
});

test('media: conserva cupos, un solo video y límites distintos por producto y categoría', async () => {
    const image = new File(['x'], 'imagen.png', { type: 'image/png' });
    const video = new File(['x'], 'video.mp4', { type: 'video/mp4' });
    await assert.rejects(() => media.validarArchivoCategoria(video, async () => 11), /10 segundos/);
    const validada = await media.validarArchivoCategoria(video, async () => 10);
    assert.equal(validada.duracion, 10);
    const seleccion = await media.seleccionarMediaProducto([video, video, image, image], 1, 1, 1, async () => 20);
    try {
        assert.equal(seleccion.accepted.length, 2);
        assert.equal(seleccion.errors.length, 2);
    } finally { seleccion.accepted.forEach(item => URL.revokeObjectURL(item.previewUrl)); }
    const larga = await media.seleccionarMediaProducto([video], 1, 1, 1, async () => 31);
    assert.equal(larga.accepted.length, 0);
    assert.match(larga.errors[0], /30 segundos/);
});

test('media: elimina antes de subir y conserva la elección de imagen principal', async () => {
    prepararRed({ data: {} });
    const file = new File(['x'], 'imagen.png', { type: 'image/png' });
    await media.syncProductMediaAfterSave('rel', [{ kind: 'image', file }, { kind: 'image', file }], ['vieja'], [{ iud: 'vieja', tipo: 'image' }]);
    const calls = globalThis.__calls;
    assert.equal(calls[0].a[1].method, 'DELETE');
    assert.equal(calls[1].a[1].method, 'POST');
    assert.equal(calls[1].a[1].body.has('principal'), false);
    assert.equal(calls[2].a[1].body.get('principal'), 'false');
});
