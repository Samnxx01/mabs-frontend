/**
 * Pantalla "Conceptos de facturación": servicios que el tenant puede facturar. No se eliminan: se inactivan.
 * Página delgada: hooks/facturacion/useConceptosFacturacion → services/facturacion/conceptoFacturacionService.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/app/presentation/components/admin/DataTable';
import { BannerError, BannerInfo, CampoInput, CampoSelect, EncabezadoPantalla, SkeletonFilas } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';
import { VistaPantalla } from '@/app/presentation/components/compras/PestanaVista';
import ConceptoFormulario from '@/app/presentation/components/facturacion/ConceptoFormulario';
import { useConceptosFacturacion, type FiltroEstadoConcepto } from '@/app/hooks/facturacion/useConceptosFacturacion';
import { etiquetaTratamientoIva } from '@/app/utils/facturacionServicios';
import type { ConceptoFacturacion } from '@/app/types/facturacionServicios';

const ESTADOS = [{ valor: 'activos', etiqueta: 'Activos' }, { valor: 'inactivos', etiqueta: 'Inactivos' }];

function ContenidoConceptosFacturacion(): React.ReactElement {
  const c = useConceptosFacturacion();
  // undefined = cerrado, null = creando, concepto = editando.
  const [editando, setEditando] = useState<ConceptoFacturacion | null | undefined>(undefined);
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <EncabezadoPantalla
        ayuda={AYUDA_PANTALLAS.conceptosFacturacion} titulo="Conceptos de facturación"
        descripcion="Servicios que se pueden facturar electrónicamente. Un concepto no se elimina; se inactiva."
        acciones={(
          <>
            <Button variant="outline" onClick={() => { void c.cargarIniciales(); }} disabled={c.ocupado}>Cargar conceptos iniciales</Button>
            <Button onClick={() => setEditando(null)} disabled={editando !== undefined}>Nuevo</Button>
          </>
        )}
      />
      <div className="grid gap-3 md:grid-cols-2">
        <CampoInput etiqueta="Buscar" placeholder="Código o nombre" valor={c.busqueda} onCambio={c.setBusqueda} />
        <CampoSelect etiqueta="Estado" vacio="Todos" valor={c.estado} opciones={ESTADOS} onCambio={(v) => c.setEstado(v as FiltroEstadoConcepto)} />
      </div>
      <BannerError mensaje={c.errorAccion} />
      <BannerError mensaje={c.errorCarga} onReintentar={c.lista.recargar} />
      <BannerInfo mensaje={c.mensaje} />
      {editando !== undefined ? (
        <ConceptoFormulario key={editando?.id ?? 'nuevo'} concepto={editando} guardando={c.ocupado} onGuardar={c.guardar} onCerrar={() => setEditando(undefined)} />
      ) : null}
      {c.lista.cargando && c.lista.filas.length === 0 ? <SkeletonFilas /> : (
        <DataTable
          minHeight="0"
          data={c.lista.filas}
          emptyMessage="No hay conceptos con estos filtros."
          getRowClassName={(f) => (f.activo ? '' : 'opacity-60')}
          pagination={{
            page: c.lista.pagina,
            pageSize: c.lista.controles.tamanoPagina,
            total: c.lista.total,
            pageSizeOptions: [50, 100, 200],
            onPageChange: c.lista.setPagina,
            onPageSizeChange: c.lista.controles.onTamanoChange,
          }}
          columns={[
            { field: 'codigo', headerName: 'Código' },
            { field: 'nombre', headerName: 'Nombre' },
            { field: 'tratamientoIva', headerName: 'IVA', render: (f: ConceptoFacturacion) => etiquetaTratamientoIva(f.tratamientoIva) },
            { field: 'precioReferencia', headerName: 'Precio de referencia', align: 'right', render: (f: ConceptoFacturacion) => f.precioReferencia?.toLocaleString('es-CO') ?? '—' },
            { field: 'activo', headerName: 'Estado', render: (f: ConceptoFacturacion) => (f.activo ? 'Activo' : 'Inactivo') },
            {
              field: 'acciones',
              headerName: '',
              align: 'right',
              render: (f: ConceptoFacturacion) => (
                <span className="space-x-2">
                  <Button size="sm" variant="outline" onClick={() => setEditando(f)}>Editar</Button>
                  <Button size="sm" variant="secondary" disabled={c.ocupado} onClick={() => { void c.alternarEstado(f); }}>{f.activo ? 'Inactivar' : 'Activar'}</Button>
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

/** Declara la vista de la pantalla antes de que su contenido pida APIs. */
export default function ConceptosFacturacion(): React.ReactElement {
  return <VistaPantalla componente="ConceptosFacturacion"><ContenidoConceptosFacturacion /></VistaPantalla>;
}
