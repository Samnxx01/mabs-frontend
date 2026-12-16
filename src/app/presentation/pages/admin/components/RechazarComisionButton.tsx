import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export default function RechazarComisionButton({ disabled, onConfirmar }: {
  disabled: boolean; onConfirmar: (motivo: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);
  const confirmar = async () => {
    if (!motivo.trim() || saving) return;
    setSaving(true);
    try { if (await onConfirmar(motivo.trim())) { setOpen(false); setMotivo(''); } }
    finally { setSaving(false); }
  };
  return <>
    <Button variant="outline" size="sm" disabled={disabled} onClick={() => setOpen(true)}>Rechazar comisión</Button>
    <Dialog open={open} onOpenChange={value => { if (!saving) setOpen(value); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Rechazar comisión</DialogTitle>
          <DialogDescription>La comisión quedará rechazada y no podrá aprobarse ni reactivarse al reencolar. La compra y el pago se conservan.</DialogDescription>
        </DialogHeader>
        <Label htmlFor="motivo-rechazo-comision">Motivo del rechazo</Label>
        <Textarea id="motivo-rechazo-comision" value={motivo} onChange={event => setMotivo(event.target.value)} maxLength={1000} disabled={saving} />
        <DialogFooter>
          <Button variant="outline" disabled={saving} onClick={() => setOpen(false)}>Volver</Button>
          <Button disabled={saving || disabled || !motivo.trim()} onClick={() => void confirmar()}>{saving ? 'Rechazando...' : 'Confirmar rechazo'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
