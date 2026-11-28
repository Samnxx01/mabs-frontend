import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import type { SegmentoCatalogo } from '@/app/services/admin/catalogoTenantService';
import { useCatalogoAdmin } from '@/app/presentation/pages/admin/hooks/useCatalogoAdmin';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';
import { EditorCampos, Opciones, Texto } from './CatalogoAdminCampos';
import { CLASES_TONO, ICONOS, TONOS, iconoDe } from './estilosCatalogo';
import { OPCIONES_COMPORTAMIENTO } from './registroComponentes';

const PESTANAS: Array<[SegmentoCatalogo, string]> = [
  ['secciones', 'Secciones'], ['endpoints', 'Endpoints'], ['metodos', 'Colores de método'],
];
const METODOS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** Administrador del catálogo: agregar y editar secciones, endpoints, componentes y colores. */
export function CatalogoAdminDialog({ ctx, open, onOpenChange }: {
  ctx: ParametrizacionCatologTenantEstado; open: boolean; onOpenChange: (v: boolean) => void;
}): React.ReactElement {
  const admin = useCatalogoAdmin(ctx.catalogo, ctx.recargarCatalogo);
  const { segmento, registros, seleccion, existente, borrador, cambiar, guardando } = admin;
  const Icono = iconoDe(borrador.icono);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Administrar catálogo</DialogTitle>
          <DialogDescription>Los cambios se guardan en la base de datos y los ven todos los usuarios de la vista.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {PESTANAS.map(([clave, texto]) => (
            <Button key={clave} type="button" size="sm" variant={segmento === clave ? 'default' : 'outline'}
              onClick={() => admin.cambiarSegmento(clave)}>
              {texto}
            </Button>
          ))}
        </div>

        <Opciones label="Registro" value={seleccion} vacio="➕ Nuevo registro"
          opciones={registros.map((r) => [r.codigo, `${r.label || r.title || r.codigo}${r.estado === false ? ' (inactivo)' : ''}`])}
          onChange={(v) => admin.elegir(v)} />

        <div className="grid gap-3 sm:grid-cols-2">
          {segmento === 'metodos' ? (
            <Opciones label="Método" value={borrador.codigo} opciones={METODOS} disabled={Boolean(existente)}
              onChange={(v) => cambiar({ codigo: v })} />
          ) : (
            <Texto label="Código (único)" value={borrador.codigo} disabled={Boolean(existente)} onChange={(v) => cambiar({ codigo: v })} />
          )}
          <Texto label="Orden" type="number" value={borrador.orden} onChange={(v) => cambiar({ orden: v })} />

          {segmento === 'secciones' && (
            <>
              <Texto label="Nombre" value={borrador.label} onChange={(v) => cambiar({ label: v })} />
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Opciones label="Icono" value={borrador.icono} opciones={Object.keys(ICONOS)} onChange={(v) => cambiar({ icono: v })} />
                </div>
                <Icono className="mb-2 h-5 w-5" />
              </div>
            </>
          )}

          {segmento === 'endpoints' && (
            <>
              <Opciones label="Sección" value={borrador.seccion}
                opciones={ctx.catalogo.secciones.map((s) => [s.id, s.label])} onChange={(v) => cambiar({ seccion: v })} />
              <Opciones label="Método" value={borrador.method} opciones={METODOS} onChange={(v) => cambiar({ method: v })} />
              <Texto label="Título" value={borrador.title} onChange={(v) => cambiar({ title: v })} />
              <Texto label="Ruta (/api/...)" value={borrador.path} onChange={(v) => cambiar({ path: v })} />
            </>
          )}
        </div>

        {segmento !== 'endpoints' && (
          <div className="grid gap-1">
            <Label>Color de la paleta</Label>
            <div className="flex flex-wrap gap-2">
              {TONOS.map((tono) => (
                <button key={tono} type="button" onClick={() => cambiar({ tono })} aria-pressed={borrador.tono === tono}
                  className={cn('rounded-md border border-border px-3 py-1 text-xs', CLASES_TONO[tono],
                    borrador.tono === tono && 'ring-2 ring-ring ring-offset-2 ring-offset-background font-bold')}>
                  {tono}
                </button>
              ))}
            </div>
          </div>
        )}

        {segmento === 'endpoints' && (
          <>
            <label className="grid gap-1">
              <Label>Descripción</Label>
              <Textarea rows={3} value={borrador.description ?? ''} onChange={(e) => cambiar({ description: e.target.value })} />
            </label>
            <EditorCampos fields={borrador.fields ?? []} onChange={(fields) => cambiar({ fields })} />
            <div className="grid gap-3 sm:grid-cols-2">
              {OPCIONES_COMPORTAMIENTO.map(({ clave, label, opciones }) => (
                <Opciones key={clave} label={label} value={borrador.comportamiento?.[clave] ?? ''} vacio="Ninguno"
                  opciones={opciones} onChange={(v) => cambiar({ comportamiento: { ...borrador.comportamiento, [clave]: v } })} />
              ))}
              <Texto label="Texto del botón" value={borrador.comportamiento?.textoBoton}
                onChange={(v) => cambiar({ comportamiento: { ...borrador.comportamiento, textoBoton: v } })} />
            </div>
          </>
        )}

        <DialogFooter className="gap-2">
          {existente && (
            <Button type="button" variant="outline" disabled={guardando} onClick={() => void admin.alternarEstado()}>
              {existente.estado === false ? 'Reactivar' : 'Desactivar'}
            </Button>
          )}
          <Button type="button" disabled={guardando} onClick={() => void admin.guardar()} className="gap-2">
            {guardando && <Loader2 className="h-4 w-4 animate-spin" />}
            {existente ? 'Guardar cambios' : 'Agregar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
