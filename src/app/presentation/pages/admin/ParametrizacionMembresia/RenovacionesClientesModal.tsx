import { useState, type FormEvent } from 'react';
import { Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { MEMBERSHIP_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import AyudaSecciones from '@/app/presentation/components/common/AyudaSecciones';
import { useRenovacionesClientes } from '@/app/hooks/membresia/useRenovacionesClientes';
import type { EstadoRenovacion } from '@/app/services/admin/renovacionesClientesService';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';
import AjustarVigenciaDialog from './AjustarVigenciaDialog';

const AYUDA = [
  { titulo: 'Qué muestra', puntos: ['Los clientes que pagaron una renovación, del más reciente al más antiguo.', 'Con «Pendientes» ves los pagos iniciados que aún no se aprueban.'] },
  { titulo: 'Ajustar la vigencia', puntos: ['Aparece en la renovación más reciente de cada membresía.', 'Cambia la caducidad o el tipo de pago de la membresía; el pago cobrado no se modifica y queda registrado el motivo.'] },
  { titulo: 'Cómo leer las fechas', puntos: ['«Antes» es el vencimiento que tenía y «Quedó en» el que obtuvo con ese pago.', '«Vence hoy» es el vencimiento actual de la membresía, que puede ser posterior si volvió a renovar.'] },
];
const dinero = (valor: number, moneda: string) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda, maximumFractionDigits: 0 }).format(valor);

/**
 * Capas y carga:
 * - Carga: directa, botón de la cabecera de ParametrizacionMembresia; consulta solo al abrirse.
 * - Componente -> hook (hooks/membresia/useRenovacionesClientes.ts) -> service (services/admin/renovacionesClientesService.ts).
 * - No crea, edita ni elimina pagos; «Ajustar» cambia solo la vigencia de la membresía.
 */
export default function RenovacionesClientesModal() {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const { filtro, datos, cargando, error, recargar, cambiarEstado, buscar, irAPagina } = useRenovacionesClientes(abierto);
  const enviarBusqueda = (evento: FormEvent) => { evento.preventDefault(); buscar(texto); };

  return <>
    <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.OPEN_PAYMENT_AUDIT} type="button" variant="outline" className="gap-2" onClick={() => setAbierto(true)}>
      <Repeat className="h-4 w-4" />Renovaciones
    </GovernedButton>
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogContent className="sm:max-w-5xl max-h-[90dvh] overflow-y-auto" ayuda={<AyudaSecciones secciones={AYUDA} />}>
        <DialogHeader>
          <DialogTitle>Renovaciones de membresía</DialogTitle>
          <DialogDescription>Clientes que renovaron, lo que pagaron y hasta cuándo quedó su membresía.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 sm:flex-row">
          <form onSubmit={enviarBusqueda} className="flex flex-1 gap-2">
            <Input aria-label="Buscar por correo o referencia" placeholder="Correo o referencia" maxLength={80} value={texto} onChange={e => setTexto(e.target.value)} />
            <Button type="submit" variant="outline">Buscar</Button>
          </form>
          <Select value={filtro.estado} onValueChange={estado => cambiarEstado(estado as EstadoRenovacion)}>
            <SelectTrigger className="sm:w-44" aria-label="Estado"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="APROBADA">Renovadas</SelectItem>
              <SelectItem value="PENDIENTE">Pendientes</SelectItem>
              <SelectItem value="CANCELADA">Canceladas</SelectItem>
              <SelectItem value="TODAS">Todas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {datos && <p className="text-sm text-muted-foreground">
          {datos.total} {datos.total === 1 ? 'pago' : 'pagos'} de {datos.clientes} {datos.clientes === 1 ? 'cliente' : 'clientes'}
          {datos.recaudado.map(fila => ` · Recaudado ${dinero(fila.valor, fila.moneda)}`)}
        </p>}
        {cargando ? <p role="status" className="py-6 text-center text-sm">Consultando renovaciones...</p>
          : datos && !datos.filas.length ? <p className="py-6 text-center text-sm text-muted-foreground">No hay renovaciones con ese filtro.</p>
            : datos && <div className="overflow-x-auto rounded-md border">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>{['Cliente', 'Plan', 'Pago', 'Antes', 'Quedó en', 'Vence hoy'].map(titulo => <th key={titulo} className="p-2 font-medium">{titulo}</th>)}</tr>
                </thead>
                <tbody>
                  {datos.filas.map(fila => <tr key={fila.referencia} className="border-t align-top">
                    <td className="p-2">
                      <p className="font-medium">{fila.nombre || fila.correo || 'Sin cuenta'}</p>
                      {fila.nombre && <p className="text-xs text-muted-foreground">{fila.correo}</p>}
                      <p className="text-xs text-muted-foreground">{fila.renovaciones} {fila.renovaciones === 1 ? 'renovación' : 'renovaciones'}</p>
                    </td>
                    <td className="p-2">{fila.plan}<p className="break-all text-[11px] text-muted-foreground">{fila.referencia}</p></td>
                    <td className="p-2">
                      <p className="font-medium">{dinero(fila.valor, fila.moneda)}</p>
                      <p className="text-xs text-muted-foreground">{formatearFechaHoraColombia(fila.fechaPago)}</p>
                      {fila.estado !== 'APROBADA' && <Badge variant="secondary">{fila.estado === 'PENDIENTE' ? 'Pendiente' : 'Cancelada'}</Badge>}
                    </td>
                    <td className="p-2 text-xs">{formatearFechaHoraColombia(fila.vencimientoAnterior)}</td>
                    <td className="p-2 text-xs">{formatearFechaHoraColombia(fila.nuevoVencimiento)}</td>
                    <td className="p-2 text-xs">{formatearFechaHoraColombia(fila.vencimientoActual)}<p><Badge variant={fila.activa ? 'default' : 'secondary'}>{fila.activa ? 'Activa' : 'Vencida'}</Badge></p>
                      {fila.ajustable && <AjustarVigenciaDialog fila={fila} onAjustada={() => void recargar()} />}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>}
        <DialogFooter className="items-center">
          {datos && <span className="mr-auto text-xs text-muted-foreground">Página {datos.pagina} de {datos.paginas}</span>}
          <Button variant="outline" disabled={cargando || filtro.pagina <= 1} onClick={() => irAPagina(filtro.pagina - 1)}>Anterior</Button>
          <Button variant="outline" disabled={cargando || !datos || filtro.pagina >= datos.paginas} onClick={() => irAPagina(filtro.pagina + 1)}>Siguiente</Button>
          <Button variant="outline" disabled={cargando} onClick={() => void recargar()}>Recargar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
