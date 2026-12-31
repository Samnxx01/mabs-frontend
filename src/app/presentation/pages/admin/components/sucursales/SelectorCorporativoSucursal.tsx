/**
 * Corporativo de la sucursal. Solo presentación.
 * - Super usuario: elige entre todos los corporativos activos (el backend no valida el de su empresa).
 * - Resto: no elige; se muestra el guardado o el de su empresa, que es el que el backend aplicará.
 * EN: Branch corporate picker (super user) or read-only corporate (everyone else).
 */
import { Label } from '@/components/ui/label';
import type { CorporativoPanel } from '@/app/services/sucursalesService';
import SelectorSimple from '../cajas/SelectorSimple';
import { etiquetaCorporativo } from './sucursalUtils';

type Props = {
  corporativo: CorporativoPanel;
  valor: string | null;
  /** Razón social guardada en la versión que se edita (puede no estar entre las opciones si se inactivó). */
  nombreGuardado?: string;
  onChange: (corporativoId: string) => void;
};

export default function SelectorCorporativoSucursal({ corporativo, valor, nombreGuardado, onChange }: Props) {
  if (corporativo.superUsuario) {
    const opciones = corporativo.opciones.map((c) => ({ id: c.id, nombre: etiquetaCorporativo(c) }));
    return (
      <div className="md:col-span-2">
        <SelectorSimple etiqueta="Corporativo (solo super usuario)" valor={valor ?? ''} opciones={opciones} onChange={onChange} />
        {opciones.length === 0 ? <p className="mt-1 text-xs text-destructive">No hay corporativos activos.</p> : null}
      </div>
    );
  }
  const texto = valor && nombreGuardado ? nombreGuardado : corporativo.propio ? etiquetaCorporativo(corporativo.propio) : '';
  return (
    <div className="space-y-1 md:col-span-2">
      <Label>Corporativo</Label>
      {texto ? (
        <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">{texto}</div>
      ) : (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          Tu empresa no tiene un corporativo asociado. Pide a un administrador que lo asigne antes de guardar una sucursal activa.
        </p>
      )}
    </div>
  );
}
