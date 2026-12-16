import { useState } from 'react';
import { Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { DominioPagoWompi } from '@/app/services/tiemposWompiService';
import TiemposWompiPanel from './TiemposWompiPanel';

export default function TiemposWompiModal({ dominio }: { dominio: DominioPagoWompi }) {
  const [open, setOpen] = useState(false);
  return <>
    <Button type="button" variant="outline" className="gap-2" onClick={() => setOpen(true)}>
      <Clock3 className="h-4 w-4" /> Tiempos Wompi
    </Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Parametrizar tiempos Wompi</DialogTitle>
          <DialogDescription>Configura la espera de confirmación y el timeout de las peticiones para {dominio === 'productos' ? 'productos' : 'membresías'}.</DialogDescription>
        </DialogHeader>
        {open && <TiemposWompiPanel dominio={dominio} />}
      </DialogContent>
    </Dialog>
  </>;
}
