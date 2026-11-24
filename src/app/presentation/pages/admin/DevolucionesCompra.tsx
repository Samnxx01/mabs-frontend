/**
 * Pantalla "Devoluciones a proveedor" (§12.3 punto 1): lista, detalle con línea de tiempo, crear desde recepción.
 * Página delgada: orquesta hooks y vistas; sin HTTP ni reglas de negocio. Se resuelve por nombre de archivo desde la
 * ruta que siembra el backend (menú dinámico). Vistas internas por estado de UI (lista | detalle | crear).
 * EN: Supplier purchase returns screen.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCatalogosDevolucion } from '@/app/hooks/compras/useCatalogosDevolucion';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { useCrearDevolucion, useDevolucionCompra, useDevolucionesCompra } from '@/app/hooks/compras/useDevolucionesCompra';
import { EncabezadoPantalla } from '@/app/presentation/components/compras/CompraUi';
import { DevolucionCrearView } from '@/app/presentation/components/compras/DevolucionCrearView';
import { DevolucionDetalleView } from '@/app/presentation/components/compras/DevolucionDetalleView';
import { DevolucionesListaView } from '@/app/presentation/components/compras/DevolucionesListaView';

type Vista = { modo: 'lista' } | { modo: 'crear' } | { modo: 'detalle'; id: string };

function Lista({ onAbrir, onCrear }: { onAbrir: (id: string) => void; onCrear: () => void }): React.ReactElement {
  const l = useDevolucionesCompra();
  return (
    <>
      <EncabezadoPantalla titulo="Devoluciones a proveedor" descripcion="Devoluciones de mercancía comprada, con aprobación, despacho y nota crédito." acciones={<Button onClick={onCrear}>Nueva devolución</Button>} />
      <DevolucionesListaView
        pagina={l.data} filtros={l.filtros} cargando={l.cargando} refrescando={l.refrescando} error={l.error?.message}
        onFiltro={l.cambiarFiltro} onPagina={l.irAPagina} onAbrir={onAbrir} onHover={l.prefetchDetalle} onReintentar={() => void l.recargar()}
      />
    </>
  );
}

function Detalle({ id, onVolver }: { id: string; onVolver: () => void }): React.ReactElement {
  const d = useDevolucionCompra(id);
  return (
    <>
      <EncabezadoPantalla titulo="Detalle de devolución" descripcion="Acciones disponibles según el estado y su rol." acciones={<Button variant="outline" onClick={onVolver}>Volver a la lista</Button>} />
      <DevolucionDetalleView
        devolucion={d.devolucion} transiciones={d.transiciones} cargando={d.cargando} procesando={d.procesando}
        error={d.error?.message} errorAccion={d.errorAccion?.message} mensajeExito={d.mensajeExito}
        onEjecutar={(t, comentario) => void d.ejecutar(t, { comentario })} onReintentar={() => void d.recargar()}
      />
    </>
  );
}

function Crear({ onCreada, onCancelar }: { onCreada: (id: string) => void; onCancelar: () => void }): React.ReactElement {
  const c = useCrearDevolucion(onCreada);
  const catalogos = useCatalogosDevolucion();
  return (
    <>
      <EncabezadoPantalla titulo="Nueva devolución" descripcion="Elija la recepción y las cantidades a devolver. Se crea en borrador." />
      <DevolucionCrearView
        recepciones={c.recepciones} tipos={catalogos.tipos} motivos={catalogos.motivos} disponible={c.disponible} cargandoDisponible={c.cargandoDisponible}
        valores={c.valores} subtotalTexto={c.totales.subtotalTexto} errores={c.errores} guardando={c.guardando}
        onRecepcion={c.elegirRecepcion} onTipo={c.setTipoDevolucionId} onMotivo={c.setMotivoId} onObservacion={c.setObservacion}
        onCantidad={c.cambiarCantidad} onCrear={() => void c.crear()} onCancelar={onCancelar}
      />
    </>
  );
}

export default function DevolucionesCompra(): React.ReactElement {
  useComprasRealtime();
  const [vista, setVista] = useState<Vista>({ modo: 'lista' });
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {vista.modo === 'lista' ? <Lista onAbrir={(id) => setVista({ modo: 'detalle', id })} onCrear={() => setVista({ modo: 'crear' })} /> : null}
      {vista.modo === 'detalle' ? <Detalle id={vista.id} onVolver={() => setVista({ modo: 'lista' })} /> : null}
      {vista.modo === 'crear' ? <Crear onCreada={(id) => setVista({ modo: 'detalle', id })} onCancelar={() => setVista({ modo: 'lista' })} /> : null}
    </div>
  );
}
