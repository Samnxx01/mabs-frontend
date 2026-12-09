import { Button } from '@/components/ui/button';
import { useRecuperacionesAlta } from '@/app/hooks/acceso/useRecuperacionesAlta';
import type { EstadoRecuperacionAlta } from '@/app/types/acceso/recuperacionAltas';

/** Presenta tareas y delega al hook; no contiene transporte ni reglas de autorizacion/reenvio. */
export function RecuperacionAltasPanel() {
  const ctx = useRecuperacionesAlta();
  if (!ctx.permitido) return null;
  return <section className="space-y-3 rounded-md border p-4" aria-label="Recuperacion de altas">
    <Button variant="outline" onClick={() => ctx.setAbierto(!ctx.abierto)} aria-expanded={ctx.abierto}>Recuperación de altas</Button>
    {ctx.abierto && <>
      <p className="text-sm text-muted-foreground">Seguimiento reservado al administrador raíz. Hasta 50 tareas por página. No repitas el registro de la cuenta.</p>
      <div className="flex flex-wrap gap-3">
        <label>Estado <select value={ctx.estado} onChange={event => ctx.setEstado(event.target.value as EstadoRecuperacionAlta | '')}>
          <option value="">Pendientes y revisión</option>
          {(['pendiente', 'procesando', 'completado', 'obsoleto', 'revision', 'agotado'] as const).map(estado => <option key={estado} value={estado}>{estado}</option>)}
        </select></label>
        <Button variant="outline" disabled={ctx.cargando} onClick={() => { void ctx.refrescar(); }}>Actualizar</Button>
      </div>
      {ctx.error && <p role="alert">{ctx.error}</p>}
      {ctx.mensajeConciliacion && <p role="status">{ctx.mensajeConciliacion}</p>}
      {ctx.cargando && <p role="status">Consultando tareas…</p>}
      <ul className="space-y-2">{ctx.tareas.map(tarea => <li key={tarea.id} className="rounded border p-3 text-sm">
        <p className="break-all">{tarea.tipo} · {tarea.estado} · {tarea.intentos} intentos · {tarea.id}</p>
        {tarea.motivo && <p>{tarea.motivo}</p>}
        {tarea.reintentable && <Button size="sm" disabled={Boolean(ctx.reintentando)} onClick={() => { void ctx.reintentar(tarea.id); }}>Reintentar paso</Button>}
        {tarea.conciliable && <Button size="sm" variant="outline" disabled={Boolean(ctx.reintentando)} onClick={() => { void ctx.conciliar(tarea.id); }}>Conciliar con proveedor</Button>}
        {tarea.estado === 'revision' && !tarea.reintentable && <p>Requiere revisión administrativa; el envío incierto debe conciliarse con el proveedor.</p>}
      </li>)}</ul>
      <div className="flex gap-3">
        {ctx.hayAnterior && <Button variant="outline" onClick={ctx.inicio}>Volver al inicio</Button>}
        {ctx.siguiente && <Button variant="outline" disabled={ctx.cargando} onClick={ctx.avanzar}>Siguiente página</Button>}
      </div>
      {!ctx.cargando && !ctx.error && ctx.tareas.length === 0 && <p>No hay tareas en este filtro.</p>}
    </>}
  </section>;
}
