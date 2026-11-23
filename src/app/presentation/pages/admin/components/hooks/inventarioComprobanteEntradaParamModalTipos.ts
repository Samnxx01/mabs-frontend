import { type InventarioOrdenCompra, type RecepcionOrdenCompraResponse } from '@/app/services/inventarioService';
import { TIPO_DOCUMENTO_ENTRADA_FISICA } from '../../inventario/inventarioComprasMensajes';
import { type DocumentoSoporteTipoConfig } from '../InventarioDocumentoSoporteConfigModal';

/** Tipos, constantes y utilidades de InventarioComprobanteEntradaParamModal, separados del componente y de su hook. */
export type InventarioComprobanteEntradaParamValues = {
  ordenId: string;
  documentoTipo: string;
  documentoNumero: string;
};


export type InventarioComprobanteEntradaParamModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ordenesCompra: InventarioOrdenCompra[];
  saving?: boolean;
  onPreview: (payload: {
    data: RecepcionOrdenCompraResponse;
    documentoSoporte: { tipo: string; numero: string };
  }) => void;
  /** false = solo subproceso manual (comprobante); no mezclar con OC ya recibidas en automatico. */
  recepcionAutomatica?: boolean;
};


export const buildRecepcionItems = (oc: InventarioOrdenCompra) =>
  (oc.items || [])
    .map((it, index) => {
      const cantidadOrdenada = Number(it.cantidadOrdenada || 0);
      const cantidadRecibida = Number((it as any).cantidadRecibida || 0);
      const pendiente = Math.max(0, cantidadOrdenada - cantidadRecibida);
      return {
        ordenItemIndex: index,
        sku: String(it.sku || '').trim(),
        cantidadRecibida: pendiente,
      };
    })
    .filter((it) => it.sku && it.cantidadRecibida > 0);


export const ordenCompraTienePendienteRecepcion = (oc: InventarioOrdenCompra): boolean =>
  buildRecepcionItems(oc).length > 0;


export const ordenCompraEstaConfirmada = (oc: InventarioOrdenCompra): boolean =>
  String(oc?.estado || '').trim().toUpperCase() === 'CONFIRMADO';


export const tiposCatalogoActivos = (rows: DocumentoSoporteTipoConfig[]): DocumentoSoporteTipoConfig[] =>
  rows.filter((t) => t.activo).sort((a, b) => a.codigo.localeCompare(b.codigo));


export const resolverTipoDocumentoDefault = (rows: DocumentoSoporteTipoConfig[]): string => {
  const activos = tiposCatalogoActivos(rows);
  if (activos.some((t) => t.codigo === TIPO_DOCUMENTO_ENTRADA_FISICA)) return TIPO_DOCUMENTO_ENTRADA_FISICA;
  return activos[0]?.codigo || TIPO_DOCUMENTO_ENTRADA_FISICA;
};


export const numeroRecepcionParaOrden = (
  orden: InventarioOrdenCompra | null,
  config: DocumentoSoporteTipoConfig | null,
): string => {
  if (!orden || !config) return '';
  const consecutivo = Number(String(orden.numeroOrden || '').match(/(\d+)$/)?.[1] || 0);
  if (!Number.isInteger(consecutivo) || consecutivo < 1) return '';
  const prefijo = String(config.prefijo || 'REC').trim().replace(/-+$/, '') || 'REC';
  const padding = Math.max(1, Number(config.padding) || 6);
  return `${prefijo}-${String(consecutivo).padStart(padding, '0')}`;
};


export const consecutivoOrdenCompra = (orden: InventarioOrdenCompra | null): number | null => {
  const consecutivo = Number(String(orden?.numeroOrden || '').match(/(\d+)$/)?.[1] || 0);
  return Number.isInteger(consecutivo) && consecutivo > 0 ? consecutivo : null;
};


export const USO_TIPO_CATALOGO: Record<string, string> = {
  RECEPCION_OC: 'Comprobante fisico · este paso',
  COMPROBANTE_ENTRADA: 'Contable · al confirmar entrada',
  COMPROBANTE_ORDEN_COMPRA: 'Contable · al confirmar OC',
  COMPROBANTE_CONTABLE: 'Ajustes manuales',
};
