import type { EstadoSucursales } from '../hooks/useSucursales';
import SelectorSimple from '../cajas/SelectorSimple';
import { SIN_SUCURSAL, opcionesAsignacion, pendienteApertura } from './sucursalUtils';

/** Asigna cada punto de venta a una sucursal que tenga su bodega. Con turno abierto el backend no permite el cambio. */
export default function AsignacionPuntosVenta({ estado }: { estado: EstadoSucursales }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">Puntos de venta por sucursal</h3>
      {estado.puntosVenta.length === 0 ? <p className="text-sm text-muted-foreground">No hay puntos de venta creados. Use «Nuevo punto de venta» arriba para crear la primera caja.</p> : null}
      <div className="grid gap-3 md:grid-cols-2">
        {estado.puntosVenta.map((caja) => (
          <div key={caja.id} className="space-y-1">
            <SelectorSimple
              etiqueta={`${caja.nombre} · Bodega ${caja.bodega || '—'}${caja.turnoAbierto ? ' (turno abierto)' : ''}`}
              valor={caja.sucursalCodigo ?? SIN_SUCURSAL}
              opciones={opcionesAsignacion(estado.sucursales, caja)}
              onChange={(valor) => estado.pedirAsignacion(caja, valor)}
            />
            <p className="text-xs text-destructive">{pendienteApertura(estado.sucursales, caja)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
