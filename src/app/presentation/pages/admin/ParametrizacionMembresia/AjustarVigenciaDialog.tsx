import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { useAjusteVigencia } from '@/app/hooks/membresia/useAjusteVigencia';
import type { RenovacionCliente } from '@/app/services/admin/renovacionesClientesService';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';

/**
 * Capas y carga:
 * - Carga: un botón por fila ajustable de RenovacionesClientesModal; el catálogo de tipos de pago se pide al abrir.
 * - Componente -> hooks (useAjusteVigencia, useCatalogoTipoPago) -> application/membresia/catalogoTipoPago y services.
 */
export default function AjustarVigenciaDialog({ fila, onAjustada }: { fila: RenovacionCliente; onAjustada: () => void }) {
  const v = useAjusteVigencia(fila.referencia, fila.activa, onAjustada);

  return <>
    <GovernedButton actionId="membership.cash.approve" type="button" variant="outline" size="sm" className="mt-1 h-7 text-xs" onClick={() => v.abrir(true)}>Ajustar vigencia</GovernedButton>
    <Dialog open={v.abierto} onOpenChange={v.abrir}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajustar vigencia</DialogTitle>
          <DialogDescription>{fila.nombre || fila.correo} · vencimiento actual: {formatearFechaHoraColombia(fila.vencimientoActual)} — si la nueva fecha queda en el futuro, la membresía pasa a activa. El pago no se modifica ni se hace un cobro nuevo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label htmlFor="ajuste-modo">Qué cambiar</Label>
            <Select value={v.modo} onValueChange={modo => v.cambiar({ modo: modo as 'FECHA' | 'TIPO' })}>
              <SelectTrigger id="ajuste-modo"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="FECHA">Fecha de caducidad</SelectItem><SelectItem value="TIPO">Tipo de pago</SelectItem></SelectContent>
            </Select>
          </div>
          {v.modo === 'FECHA'
            ? <div className="space-y-1"><Label htmlFor="ajuste-fecha">Nueva fecha y hora (Colombia)</Label><Input id="ajuste-fecha" type="datetime-local" value={v.fecha} onChange={e => v.cambiar({ fecha: e.target.value })} /></div>
            : <>
              <div className="space-y-1"><Label htmlFor="ajuste-tipo">Tipo de pago</Label>
                <Select value={v.tipo} onValueChange={tipo => v.cambiar({ tipo })} disabled={v.catalogo.cargando}>
                  <SelectTrigger id="ajuste-tipo"><SelectValue placeholder={v.catalogo.cargando ? 'Cargando catálogo…' : 'Seleccionar tipo de pago'} /></SelectTrigger>
                  <SelectContent>{v.catalogo.opciones.map(o => <SelectItem key={o.codigo} value={o.codigo} disabled={!o.disponible}>{o.etiqueta}</SelectItem>)}</SelectContent>
                </Select>
                {v.catalogo.error && <p role="alert" className="text-xs text-destructive">{v.catalogo.error} <button type="button" className="underline" onClick={v.catalogo.recargar}>Reintentar</button></p>}
                {!v.catalogo.cargando && !v.catalogo.error && !v.catalogo.opciones.length && <p className="text-xs text-muted-foreground">No hay tipos de pago activos en el catálogo.</p>}
              </div>
              <div className="space-y-1"><Label htmlFor="ajuste-desde">Contar el periodo desde</Label>
                <Select value={v.desde} onValueChange={desde => v.cambiar({ desde: desde as 'PAGO' | 'HOY' })}>
                  <SelectTrigger id="ajuste-desde"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="PAGO">El pago de esta renovación</SelectItem><SelectItem value="HOY">Hoy</SelectItem></SelectContent>
                </Select>
              </div>
            </>}
          <div className="space-y-1"><Label htmlFor="ajuste-motivo">Motivo *</Label><Input id="ajuste-motivo" maxLength={300} placeholder="Por qué se ajusta" value={v.motivo} onChange={e => v.cambiar({ motivo: e.target.value })} /></div>
          {v.error && <p role="alert" className="text-sm text-destructive">{v.error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={v.guardando} onClick={() => v.abrir(false)}>Cancelar</Button>
          <Button disabled={v.guardando || !v.completo} onClick={() => void v.guardar()}>{v.guardando ? 'Guardando...' : 'Guardar ajuste'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
