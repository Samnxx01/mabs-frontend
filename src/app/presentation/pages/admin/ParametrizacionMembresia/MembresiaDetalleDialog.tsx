import { useEffect, useState } from 'react';
import { Eye, Loader2 } from 'lucide-react';
import { apiFetch } from '@/app/services/api';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { membresiaPrecioUpdatePath, normalizeMembresiaPrecioFromApi, type MembresiaPrecioRow } from './parametrizacionMembresiaApi';

type Opcion = { codigo: string; nombre: string };
type Props = { id: string | null; onClose: () => void; tiposPago: Opcion[]; tiposProducto: Opcion[]; metodosPago: Opcion[] };
const nombre = (codigo: string, opciones: Opcion[]) => opciones.find(opcion => opcion.codigo === codigo || opcion.nombre === codigo)?.nombre || codigo || 'Sin configurar';

export default function MembresiaDetalleDialog({ id, onClose, tiposPago, tiposProducto, metodosPago }: Props) {
  const [detalle, setDetalle] = useState<MembresiaPrecioRow | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let vigente = true;
    setDetalle(null); setError('');
    if (id) void apiFetch(membresiaPrecioUpdatePath(id), { method: 'GET' }).then(response => {
      if (!vigente) return;
      const row = response?.data && normalizeMembresiaPrecioFromApi(response.data);
      if (!row) throw new Error('No se pudo cargar la parametrizacion.');
      setDetalle(row);
    }).catch(error => { if (vigente) setError(error instanceof Error ? error.message : 'No se pudo cargar la parametrizacion.'); });
    return () => { vigente = false; };
  }, [id]);
  const row = detalle?.id === id ? detalle : null;
  const campos = row ? [
    ['Nombre', row.nombreMembresia],
    ['Descripcion', row.descripcion || 'Sin descripcion'],
    ['Beneficios del checkout', row.beneficios.length ? <ul className="list-disc space-y-1 pl-4">{row.beneficios.map((texto, index) => <li key={index}>{texto}</li>)}</ul> : 'Sin beneficios configurados'],
    ['Precio', new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(row.precioMembresia / 100) + ' ' + (row.monedaLabel || '')],
    ['Tipo de pago', nombre(row.tipoPagos, tiposPago)],
    ['Codigo del tipo de pago', row.tipoPagoCodigo || 'Sin configurar'],
    ['Duracion de la membresia', row.duracionVigenciaHoras == null ? 'Sin duracion configurada' : String(row.duracionVigenciaHoras) + ' horas'],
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
      ['Vigencia por renovacion', String(row.renovacion.duracionVigenciaHoras || '') + ' horas'],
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
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : !row ? <p role="status" className="flex items-center gap-2 py-6 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Cargando parametrizacion...</p> :
        <div className="overflow-x-auto rounded-md border"><table className="w-full text-sm"><caption className="sr-only">Datos de la membresia {row.nombreMembresia}</caption><tbody>
          {campos.map(([campo, valor]) => <tr key={String(campo)} className="border-b last:border-b-0"><th scope="row" className="w-1/3 min-w-32 bg-muted/30 px-4 py-3 text-left align-top font-medium">{campo}</th><td className="whitespace-pre-wrap break-words px-4 py-3 align-top">{valor}</td></tr>)}
        </tbody></table></div>}
      <DialogFooter><GovernedButton actionId="membership.prices.detail.close" type="button" variant="outline" onClick={onClose}>Cerrar</GovernedButton></DialogFooter>
    </DialogContent>
  </Dialog>;
}
