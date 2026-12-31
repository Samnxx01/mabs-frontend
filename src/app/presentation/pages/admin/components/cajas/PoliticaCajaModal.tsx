import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import type { CatalogoCaja, OpcionesCaja, PoliticaCaja } from '@/app/services/cajasParametrizacionService';
import { usePoliticaCajaModal } from '../hooks/usePoliticaCajaModal';
import AyudaPoliticaCaja from './AyudaPoliticaCaja';
import { PESTANAS_FIJAS_CAJA } from './contenidoAyudaPoliticaCaja';
import CampoReglaCaja from './CampoReglaCaja';
import SeleccionMultiple from './SeleccionMultiple';
import { aInputFecha, deInputFecha } from './cajasUtils';

type Props = {
  catalogo: CatalogoCaja;
  opciones: OpcionesCaja;
  politica: PoliticaCaja | null;
  onClose: () => void;
  /** Recibe el código guardado y si fue una política nueva (para abrir el modal de PIN de supervisores). */
  onSaved: (codigo: string, nueva: boolean) => Promise<void>;
};

/** Alta de una política o creación de su siguiente versión. Se monta solo mientras está abierto. */
export default function PoliticaCajaModal({ catalogo, opciones, politica, onClose, onSaved }: Props) {
  const m = usePoliticaCajaModal(catalogo, politica, onSaved);
  const { borrador, cambiar, guardando } = m;
  const alcances = [
    { clave: 'sucursales', etiqueta: 'Sucursales', opciones: opciones.sucursales },
    { clave: 'puntosVenta', etiqueta: 'Puntos de venta (cajas)', opciones: opciones.puntosVenta },
    { clave: 'roles', etiqueta: 'Roles', opciones: opciones.roles.map((r) => ({ id: r, nombre: r })) },
    { clave: 'usuarios', etiqueta: 'Usuarios', opciones: opciones.usuarios },
  ] as const;

  return (
    <Dialog open onOpenChange={(abierto) => { if (!abierto) onClose(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-3xl overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{politica ? `${politica.codigo}: nueva versión (${politica.version + 1})` : 'Nueva política de caja'}</DialogTitle>
        </DialogHeader>
        <AyudaPoliticaCaja id="btn-ayuda-politica-caja" pestana={m.pestana}
          pestanas={[...PESTANAS_FIJAS_CAJA, ...catalogo.secciones.map((s) => s.codigo)]}
          etiquetas={Object.fromEntries(catalogo.secciones.map((s) => [s.codigo, s.etiqueta]))} />
        {m.error ? <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{m.error}</div> : null}
        <Tabs value={m.pestana} onValueChange={m.setPestana}>
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="general">General y vigencia</TabsTrigger>
            <TabsTrigger value="alcance">Alcance</TabsTrigger>
            {catalogo.secciones.map((s) => <TabsTrigger key={s.codigo} value={s.codigo}>{s.etiqueta}</TabsTrigger>)}
          </TabsList>
          <TabsContent value="general" className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="caja-codigo">Código</Label>
              <Input id="caja-codigo" value={m.codigo} maxLength={40} disabled={Boolean(politica) || guardando} onChange={(e) => m.setCodigo(e.target.value.toUpperCase())} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="caja-nombre">Nombre</Label>
              <Input id="caja-nombre" value={borrador.nombre} maxLength={100} disabled={guardando} onChange={(e) => cambiar({ nombre: e.target.value })} />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="caja-descripcion">Descripción</Label>
              <Input id="caja-descripcion" value={borrador.descripcion} maxLength={500} disabled={guardando} onChange={(e) => cambiar({ descripcion: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="caja-desde">Vigente desde (vacío: ahora)</Label>
              <Input id="caja-desde" type="datetime-local" value={aInputFecha(borrador.vigenciaDesde)} disabled={guardando} onChange={(e) => cambiar({ vigenciaDesde: deInputFecha(e.target.value) })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="caja-hasta">Vigente hasta (vacío: sin fin)</Label>
              <Input id="caja-hasta" type="datetime-local" value={aInputFecha(borrador.vigenciaHasta)} disabled={guardando} onChange={(e) => cambiar({ vigenciaHasta: deInputFecha(e.target.value) })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="caja-prioridad">Prioridad (desempate, 0 a 999)</Label>
              <Input id="caja-prioridad" type="number" min={0} max={999} value={borrador.prioridad} disabled={guardando} onChange={(e) => cambiar({ prioridad: Number(e.target.value) })} />
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <Switch checked={borrador.estado === 'ACTIVO'} disabled={guardando} onCheckedChange={(v) => cambiar({ estado: v ? 'ACTIVO' : 'INACTIVO' })} />
              Política activa
            </label>
          </TabsContent>
          <TabsContent value="alcance" className="space-y-3">
            <p className="text-xs text-muted-foreground">Sin marcar nada en una lista, aplica a todos.</p>
            {alcances.map((a) => (
              <div key={a.clave} className="space-y-1">
                <Label>{a.etiqueta}</Label>
                <SeleccionMultiple opciones={a.opciones} seleccion={borrador.alcance[a.clave]} disabled={guardando} onChange={(v) => m.cambiarAlcance({ [a.clave]: v })} />
              </div>
            ))}
          </TabsContent>
          {catalogo.secciones.map((s) => (
            <TabsContent key={s.codigo} value={s.codigo} className="grid gap-3 md:grid-cols-2">
              {s.campos.map((campo) => (
                <CampoReglaCaja key={campo.codigo} campo={campo} roles={opciones.roles} disabled={guardando}
                  valor={borrador.reglas[s.codigo]?.[campo.codigo] ?? null}
                  onChange={(valor) => m.cambiarRegla(s.codigo, campo.codigo, valor)} />
              ))}
            </TabsContent>
          ))}
        </Tabs>
        <div className="space-y-1">
          <Label htmlFor="caja-motivo">Motivo del cambio (queda en el historial)</Label>
          <Textarea id="caja-motivo" value={borrador.motivoCambio} disabled={guardando} onChange={(e) => cambiar({ motivoCambio: e.target.value })} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={guardando} onClick={onClose}>Cancelar</Button>
          <Button type="button" disabled={guardando || !borrador.nombre.trim() || !borrador.motivoCambio.trim() || !m.codigo.trim()} onClick={() => void m.guardar()}>
            {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
