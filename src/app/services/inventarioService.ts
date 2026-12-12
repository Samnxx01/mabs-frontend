/**
 * Fachada del módulo de inventario. Solo compone el servicio público a partir de sus partes y reexporta los tipos,
 * para que los consumidores sigan importando desde aquí. Cada parte, en services/inventario/, atiende un tema:
 * configuración, libros fiscales, autorización de formularios, contabilidad, stock y bodegas, catálogos, compras y ajustes.
 * Los miembros se declaran uno a uno (sin `...`) porque el manifiesto de endpoints por vista los sigue por nombre.
 */

import { inventarioConfigApi } from './inventario/inventarioConfigApi';
import { inventarioLibrosFiscalesApi } from './inventario/inventarioLibrosFiscalesApi';
import { inventarioAutorizacionApi } from './inventario/inventarioAutorizacionApi';
import { inventarioContableApi } from './inventario/inventarioContableApi';
import { inventarioStockApi } from './inventario/inventarioStockApi';
import { inventarioCatalogosApi } from './inventario/inventarioCatalogosApi';
import { inventarioComprasApi } from './inventario/inventarioComprasApi';
import { inventarioAjustesApi } from './inventario/inventarioAjustesApi';

export type * from './inventario/inventarioConfigTipos';
export type * from './inventario/inventarioAutorizacionTipos';
export type * from './inventario/inventarioStockTipos';
export type * from './inventario/inventarioCatalogosTipos';
export type * from './inventario/inventarioComprasTipos';
export type * from './inventario/inventarioContableTipos';
export { getAjusteInventarioId } from './inventario/inventarioAjustesApi';

/**
 * API pública de inventario: mismas funciones de siempre, delegadas a la parte que las implementa.
 */
const inventarioService = {
  obtenerConfig: inventarioConfigApi.obtenerConfig,
  obtenerMetodosValuacionOpciones: inventarioConfigApi.obtenerMetodosValuacionOpciones,
  guardarMetodoValuacion: inventarioConfigApi.guardarMetodoValuacion,
  actualizarMetodoValuacion: inventarioConfigApi.actualizarMetodoValuacion,
  actualizarMonedaInventario: inventarioConfigApi.actualizarMonedaInventario,
  listarTrmHistorico: inventarioConfigApi.listarTrmHistorico,
  guardarTrmHistorico: inventarioConfigApi.guardarTrmHistorico,
  listarMonedasCop: inventarioConfigApi.listarMonedasCop,
  sincronizarMonedasInventory: inventarioConfigApi.sincronizarMonedasInventory,
  listarEstadosOrdenCompra: inventarioConfigApi.listarEstadosOrdenCompra,
  guardarEstadosOrdenCompra: inventarioConfigApi.guardarEstadosOrdenCompra,
  actualizarConfigCompras: inventarioConfigApi.actualizarConfigCompras,
  listarTiposEstado: inventarioConfigApi.listarTiposEstado,
  guardarTiposEstado: inventarioConfigApi.guardarTiposEstado,
  listarEstadosTipoMovimiento: inventarioConfigApi.listarEstadosTipoMovimiento,
  guardarEstadosTipoMovimiento: inventarioConfigApi.guardarEstadosTipoMovimiento,
  actualizarConfigProductos: inventarioConfigApi.actualizarConfigProductos,
  actualizarConfigKardex: inventarioConfigApi.actualizarConfigKardex,
  listarDocumentosSoporte: inventarioConfigApi.listarDocumentosSoporte,
  guardarDocumentosSoporte: inventarioConfigApi.guardarDocumentosSoporte,
  cerrarCicloSecuenciaDocumentoSoporte: inventarioConfigApi.cerrarCicloSecuenciaDocumentoSoporte,
  registrarEmisionesManualesVinculadas: inventarioConfigApi.registrarEmisionesManualesVinculadas,
  sincronizarSecuenciaDocumentoSoporte: inventarioConfigApi.sincronizarSecuenciaDocumentoSoporte,
  listarTiposLibroFiscalCatalogo: inventarioLibrosFiscalesApi.listarTiposLibroFiscalCatalogo,
  guardarTiposLibroFiscalCatalogo: inventarioLibrosFiscalesApi.guardarTiposLibroFiscalCatalogo,
  listarPeriodicidadesLibroFiscalCatalogo: inventarioLibrosFiscalesApi.listarPeriodicidadesLibroFiscalCatalogo,
  guardarPeriodicidadesLibroFiscalCatalogo: inventarioLibrosFiscalesApi.guardarPeriodicidadesLibroFiscalCatalogo,
  listarLibrosFiscales: inventarioLibrosFiscalesApi.listarLibrosFiscales,
  guardarLibrosFiscales: inventarioLibrosFiscalesApi.guardarLibrosFiscales,
  listarPeriodicidadesLibroFiscal: inventarioLibrosFiscalesApi.listarPeriodicidadesLibroFiscal,
  guardarPeriodicidadesLibroFiscal: inventarioLibrosFiscalesApi.guardarPeriodicidadesLibroFiscal,
  listarFormatosLibroFiscal: inventarioLibrosFiscalesApi.listarFormatosLibroFiscal,
  guardarFormatosLibroFiscal: inventarioLibrosFiscalesApi.guardarFormatosLibroFiscal,
  obtenerFormulariosAutorizacionOpciones: inventarioAutorizacionApi.obtenerFormulariosAutorizacionOpciones,
  listarTarjetasConfig: inventarioAutorizacionApi.listarTarjetasConfig,
  actualizarTarjetaConfig: inventarioAutorizacionApi.actualizarTarjetaConfig,
  eliminarTarjetaConfig: inventarioAutorizacionApi.eliminarTarjetaConfig,
  guardarParametrizacionTarjeta: inventarioAutorizacionApi.guardarParametrizacionTarjeta,
  aplicarFormulariosAutorizacion: inventarioAutorizacionApi.aplicarFormulariosAutorizacion,
  cerrarPeriodo: inventarioContableApi.cerrarPeriodo,
  obtenerStock: inventarioStockApi.obtenerStock,
  listarKardexPaginado: inventarioStockApi.listarKardexPaginado,
  listarKardex: inventarioStockApi.listarKardex,
  exportarKardexExcel: inventarioStockApi.exportarKardexExcel,
  obtenerLedgerPorInvoice: inventarioContableApi.obtenerLedgerPorInvoice,
  listarComprobantesContables: inventarioContableApi.listarComprobantesContables,
  obtenerVisorContable: inventarioContableApi.obtenerVisorContable,
  guardarVisorContable: inventarioContableApi.guardarVisorContable,
  listarAsientosContables: inventarioContableApi.listarAsientosContables,
  previewSiguienteNumeroComprobante: inventarioContableApi.previewSiguienteNumeroComprobante,
  crearComprobanteContable: inventarioContableApi.crearComprobanteContable,
  registrarEntrada: inventarioStockApi.registrarEntrada,
  registrarSalida: inventarioStockApi.registrarSalida,
  registrarReversion: inventarioStockApi.registrarReversion,
  listarTiposMovimiento: inventarioCatalogosApi.listarTiposMovimiento,
  listarTiposMovimientoAdmin: inventarioCatalogosApi.listarTiposMovimientoAdmin,
  crearTipoMovimiento: inventarioCatalogosApi.crearTipoMovimiento,
  actualizarTipoMovimiento: inventarioCatalogosApi.actualizarTipoMovimiento,
  eliminarTipoMovimiento: inventarioCatalogosApi.eliminarTipoMovimiento,
  listarUnidadesMedida: inventarioCatalogosApi.listarUnidadesMedida,
  listarUnidadesMedidaAdmin: inventarioCatalogosApi.listarUnidadesMedidaAdmin,
  listarTiposUnidadMedida: inventarioCatalogosApi.listarTiposUnidadMedida,
  crearTipoUnidadMedida: inventarioCatalogosApi.crearTipoUnidadMedida,
  crearUnidadMedida: inventarioCatalogosApi.crearUnidadMedida,
  actualizarUnidadMedida: inventarioCatalogosApi.actualizarUnidadMedida,
  eliminarUnidadMedida: inventarioCatalogosApi.eliminarUnidadMedida,
  listarProveedoresCompra: inventarioComprasApi.listarProveedoresCompra,
  listarResponsabilidadesProveedor: inventarioComprasApi.listarResponsabilidadesProveedor,
  guardarResponsabilidadesProveedor: inventarioComprasApi.guardarResponsabilidadesProveedor,
  listarTiposProveedor: inventarioComprasApi.listarTiposProveedor,
  crearTipoProveedor: inventarioComprasApi.crearTipoProveedor,
  actualizarTipoProveedor: inventarioComprasApi.actualizarTipoProveedor,
  eliminarTipoProveedor: inventarioComprasApi.eliminarTipoProveedor,
  listarOrdenesCompraPaginado: inventarioComprasApi.listarOrdenesCompraPaginado,
  listarOrdenesCompraCompletas: inventarioComprasApi.listarOrdenesCompraCompletas,
  listarOrdenesCompra: inventarioComprasApi.listarOrdenesCompra,
  revisarOrdenCompra: inventarioComprasApi.revisarOrdenCompra,
  sincronizarProveedorOrdenCompra: inventarioComprasApi.sincronizarProveedorOrdenCompra,
  revisarMovimientoCompra: inventarioComprasApi.revisarMovimientoCompra,
  obtenerOrdenCompra: inventarioComprasApi.obtenerOrdenCompra,
  obtenerConciliacionOrdenCompra: inventarioComprasApi.obtenerConciliacionOrdenCompra,
  obtenerSiguienteNumeroOrdenCompra: inventarioComprasApi.obtenerSiguienteNumeroOrdenCompra,
  crearOrdenCompra: inventarioComprasApi.crearOrdenCompra,
  importarOrdenesCompraJson: inventarioComprasApi.importarOrdenesCompraJson,
  descargarPlantillaImportacionOrdenes: inventarioComprasApi.descargarPlantillaImportacionOrdenes,
  actualizarOrdenCompra: inventarioComprasApi.actualizarOrdenCompra,
  confirmarOrdenCompra: inventarioComprasApi.confirmarOrdenCompra,
  eliminarOrdenCompra: inventarioComprasApi.eliminarOrdenCompra,
  registrarRecepcionOrdenCompra: inventarioComprasApi.registrarRecepcionOrdenCompra,
  confirmarRecepcionOrdenCompra: inventarioComprasApi.confirmarRecepcionOrdenCompra,
  registrarKardexRecepcionOrdenCompra: inventarioComprasApi.registrarKardexRecepcionOrdenCompra,
  anularRecepcionOrdenCompra: inventarioComprasApi.anularRecepcionOrdenCompra,
  crearProveedorCompra: inventarioComprasApi.crearProveedorCompra,
  actualizarComprobanteEntradaPendiente: inventarioComprasApi.actualizarComprobanteEntradaPendiente,
  actualizarProveedorCompra: inventarioComprasApi.actualizarProveedorCompra,
  eliminarProveedorCompra: inventarioComprasApi.eliminarProveedorCompra,
  listarBodegas: inventarioStockApi.listarBodegas,
  crearBodega: inventarioStockApi.crearBodega,
  actualizarBodega: inventarioStockApi.actualizarBodega,
  eliminarBodega: inventarioStockApi.eliminarBodega,
  listarComprobantesEntradaAjustes: inventarioStockApi.listarComprobantesEntradaAjustes,
  listarComprobantesEntradaMovimientos: inventarioStockApi.listarComprobantesEntradaMovimientos,
  obtenerDetalleComprobanteEntrada: inventarioStockApi.obtenerDetalleComprobanteEntrada,
  registrarTraslado: inventarioStockApi.registrarTraslado,
  listarTiposAjuste: inventarioCatalogosApi.listarTiposAjuste,
  listarTiposAjusteAdmin: inventarioCatalogosApi.listarTiposAjusteAdmin,
  listarTodosTiposAjuste: inventarioCatalogosApi.listarTodosTiposAjuste,
  crearTipoAjuste: inventarioCatalogosApi.crearTipoAjuste,
  actualizarTipoAjuste: inventarioCatalogosApi.actualizarTipoAjuste,
  eliminarTipoAjuste: inventarioCatalogosApi.eliminarTipoAjuste,
  listarCausalesAjuste: inventarioCatalogosApi.listarCausalesAjuste,
  listarCausalesAjusteAdmin: inventarioCatalogosApi.listarCausalesAjusteAdmin,
  crearCausalAjuste: inventarioCatalogosApi.crearCausalAjuste,
  actualizarCausalAjuste: inventarioCatalogosApi.actualizarCausalAjuste,
  eliminarCausalAjuste: inventarioCatalogosApi.eliminarCausalAjuste,
  listarAjustes: inventarioAjustesApi.listarAjustes,
  listarAjustesPaginado: inventarioAjustesApi.listarAjustesPaginado,
  solicitarAjuste: inventarioAjustesApi.solicitarAjuste,
  aprobarAjuste: inventarioAjustesApi.aprobarAjuste,
  rechazarAjuste: inventarioAjustesApi.rechazarAjuste,
  stockActual: inventarioStockApi.stockActual,
  proveedoresStockActual: inventarioStockApi.proveedoresStockActual,
};

export default inventarioService;
