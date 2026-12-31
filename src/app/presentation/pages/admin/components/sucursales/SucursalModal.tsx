import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { CorporativoPanel, Sucursal } from '@/app/services/sucursalesService';
import { useSucursalModal } from '../hooks/useSucursalModal';
import SeleccionMultiple from '../cajas/SeleccionMultiple';
import { aInputFecha, deInputFecha } from '../cajas/cajasUtils';
import { CAMPOS_TEXTO_SUCURSAL } from './sucursalUtils';
import AyudaSucursal from './AyudaSucursal';
import SelectorUbicacionSucursal from './SelectorUbicacionSucursal';
import SelectorCorporativoSucursal from './SelectorCorporativoSucursal';

type Props = {
  sucursal: Sucursal | null;
  bodegas: { id: string; nombre: string }[];
  corporativo: CorporativoPanel;
  onClose: () => void;
  onSaved: () => Promise<void>;
};

/** Alta de una sucursal o creación de su siguiente versión. Se monta solo mientras está abierto. */
export default function SucursalModal({ sucursal, bodegas, corporativo, onClose, onSaved }: Props) {
  const m = useSucursalModal(sucursal, onSaved);
  const { borrador, cambiar, guardando } = m;
  return (
    <Dialog open onOpenChange={(abierto) => { if (!abierto) onClose(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-2xl overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{sucursal ? `${sucursal.codigo}: nueva versión (${sucursal.version + 1})` : 'Nueva sucursal'}</DialogTitle>
        </DialogHeader>
        <AyudaSucursal id="btn-ayuda-sucursal" />
        {m.error ? <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{m.error}</div> : null}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="suc-codigo">Código</Label>
            <Input id="suc-codigo" value={m.codigo} maxLength={40} disabled={Boolean(sucursal) || guardando} onChange={(e) => m.setCodigo(e.target.value.toUpperCase())} />
          </div>
          <SelectorCorporativoSucursal corporativo={corporativo} valor={borrador.corporativoId} nombreGuardado={sucursal?.corporativoNombre}
            onChange={(corporativoId) => cambiar({ corporativoId })} />
          {CAMPOS_TEXTO_SUCURSAL.map((campo) => (
            <div key={campo.clave} className="space-y-1">
              <Label htmlFor={`suc-${campo.clave}`}>{campo.etiqueta}</Label>
              <Input id={`suc-${campo.clave}`} value={borrador[campo.clave]} maxLength={campo.maximo} disabled={guardando} onChange={(e) => cambiar({ [campo.clave]: e.target.value })} />
            </div>
          ))}
          <SelectorUbicacionSucursal catalogo={m.ubicaciones} estado={m.estadoUbicaciones} departamento={borrador.departamento} ciudad={borrador.ciudad}
            disabled={guardando} onDepartamento={m.elegirDepartamento} onCiudad={(ciudad) => cambiar({ ciudad })} />
          <div className="space-y-1">
            <Label htmlFor="suc-desde">Vigente desde (vacío: ahora)</Label>
            <Input id="suc-desde" type="datetime-local" value={aInputFecha(borrador.vigenciaDesde)} disabled={guardando} onChange={(e) => cambiar({ vigenciaDesde: deInputFecha(e.target.value) })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="suc-hasta">Vigente hasta (vacío: sin fin)</Label>
            <Input id="suc-hasta" type="datetime-local" value={aInputFecha(borrador.vigenciaHasta)} disabled={guardando} onChange={(e) => cambiar({ vigenciaHasta: deInputFecha(e.target.value) })} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label>Bodegas relacionadas (necesarias para abrir sus cajas)</Label>
            <SeleccionMultiple opciones={bodegas} seleccion={borrador.bodegas} disabled={guardando} vacio="No hay bodegas activas" onChange={(v) => cambiar({ bodegas: v })} />
          </div>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <Switch checked={borrador.estado === 'ACTIVO'} disabled={guardando} onCheckedChange={(v) => cambiar({ estado: v ? 'ACTIVO' : 'INACTIVO' })} />
            Sucursal activa
          </label>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="suc-motivo">Motivo del cambio (queda en el historial)</Label>
            <Textarea id="suc-motivo" value={borrador.motivoCambio} disabled={guardando} onChange={(e) => cambiar({ motivoCambio: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={guardando} onClick={onClose}>Cancelar</Button>
          <Button type="button" disabled={guardando || m.incompleto} onClick={() => void m.guardar()}>
            {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
