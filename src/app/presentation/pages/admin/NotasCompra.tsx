/**
 * Pantalla "Notas crédito/débito de compras" (§12.3 punto 2): lista, importar XML (valida antes de registrar),
 * crear nota de ajuste a documento soporte y resumen por factura. Página delgada: hooks + vistas, sin HTTP.
 * El modal «Secuencias» parametriza prefijo, ancho y número de continuación de las notas crédito/débito.
 * Importar XML y la nota de ajuste se cargan de forma diferida (lazy) al abrirse (§12.2).
 * EN: Purchase credit/debit notes screen.
 *
 * Capas y carga:
 * - Cómo se carga la pantalla: lazy, por nombre de archivo (router/componentRegistry.ts); la ruta la define el backend. ImportarXmlNotaView y
 *   NotaAjusteView son lazy; NotasListaView y NotaDetalleView van en el mismo bloque que la página. Las vistas son internas (sin cambio de ruta).
 * - Componente → hook (hooks/compras/useNotasCompra.ts, useCatalogosDevolucion.ts, useComprasRealtime.ts) → service
 *   (services/compras/notaCompraService.ts, dianConfigService.ts) → cliente HTTP (services/api#apiFetch). Socket: eventos de ventana
 *   reenviados por realtime/dataRealtime.ts.
 * - Orden de peticiones: lista -> listarNotas. Detalle -> obtenerNota y DESPUÉS transicionesPermitidasNota (cascada); cuando la nota trae
 *   facturaProveedorId, DESPUÉS obtenerResumenFactura (cascada). Importar/Ajuste -> listarConceptos al abrir; validar, registrar y crear por acción.
 * - Recarga: filtros y paginación en servidor (debounce 300 ms); caché en stores/comprasCacheStore.ts, invalidada tras cada acción y por socket.
 *   Prefetch del detalle al pasar el cursor por una fila (TTL 30 s).
 */
import { VistaPantalla } from '@/app/presentation/components/compras/PestanaVista';
import { lazy, Suspense, useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useConceptosNotaActivos } from '@/app/hooks/compras/useCatalogosDevolucion';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { useSelectorDocumentoCompra } from '@/app/hooks/compras/useFacturaProveedor';
import { useDevolucionesParaNota } from '@/app/hooks/compras/useDevolucionesParaNota';
import { useImportarXmlNota, useNotaAjuste, useNotaCompra, useNotasCompra, useResumenFactura } from '@/app/hooks/compras/useNotasCompra';
import { EncabezadoPantalla, SkeletonFilas } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';
import { NotaDetalleView } from '@/app/presentation/components/compras/NotaDetalleView';
import { NotasListaView } from '@/app/presentation/components/compras/NotasListaView';

const ImportarXmlNotaView = lazy(() => import('@/app/presentation/components/compras/ImportarXmlNotaView'));
const NotaAjusteView = lazy(() => import('@/app/presentation/components/compras/NotaAjusteView'));
const SecuenciasNotaDialog = lazy(() => import('@/app/presentation/components/compras/SecuenciasNotaDialog'));

type Vista = { modo: 'lista' } | { modo: 'importar' } | { modo: 'ajuste' } | { modo: 'detalle'; id: string };

function Lista({ onAbrir, onImportar, onAjuste }: { onAbrir: (id: string) => void; onImportar: () => void; onAjuste: () => void }): React.ReactElement {
  const l = useNotasCompra();
  const [secuencias, setSecuencias] = useState(false);
  return (
    <>
      <EncabezadoPantalla
        ayuda={AYUDA_PANTALLAS.notasLista} titulo="Notas crédito y débito de compras" descripcion="Notas del proveedor (XML) y notas de ajuste a documento soporte."
        acciones={<><Button variant="outline" onClick={() => setSecuencias(true)}>Secuencias</Button><Button variant="outline" onClick={onAjuste}>Nota de ajuste</Button><Button onClick={onImportar}>Importar XML</Button></>}
      />
      {secuencias ? <Suspense fallback={null}><SecuenciasNotaDialog abierto={secuencias} onCerrar={() => setSecuencias(false)} /></Suspense> : null}
      <NotasListaView pagina={l.data} filtros={l.filtros} cargando={l.cargando} error={l.error?.message} onFiltro={l.cambiarFiltro} onPagina={l.irAPagina} onAbrir={onAbrir} onHover={l.prefetchDetalle} onReintentar={() => void l.recargar()} />
    </>
  );
}

function Detalle({ id, onVolver }: { id: string; onVolver: () => void }): React.ReactElement {
  const n = useNotaCompra(id);
  const r = useResumenFactura(n.nota?.facturaProveedorId ?? '');
  return (
    <>
      <EncabezadoPantalla titulo="Detalle de nota" descripcion="Acciones según el estado de la nota." acciones={<Button variant="outline" onClick={onVolver}>Volver a la lista</Button>} />
      <NotaDetalleView nota={n.nota} transiciones={n.transiciones} resumen={r.resumen} cargando={n.cargando} procesando={n.procesando} error={n.error?.message} errorAccion={n.errorAccion?.message} onEjecutar={(t) => void n.ejecutar(t)} onVerSoporte={() => void n.verSoporte()} />
    </>
  );
}

function Importar({ onCerrar, onAbrir }: { onCerrar: () => void; onAbrir: (id: string) => void }): React.ReactElement {
  const i = useImportarXmlNota();
  const { opciones: conceptos } = useConceptosNotaActivos('PROVEEDOR');
  const dev = useDevolucionesParaNota(i.form.devolucionCompraId);
  return (
    <>
      <EncabezadoPantalla titulo="Importar XML de nota" descripcion="Valide el documento antes de registrarlo." />
      <Suspense fallback={<SkeletonFilas />}>
        <ImportarXmlNotaView
          form={i.form} conceptos={conceptos}
          devolucion={{ opciones: dev.opciones, aviso: dev.aviso, cargando: dev.cargando, error: dev.error?.message }}
          validacion={i.validacion} resultado={i.resultado} error={i.error?.message} validando={i.validando} registrando={i.registrando}
          onCambiar={i.cambiar} onArchivo={(f) => void i.cargarArchivo(f)} onValidar={() => void i.validar()} onRegistrar={() => void i.registrar()}
          onCerrar={() => (i.resultado ? onAbrir(i.resultado.nota.id) : onCerrar())}
        />
      </Suspense>
    </>
  );
}

function Ajuste({ onCerrar, onAbrir }: { onCerrar: () => void; onAbrir: (id: string) => void }): React.ReactElement {
  const { opciones: conceptos, conceptos: catalogo } = useConceptosNotaActivos('EMPRESA');
  const a = useNotaAjuste(onAbrir, catalogo);
  const { cambiar } = a;
  const elegirOrden = useCallback((ordenCompraId: string) => cambiar('ordenCompraId', ordenCompraId), [cambiar]);
  const sel = useSelectorDocumentoCompra(elegirOrden);
  const dev = useDevolucionesParaNota(a.valores.devolucionCompraId);
  return (
    <>
      <EncabezadoPantalla titulo="Nota de ajuste a documento soporte" descripcion="Emitida por la empresa; referencia la orden de compra." />
      <Suspense fallback={<SkeletonFilas />}>
        <NotaAjusteView
          selector={{
            buscar: sel.buscar, onBuscar: sel.setBuscar, data: sel.data, cargando: sel.cargando, error: sel.error?.message,
            elegido: sel.elegido, abierto: sel.abierto, onAbrir: () => sel.setAbierto(true), onElegir: sel.elegir, onLimpiar: sel.limpiar,
          }}
          devolucion={{ opciones: dev.opciones, aviso: dev.aviso, cargando: dev.cargando, error: dev.error?.message }}
          modo={a.modo} lineas={a.lineas} cargandoLineas={a.cargandoLineas}
          lineasOrden={a.lineasOrden} entradas={a.entradas} onLinea={a.cambiarLinea} errorLineas={a.errorLineas} requiereSoporte={a.requiereSoporte} onSoporte={a.setSoporte}
          valores={a.valores} conceptos={conceptos} error={a.error?.message} guardando={a.guardando} onCambiar={a.cambiar} onCrear={() => void a.crear()} onCerrar={onCerrar} />
      </Suspense>
    </>
  );
}

function ContenidoNotasCompra(): React.ReactElement {
  useComprasRealtime();
  const [vista, setVista] = useState<Vista>({ modo: 'lista' });
  const abrir = (id: string): void => setVista({ modo: 'detalle', id });
  const lista = (): void => setVista({ modo: 'lista' });
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {vista.modo === 'lista' ? <Lista onAbrir={abrir} onImportar={() => setVista({ modo: 'importar' })} onAjuste={() => setVista({ modo: 'ajuste' })} /> : null}
      {vista.modo === 'detalle' ? <Detalle id={vista.id} onVolver={lista} /> : null}
      {vista.modo === 'importar' ? <Importar onCerrar={lista} onAbrir={abrir} /> : null}
      {vista.modo === 'ajuste' ? <Ajuste onCerrar={lista} onAbrir={abrir} /> : null}
    </div>
  );
}

/** Declara la vista de la pantalla antes de que su contenido pida APIs. */
export default function NotasCompra(): React.ReactElement {
  return <VistaPantalla componente="NotasCompra"><ContenidoNotasCompra /></VistaPantalla>;
}
