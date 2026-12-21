import Precarga from '@/app/presentation/components/common/Precarga';
import { Eye } from 'lucide-react';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useMembresiaDetalle } from '@/app/hooks/membresia/useMembresiaDetalle';
import { textoDuracion } from '@/app/services/admin/membresiaEdicionService';

type Opcion = { codigo: string; nombre: string };
type Props = { id: string | null; onClose: () => void; tiposPago: Opcion[]; tiposProducto: Opcion[]; metodosPago: Opcion[] };
const nombre = (codigo: string, opciones: Opcion[]) => opciones.find(opcion => opcion.codigo === codigo || opcion.nombre === codigo)?.nombre || codigo || 'Sin configurar';

/**
 * Capas y carga:
 * - Carga: directa, hijo de Configuracionmembresia; siempre montado, se abre cuando recibe id.
 * - Componente -> hook (hooks/membresia/useMembresiaDetalle.ts) -> service (membresiaDetalleDialogService#getApi) -> cliente HTTP (services/api).
 * - Una peticion por cada id recibido. Recarga: solo al cambiar el id. Cache: NO EXISTE.
 */
export default function MembresiaDetalleDialog({ id, onClose, tiposPago, tiposProducto, metodosPago }: Props) {
  const { detalle, error } = useMembresiaDetalle(id);
  const row = detalle?.id === id ? detalle : null;
  const campos = row ? [
    ['Nombre', row.nombreMembresia],
    ['Descripcion', row.descripcion || 'Sin descripcion'],
    ['Beneficios del checkout', row.beneficios.length ? <ul className="list-disc space-y-1 pl-4">{row.beneficios.map((texto, index) => <li key={index}>{texto}</li>)}</ul> : 'Sin beneficios configurados'],
    ['Precio', new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(row.precioMembresia / 100) + ' ' + (row.monedaLabel || '')],
    ['Tipo de pago', nombre(row.tipoPagos, tiposPago)],
    ...(row.tipoPagoCodigo ? [['Codigo del tipo de pago', row.tipoPagoCodigo]] : []),
    ['Duracion de la membresia', row.duracionVigenciaHoras == null ? (row.vigenciaMembresiaId ? 'Sin limite' : 'Sin duracion configurada') : textoDuracion(row.duracionVigenciaHoras)],
    ['Tipo de producto', nombre(row.tipoProducto, tiposProducto)],
    ['Metodos de pago', row.metodosPagoCodigos.length ? row.metodosPagoCodigos.map(codigo => nombre(codigo, metodosPago)).join(', ') : 'Sin metodos configurados'],
    ['Metodo de pago principal', nombre(row.metodoPagoCodigo, metodosPago)],
    ['Vigencia del enlace', row.vigenciaAtribucionLabel ? [row.vigenciaAtribucionLabel, row.vigenciaAtribucionDetalle].filter(Boolean).join(' - ') : row.vigenciaAtribucionId ? 'Vigencia guardada' : 'Sin vigencia configurada'],
    ['Moneda', row.monedaLabel || 'Sin configurar'],
    ['Regla contable', [row.reglaContableLabel, row.reglaContableCodigo].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(' - ') || 'Sin regla contable'],
    ['Renovacion', row.renovacion.habilitada ? 'Habilitada' : 'Deshabilitada'],
    ...(row.renovacion.habilitada ? [
      ['Precio de renovacion', new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(Number(row.renovacion.precioMembresia) / 100) + ' ' + row.monedaLabel],
      ['Tipo de pago de renovacion', nombre(row.renovacion.tipoPagos || row.renovacion.tipoPagoCodigo || '', tiposPago)],
      ['Vigencia por renovacion', textoDuracion(row.renovacion.duracionVigenciaHoras)],
      ['Regla contable de renovacion', row.renovacion.reglaContableCodigo || 'Sin regla contable'],
      ['Comisiones en renovacion', row.renovacion.generaComisiones ? 'Si, sobre el valor pagado' : 'No'],
    ] : []),
    ['Estado', row.estadoPrecio ? 'Activa' : 'Inactiva'],
    ['Wompi', row.esPrecioDefault ? 'Sincronizada - membresia predeterminada' : 'Sin sincronizar'],
    ['Creacion', row.creacionDate && !Number.isNaN(new Date(row.creacionDate).getTime()) ? new Date(row.creacionDate).toLocaleString('es-CO', { timeZone: 'America/Bogota' }) : 'Sin fecha registrada'],
  ] : [];
  return <Dialog open={Boolean(id)} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader><DialogTitle className="flex items-center gap-2"><Eye className="h-5 w-5" />Detalle de la parametrizacion</DialogTitle></DialogHeader>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : !row ? <Precarga variante="seccion" mensaje="Cargando parametrizacion" /> :
        <div className="overflow-x-auto rounded-md border"><table className="w-full text-sm"><caption className="sr-only">Datos de la membresia {row.nombreMembresia}</caption><tbody>
          {campos.map(([campo, valor]) => <tr key={String(campo)} className="border-b last:border-b-0"><th scope="row" className="w-1/3 min-w-32 bg-muted/30 px-4 py-3 text-left align-top font-medium">{campo}</th><td className="whitespace-pre-wrap break-words px-4 py-3 align-top">{valor}</td></tr>)}
        </tbody></table></div>}
      <DialogFooter><GovernedButton actionId="membership.prices.detail.close" type="button" variant="outline" onClick={onClose}>Cerrar</GovernedButton></DialogFooter>
    </DialogContent>
  </Dialog>;
}
