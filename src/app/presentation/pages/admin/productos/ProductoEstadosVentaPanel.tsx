import { useEstadosVentaProducto } from '@/app/hooks/productos/useEstadosVentaProducto';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';

/** Presentacion de estados: las acciones y peticiones pertenecen al hook. */
export default function ProductoEstadosVentaPanel({ productoId, soloLectura, onActualizado }: {
  productoId: string; soloLectura: boolean; onActualizado: () => Promise<unknown>;
}) {
  const { datos, loading, guardando, error, cambiarRelacion, cambiarImagen, cambiarTodasImagenes } =
    useEstadosVentaProducto({ productoId, onActualizado });
  return <section className="space-y-3 rounded-md border p-3">
    <h3 className="text-sm font-medium">Estados de venta e imágenes</h3>
    <p className="text-xs text-muted-foreground">Los cambios de estado se guardan inmediatamente. Los registros inactivos no aparecen en el catálogo público.</p>
    {loading && <p role="status" className="text-sm">Cargando estados...</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {datos.relaciones.map(relacion => <label key={relacion.id} className="flex items-center justify-between gap-2 text-sm">
      Relación de venta activa
      <Switch aria-label="Estado de la relación de venta" checked={relacion.estado} disabled={soloLectura || guardando || loading}
        onCheckedChange={estado => void cambiarRelacion(estado)} />
    </label>)}
    <div className="max-h-48 space-y-2 overflow-y-auto">
      {datos.imagenes.map(imagen => <label key={imagen.id} className="flex items-center justify-between gap-2 text-sm">
        <span className="min-w-0 truncate" title={imagen.nombre}>{imagen.nombre}{imagen.principal ? ' (principal)' : ''}</span>
        <Switch aria-label={`Estado de imagen ${imagen.nombre}`} checked={imagen.estado} disabled={soloLectura || guardando || loading}
          onCheckedChange={estado => void cambiarImagen(imagen.id, estado)} />
      </label>)}
    </div>
    {!datos.imagenes.length && !loading && <p className="text-xs text-muted-foreground">No hay imágenes guardadas para este producto.</p>}
    {!soloLectura && <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" disabled={guardando || loading || !datos.imagenes.length} onClick={() => void cambiarTodasImagenes(true)}>Activar todas las imágenes</Button>
      <Button type="button" size="sm" variant="outline" disabled={guardando || loading || !datos.imagenes.length} onClick={() => void cambiarTodasImagenes(false)}>Desactivar todas las imágenes</Button>
    </div>}
  </section>;
}
