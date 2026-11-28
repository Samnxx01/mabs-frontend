import Precarga from '@/app/presentation/components/common/Precarga';
import {
  type ComprobanteEntradaAjuste,
  type TipoAjuste,
} from '@/app/services/inventarioService';
import { useComprobantesEntradaAjuste, type ComprobanteEntradaSeleccion } from '@/app/hooks/inventario/useComprobantesEntradaAjuste';
import { toastAjusteError } from './inventario-ajuste/inventarioAjusteAlerts';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export type { ComprobanteEntradaSeleccion };

type InventarioComprobanteEntradaSelectProps = {
  recepcionCompraId: string;
  sku: string;
  bodega: string;
  onSelect: (seleccion: ComprobanteEntradaSeleccion | null) => void;
  disabled?: boolean;
  /** Oculta el campo bodega duplicado cuando el padre muestra «Bodega origen». */
  ocultarCampoBodega?: boolean;
  etiquetaBodega?: string;
  tipoAjusteDireccion?: TipoAjuste | null;
};

const formatComprobanteLabel = (comprobante: ComprobanteEntradaAjuste): string => {
  const fecha = comprobante.createdAt
    ? new Date(comprobante.createdAt).toLocaleDateString('es-CO')
    : '';
  return fecha
    ? `${comprobante.numeroRecepcion} · ${fecha}`
    : comprobante.numeroRecepcion;
};

/**
 * Selector de comprobante de entrada y SKU para ajustes.
 *
 * Capas y carga:
 * - Cómo se carga: importación directa desde InventarioAjustesTab.
 * - Componente -> hook (hooks/inventario/useComprobantesEntradaAjuste.ts) -> service (inventarioService.listarComprobantesEntradaAjustes) -> cliente HTTP único.
 * - Peticiones: una al elegir la dirección del tipo de ajuste (sin dirección no pide); sin limit ni paginación.
 * - Recarga: cambio de dirección. Caché: NO EXISTE.
 */
export default function InventarioComprobanteEntradaSelect({
  recepcionCompraId,
  sku,
  bodega,
  onSelect,
  disabled = false,
  ocultarCampoBodega = false,
  etiquetaBodega = 'Bodega',
  tipoAjusteDireccion = null,
}: InventarioComprobanteEntradaSelectProps): React.ReactElement {
  const {
    comprobantes,
    loading,
    comprobanteActual,
    itemsSku,
    handleComprobanteChange,
    handleSkuChange,
  } = useComprobantesEntradaAjuste({ recepcionCompraId, onSelect, tipoAjusteDireccion, avisarError: toastAjusteError });

  return (
    <div className="space-y-4 md:col-span-2 xl:col-span-4">
      <div className={`grid gap-4 ${ocultarCampoBodega ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        <div className="space-y-2">
          <Label>Comprobante de entrada (aprobado)</Label>
          <Select
            value={recepcionCompraId || undefined}
            onValueChange={handleComprobanteChange}
            disabled={disabled || !tipoAjusteDireccion || loading || comprobantes.length === 0}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={
                  loading
                    ? <Precarga variante="linea" mensaje="Cargando comprobantes" />
                    : !tipoAjusteDireccion
                      ? 'Primero selecciona el tipo de ajuste'
                    : comprobantes.length === 0
                      ? 'Sin documentos asociados al tipo'
                      : 'Selecciona comprobante'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {comprobantes.map((comprobante) => (
                <SelectItem key={comprobante.recepcionId} value={comprobante.recepcionId}>
                  {formatComprobanteLabel(comprobante)}
                  {comprobante.bodega ? ` · ${comprobante.bodega}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>SKU del comprobante</Label>
          <Select
            value={sku || undefined}
            onValueChange={handleSkuChange}
            disabled={disabled || !comprobanteActual || itemsSku.length === 0}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecciona SKU" />
            </SelectTrigger>
            <SelectContent>
              {itemsSku.map((item) => (
                <SelectItem key={`${comprobanteActual?.recepcionId}-${item.sku}-${item.bodega}`} value={item.sku}>
                  {item.sku} · recibido {Number(item.cantidadRecibida || 0).toLocaleString('es-CO')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {ocultarCampoBodega ? null : (
          <div className="space-y-2">
            <Label>{etiquetaBodega}</Label>
            <Input
              value={bodega}
              readOnly
              disabled
              placeholder="Se completa al elegir comprobante"
              className="bg-muted"
            />
          </div>
        )}
      </div>
    </div>
  );
}
