import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { EstadoSucursales } from '../hooks/useSucursales';
import { fechaHora } from '../cajas/cajasUtils';
import { tituloCambio } from './sucursalUtils';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_CAMBIO_SUCURSAL, AYUDA_HISTORIAL_VERSIONES } from '@/app/presentation/components/ayuda/contenidos/ayudaCajasPos';

/** Confirmación con motivo (estado o asignación) e historial de versiones. */
export default function SucursalDialogos({ estado }: { estado: EstadoSucursales }) {
  const { cambio, historial } = estado;
  return (
    <>
      <Dialog open={Boolean(cambio)} onOpenChange={(abierto) => { if (!abierto) estado.setCambio(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{tituloCambio(cambio)}</DialogTitle></DialogHeader>
          <AyudaFlujo id="btn-ayuda-cambio-sucursal" tema="cambio de sucursal" bloques={AYUDA_CAMBIO_SUCURSAL} />
          <div className="space-y-1">
            <Label htmlFor="suc-motivo-cambio">Motivo</Label>
            <Textarea id="suc-motivo-cambio" value={estado.motivo} onChange={(e) => estado.setMotivo(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => estado.setCambio(null)}>Cancelar</Button>
            <Button type="button" disabled={estado.guardando || !estado.motivo.trim()} onClick={() => void estado.confirmarCambio()}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(historial)} onOpenChange={(abierto) => { if (!abierto) estado.setHistorial(null); }}>
        <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Historial de {historial?.[0]?.codigo}</DialogTitle></DialogHeader>
          <AyudaFlujo id="btn-ayuda-historial-sucursal" tema="historial de versiones" bloques={AYUDA_HISTORIAL_VERSIONES} />
          <ul className="space-y-2">
            {historial?.map((v) => (
              <li key={v.version} className="rounded-md border border-border p-2 text-sm">
                <div className="font-medium">Versión {v.version} · {v.nombre} · {v.estado}</div>
                <div>{v.motivoCambio}</div>
                <div className="text-xs text-muted-foreground">{v.creadoPorCorreo || 'Usuario'} · {fechaHora(v.createdAt)} · vigente desde {fechaHora(v.vigenciaDesde)}</div>
                <div className="break-all font-mono text-[10px] text-muted-foreground">{v.hash}</div>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
