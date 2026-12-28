/**
 * Pantalla "Conceptos de nota de compra" (§9.3 y §12.3 punto 4): catálogo que parametriza el comportamiento de cada
 * nota crédito/débito (inventario, costo, contabilidad, aprobación). Los conceptos no se eliminan: se desactivan.
 * Reutiliza la vista genérica de catálogos; página delgada sin HTTP.
 * EN: Purchase-note concepts screen.
 *
 * Capas y carga:
 * - Cómo se carga la pantalla: lazy, por nombre de archivo (router/componentRegistry.ts); CatalogoCrudView va en el mismo bloque.
 * - Componente → hook (hooks/compras/useCatalogosDevolucion.ts#useCatalogoCrud con FUENTES_CONCEPTOS) → service
 *   (services/compras/notaCompraService.ts) → cliente HTTP (services/api#apiFetch). La página además importa del service las
 *   constantes de columnas y campos. Socket: useComprasRealtime.
 * - Orden de peticiones: al montar, listarConceptos; guardar, activar/desactivar y «Cargar predeterminados» (semilla de devolución
 *   y DESPUÉS semilla de conceptos, useCargarPredeterminadosCompras) por acción del usuario.
 * - Recarga: caché catalogos:conceptos-nota:lista (TTL 10 min), invalidada tras guardar/activar y por socket. Activar es optimista.
 *   Sin paginación.
 */
import { VistaPantalla } from '@/app/presentation/components/compras/PestanaVista';
import { FUENTES_CONCEPTOS, useCargarPredeterminadosCompras, useCatalogoCrud } from '@/app/hooks/compras/useCatalogosDevolucion';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { CatalogoCrudView } from '@/app/presentation/components/compras/CatalogoCrudView';
import { EncabezadoPantalla } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';
import { CAMPOS_CONCEPTO_NOTA, COLUMNAS_CONCEPTO_NOTA } from '@/app/services/compras/notaCompraService';

function ContenidoConceptosNotaCompra(): React.ReactElement {
  useComprasRealtime();
  const crud = useCatalogoCrud(FUENTES_CONCEPTOS);
  const pred = useCargarPredeterminadosCompras();
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.conceptosNota} titulo="Conceptos de nota de compra" descripcion="Definen qué efecto tiene cada nota sobre inventario, costo, contabilidad y aprobación." />
      <CatalogoCrudView
        titulo="Conceptos" descripcion="Un concepto en uso no se elimina; se desactiva." columnas={COLUMNAS_CONCEPTO_NOTA} campos={CAMPOS_CONCEPTO_NOTA}
        filas={crud.filas} cargando={crud.cargando} guardando={crud.guardando} error={(crud.error ?? crud.errorCarga ?? pred.errorPredeterminados)?.message}
        onGuardar={crud.guardar} onAlternarActivo={(f) => void crud.alternarActivo(f)} onReintentar={() => void crud.recargar()}
        onCargarPredeterminados={() => void pred.cargarPredeterminados()} cargandoPredeterminados={pred.cargandoPredeterminados} mensajePredeterminados={pred.mensajePredeterminados}
      />
    </div>
  );
}

/** Declara la vista de la pantalla antes de que su contenido pida APIs. */
export default function ConceptosNotaCompra(): React.ReactElement {
  return <VistaPantalla componente="ConceptosNotaCompra"><ContenidoConceptosNotaCompra /></VistaPantalla>;
}
