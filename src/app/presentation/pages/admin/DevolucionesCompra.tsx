/**
 * Pantalla "Devoluciones a proveedor" (§12.3 punto 1): lista, detalle con línea de tiempo, crear desde recepción.
 * Página delgada: orquesta hooks y vistas; sin HTTP ni reglas de negocio. Se resuelve por nombre de archivo desde la
 * ruta que siembra el backend (menú dinámico). Vistas internas por estado de UI (lista | detalle | crear).
 * EN: Supplier purchase returns screen.
 *
 * Capas y carga:
 * - Cómo se carga la pantalla: lazy, por nombre de archivo (router/componentRegistry.ts); las vistas lista, detalle y crear van en el mismo bloque (no son lazy).
 * - Componente → hook (hooks/compras/useDevolucionesCompra.ts, useCatalogosDevolucion.ts, useComprasRealtime.ts) → service
 *   (services/compras/devolucionCompraService.ts, catalogosDevolucionService.ts, services/inventarioService) → cliente HTTP (services/api#apiFetch).
 *   Socket: eventos de ventana reenviados por realtime/dataRealtime.ts.
 * - Orden de peticiones: lista -> listarDevoluciones. Detalle -> obtenerDevolucion (trae las transiciones). Crear -> en paralelo al montar:
 *   recepciones (inventarioService.listarComprobantesEntradaMovimientos), motivos y tipos activos; al elegir recepción, obtenerDisponibleRecepcion.
 * - Recarga: filtros y paginación en servidor (debounce 300 ms); caché en stores/comprasCacheStore.ts, invalidada tras cada acción y por socket.
 *   Prefetch del detalle al pasar el cursor por una fila.
 * - Edición de borrador e importación de nota crédito: NO EXISTEN en esta pantalla.
 */
import { VistaPantalla } from '@/app/presentation/components/compras/PestanaVista';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCatalogosDevolucion } from '@/app/hooks/compras/useCatalogosDevolucion';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { useCrearDevolucion, useDevolucionCompra, useDevolucionesCompra } from '@/app/hooks/compras/useDevolucionesCompra';
import { useEvidenciasDevolucion } from '@/app/hooks/compras/useEvidenciasDevolucion';
import { EncabezadoPantalla } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';
import { DevolucionCrearView } from '@/app/presentation/components/compras/DevolucionCrearView';
import { DevolucionDetalleView } from '@/app/presentation/components/compras/DevolucionDetalleView';
import { DevolucionesListaView } from '@/app/presentation/components/compras/DevolucionesListaView';

type Vista = { modo: 'lista' } | { modo: 'crear' } | { modo: 'detalle'; id: string };

function Lista({ onAbrir, onCrear }: { onAbrir: (id: string) => void; onCrear: () => void }): React.ReactElement {
  const l = useDevolucionesCompra();
  return (
    <>
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.devolucionesLista} titulo="Devoluciones a proveedor" descripcion="Devoluciones de mercancía comprada, con aprobación, despacho y nota crédito." acciones={<Button onClick={onCrear}>Nueva devolución</Button>} />
      <DevolucionesListaView
        pagina={l.data} filtros={l.filtros} cargando={l.cargando} refrescando={l.refrescando} error={l.error?.message}
        onFiltro={l.cambiarFiltro} onPagina={l.irAPagina} onAbrir={onAbrir} onHover={l.prefetchDetalle} onReintentar={() => void l.recargar()}
      />
    </>
  );
}

function Detalle({ id, onVolver }: { id: string; onVolver: () => void }): React.ReactElement {
  const d = useDevolucionCompra(id);
  const ev = useEvidenciasDevolucion(id, d.devolucion?.evidencias.length ?? 0);
  return (
    <>
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.devolucionDetalle} titulo="Detalle de devolución" descripcion="Acciones disponibles según el estado y su rol." acciones={<Button variant="outline" onClick={onVolver}>Volver a la lista</Button>} />
      <DevolucionDetalleView
        devolucion={d.devolucion} transiciones={d.transiciones} cargando={d.cargando} procesando={d.procesando}
        error={d.error?.message} errorAccion={d.errorAccion?.message} avisoAccion={d.avisoAccion} mensajeExito={d.mensajeExito}
        onEjecutar={(t, comentario) => void d.ejecutar(t, { comentario })} onReintentar={() => void d.recargar()}
        evidencias={{
          procesando: ev.procesando, error: ev.error?.message, mensaje: ev.mensaje,
          onAdjuntar: (f) => void ev.adjuntar(f), onVer: (eid) => void ev.ver(eid), onQuitar: (eid) => void ev.quitar(eid),
        }}
      />
    </>
  );
}

function Crear({ onCreada, onCancelar }: { onCreada: (id: string) => void; onCancelar: () => void }): React.ReactElement {
  const catalogos = useCatalogosDevolucion();
  const c = useCrearDevolucion(onCreada, catalogos.tipos);
  return (
    <>
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.devolucionCrear} titulo="Nueva devolución" descripcion="Elija la recepción y las cantidades a devolver. Se crea en borrador." />
      <DevolucionCrearView
        recepciones={c.recepciones} tipos={catalogos.tipos} motivos={catalogos.motivos} disponible={c.disponible} cargandoDisponible={c.cargandoDisponible}
        valores={c.valores} subtotalTexto={c.totales.subtotalTexto} errores={c.errores} guardando={c.guardando}
        onRecepcion={c.elegirRecepcion} onTipo={c.setTipoDevolucionId} onMotivo={c.setMotivoId} onObservacion={c.setObservacion}
        onCantidad={c.cambiarCantidad} onCrear={() => void c.crear()} onCancelar={onCancelar}
      />
    </>
  );
}

function ContenidoDevolucionesCompra(): React.ReactElement {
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

/** Declara la vista de la pantalla antes de que su contenido pida APIs. */
export default function DevolucionesCompra(): React.ReactElement {
  return <VistaPantalla componente="DevolucionesCompra"><ContenidoDevolucionesCompra /></VistaPantalla>;
}
