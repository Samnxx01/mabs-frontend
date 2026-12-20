import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAprobacionComisionesVentas } from '@/app/hooks/useAprobacionComisionesVentas';
import { useConsumidorModal } from '@/app/hooks/comisiones/useConsumidorModal';

/** Modal del modo de aprobación (manual o automática) de las comisiones de ventas. */
export default function PipelineBAprobacionModal() {
  const [open, setOpen] = useState(false);
  const { listo, aviso } = useConsumidorModal('PipelineBAprobacionModal', open);
  const { modo, setModo, loading, saving, error, guardar } = useAprobacionComisionesVentas(open && listo);
  const cargando = !listo || loading;
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}>Aprobación de comisiones</Button>
    <Dialog open={open} onOpenChange={value => { if (!saving) setOpen(value); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Aprobación de comisiones de ventas</DialogTitle><DialogDescription>Define cómo se confirman las comisiones que requieren aprobación, incluidas las compras donde comprador y referidor son la misma persona. Las reglas de elegibilidad se mantienen.</DialogDescription></DialogHeader>
        {aviso ? <p role="alert" className="text-sm text-destructive">{aviso}</p> : null}
        {cargando ? <p>Cargando configuración...</p> : error ? <p role="alert">{error}</p> : <>
          <Select value={modo} onValueChange={value => setModo(value as 'MANUAL' | 'AUTOMATICA')} disabled={saving}><SelectTrigger aria-label="Modo de aprobación"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MANUAL">Manual</SelectItem><SelectItem value="AUTOMATICA">Automática</SelectItem></SelectContent></Select>
          <p className="text-sm text-muted-foreground">El cambio se aplica a los nuevos procesamientos. Las rechazadas permanecen cerradas. Puedes reencolar las pendientes para aplicar la configuración.</p>
        </>}
        <DialogFooter><Button variant="outline" disabled={saving} onClick={() => setOpen(false)}>Cerrar</Button><Button disabled={cargando || saving || Boolean(error)} onClick={() => void guardar().then(ok => { if (ok) setOpen(false); })}>{saving ? 'Guardando...' : 'Guardar'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
