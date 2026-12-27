/**
 * Une un catálogo de devolución (hook + descriptor) con la vista genérica `CatalogoCrudView`. Lo usan los componentes
 * de cada pestaña.
 */
import { useCargarPredeterminadosCompras, useCatalogoDevolucionCrud } from '@/app/hooks/compras/useCatalogosDevolucion';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { useRolesAprobadores } from '@/app/hooks/compras/useRolesAprobadores';
import { CATALOGOS_DEVOLUCION, type RecursoCatalogo } from '@/app/services/compras/catalogosDevolucionService';
import { CatalogoCrudView } from './CatalogoCrudView';

export function CatalogoDevolucionContenedor({ recurso }: { recurso: RecursoCatalogo }): React.ReactElement {
  useComprasRealtime();
  const d = CATALOGOS_DEVOLUCION[recurso];
  const crud = useCatalogoDevolucionCrud(recurso);
  const pred = useCargarPredeterminadosCompras();
  // Las transiciones eligen origen/destino entre los estados (misma caché que la pestaña Estados).
  const estados = useCatalogoDevolucionCrud('estados');
  const opcionesEstado = estados.filas.map((e) => ({ valor: e.id, etiqueta: String(e.datos.codigo ?? e.datos.nombre ?? e.id) }));
  // Los roles solo se piden en los catálogos que editan niveles de aprobación.
  const roles = useRolesAprobadores(d.campos.some((c) => c.tipo === 'nivelesAprobacion'));
  return (
    <CatalogoCrudView
      titulo={d.titulo} descripcion={d.descripcion} columnas={d.columnas} campos={d.campos} filas={crud.filas}
      opcionesEstado={opcionesEstado} opcionesRol={roles.roles} cargandoRoles={roles.cargando} errorRoles={roles.error?.message} cargando={crud.cargando} guardando={crud.guardando}
      error={(crud.error ?? crud.errorCarga ?? pred.errorPredeterminados)?.message} onGuardar={crud.guardar} onAlternarActivo={(f) => void crud.alternarActivo(f)}
      onReintentar={() => void crud.recargar()}
      onCargarPredeterminados={() => void pred.cargarPredeterminados()} cargandoPredeterminados={pred.cargandoPredeterminados}
      mensajePredeterminados={pred.mensajePredeterminados}
    />
  );
}
