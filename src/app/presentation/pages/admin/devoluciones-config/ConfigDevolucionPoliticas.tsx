/** Políticas por proveedor o tipo de proveedor. Vista propia registrable con `component: 'ConfigDevolucionPoliticas'`. */
import { useCatalogoDevolucionCrud, useOpcionesProveedores } from '@/app/hooks/compras/useCatalogosDevolucion';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { CatalogoCrudView } from '@/app/presentation/components/compras/CatalogoCrudView';
import { CATALOGOS_DEVOLUCION, enriquecerPoliticas } from '@/app/services/compras/catalogosDevolucionService';

export default function ConfigDevolucionPoliticas(): React.ReactElement {
  useComprasRealtime();
  const d = CATALOGOS_DEVOLUCION.politicas;
  const crud = useCatalogoDevolucionCrud('politicas');
  const opciones = useOpcionesProveedores();
  return (
    <CatalogoCrudView
      titulo={d.titulo} descripcion={d.descripcion} columnas={d.columnas} campos={d.campos}
      filas={enriquecerPoliticas(crud.filas, opciones.proveedores, opciones.tipos)}
      opcionesProveedor={opciones.proveedores} opcionesTipoProveedor={opciones.tipos}
      cargando={crud.cargando || opciones.cargando} guardando={crud.guardando}
      error={(crud.error ?? crud.errorCarga ?? opciones.error)?.message} onGuardar={crud.guardar} onAlternarActivo={(f) => void crud.alternarActivo(f)}
      onReintentar={() => { void crud.recargar(); void opciones.recargar(); }}
    />
  );
}
