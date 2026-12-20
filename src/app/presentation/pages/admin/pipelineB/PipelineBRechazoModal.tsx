import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useConsumidorModal } from '@/app/hooks/comisiones/useConsumidorModal';
import { useRechazarComisionPipelineB } from '@/app/hooks/comisiones/useRechazarComisionPipelineB';

/** Botón y modal para rechazar una comisión pendiente indicando el motivo. */
export default function PipelineBRechazoModal({ ventasComissionId, disabled, onRechazada }: {
  ventasComissionId: string; disabled: boolean; onRechazada: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [motivo, setMotivo] = useState('');
  const { listo, aviso } = useConsumidorModal('PipelineBRechazoModal', open);
  const { rechazando, rechazar } = useRechazarComisionPipelineB();
  const confirmar = async () => {
    if (!listo || !motivo.trim()) return;
    if (!await rechazar(ventasComissionId, motivo.trim())) return;
    setOpen(false);
    setMotivo('');
    onRechazada();
  };
  return <>
    <Button variant="outline" size="sm" disabled={disabled} onClick={() => setOpen(true)}>Rechazar comisión</Button>
    <Dialog open={open} onOpenChange={value => { if (!rechazando) setOpen(value); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Rechazar comisión</DialogTitle>
          <DialogDescription>La comisión quedará rechazada y no podrá aprobarse ni reactivarse al reencolar. La compra y el pago se conservan.</DialogDescription>
        </DialogHeader>
        {aviso ? <p role="alert" className="text-sm text-destructive">{aviso}</p> : null}
        <Label htmlFor="motivo-rechazo-comision">Motivo del rechazo</Label>
        <Textarea id="motivo-rechazo-comision" value={motivo} onChange={event => setMotivo(event.target.value)} maxLength={1000} disabled={rechazando} />
        <DialogFooter>
          <Button variant="outline" disabled={rechazando} onClick={() => setOpen(false)}>Volver</Button>
          <Button disabled={!listo || rechazando || disabled || !motivo.trim()} onClick={() => void confirmar()}>{rechazando ? 'Rechazando...' : 'Confirmar rechazo'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
