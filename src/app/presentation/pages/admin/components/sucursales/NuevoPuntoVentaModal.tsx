/**
 * Formulario de alta de un punto de venta (caja POS). Solo presentación: el estado y la llamada viven en `useNuevoPuntoVenta`.
 * Orden: sucursal (obligatoria, activa) → bodega relacionada con esa sucursal. Muestra el corporativo de la sucursal.
 * EN: Create POS cash register dialog (presentation only): branch first, then one of its warehouses.
 */
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_NUEVO_PUNTO_VENTA } from '@/app/presentation/components/ayuda/contenidos/ayudaCajasPos';
import type { Sucursal } from '@/app/services/sucursalesService';
import SelectorSimple from '../cajas/SelectorSimple';
import type { useNuevoPuntoVenta } from '../hooks/useNuevoPuntoVenta';
import { bodegasDeSucursal, sucursalesParaPuntoVenta } from './sucursalUtils';

type Props = {
  estado: ReturnType<typeof useNuevoPuntoVenta>;
  sucursales: Sucursal[];
  bodegas: { id: string; nombre: string }[];
};

export default function NuevoPuntoVentaModal({ estado, sucursales, bodegas }: Props) {
  const { borrador, cambiar, guardando } = estado;
  const opcionesSucursal = sucursalesParaPuntoVenta(sucursales);
  const sucursal = sucursales.find((s) => s.codigo === borrador.sucursalCodigo);
  const opcionesBodega = bodegasDeSucursal(sucursal, bodegas);
  return (
    <Dialog open={estado.abierto} onOpenChange={(abierto) => { if (!abierto) estado.cerrar(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-lg">
        <DialogHeader><DialogTitle>Nuevo punto de venta</DialogTitle></DialogHeader>
        <AyudaFlujo id="btn-ayuda-nuevo-punto-venta" tema="punto de venta" bloques={AYUDA_NUEVO_PUNTO_VENTA} />
        {estado.error ? <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{estado.error}</div> : null}
        <div className="grid gap-3">
          <div className="space-y-1">
            <Label htmlFor="pv-codigo">Código</Label>
            <Input id="pv-codigo" value={borrador.codigo} maxLength={40} disabled={guardando} placeholder="CAJA-01"
              onChange={(e) => cambiar({ codigo: e.target.value.toUpperCase() })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pv-nombre">Nombre</Label>
            <Input id="pv-nombre" value={borrador.nombre} maxLength={100} disabled={guardando} placeholder="Caja principal"
              onChange={(e) => cambiar({ nombre: e.target.value })} />
          </div>
          {opcionesSucursal.length === 0 ? (
            <p className="text-sm text-destructive">No hay sucursales activas. Cree primero una sucursal activa con sus bodegas.</p>
          ) : (
            <SelectorSimple etiqueta="Sucursal" valor={borrador.sucursalCodigo} opciones={opcionesSucursal} onChange={estado.elegirSucursal} />
          )}
          {sucursal ? (
            <p className="text-xs text-muted-foreground">
              Corporativo: {sucursal.corporativoNombre || 'sin corporativo (edite la sucursal para asignarlo)'}
            </p>
          ) : null}
          {sucursal && opcionesBodega.length === 0 ? (
            <p className="text-sm text-destructive">Esta sucursal no tiene bodegas activas relacionadas. Edítela para relacionar una.</p>
          ) : null}
          {sucursal && opcionesBodega.length > 0 ? (
            <SelectorSimple etiqueta="Bodega de la que vende" valor={borrador.bodegaId} opciones={opcionesBodega} onChange={(bodegaId) => cambiar({ bodegaId })} />
          ) : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={guardando} onClick={estado.cerrar}>Cancelar</Button>
          <Button type="button" disabled={guardando || estado.incompleto} onClick={() => void estado.guardar()}>
            {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Crear
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
