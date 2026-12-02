/**
 * Vista de la lista de devoluciones (filtros + tabla + paginador). Sin lógica: todo llega por props (§12.1).
 * Reutiliza `admin/DataTable` (tabla + paginación real) en vez de armar su propia tabla (§0).
 * El prefetch del detalle se emite al pasar el mouse por una fila (§12.2).
 * EN: Returns list view (filters, table, paginator).
 */
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/app/presentation/components/admin/DataTable';
import type { DevolucionFiltros, DevolucionVista, PaginaDevoluciones } from '@/app/services/compras/devolucionCompraService';
import { BannerError, EstadoBadge, SkeletonFilas } from './CompraUi';

interface Props {
  pagina?: PaginaDevoluciones;
  filtros: DevolucionFiltros;
  cargando: boolean;
  refrescando: boolean;
  error?: string | null;
  onFiltro: (campo: keyof DevolucionFiltros, valor: string) => void;
  onPagina: (p: number) => void;
  onAbrir: (id: string) => void;
  onHover: (id: string) => void;
  onReintentar: () => void;
}

export function DevolucionesListaView({ pagina, filtros, cargando, refrescando, error, onFiltro, onPagina, onAbrir, onHover, onReintentar }: Props): React.ReactElement {
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input placeholder="Número" value={filtros.numero ?? ''} onChange={(e) => onFiltro('numero', e.target.value)} />
        <Input placeholder="Estado (código)" value={filtros.estadoCodigo ?? ''} onChange={(e) => onFiltro('estadoCodigo', e.target.value.toUpperCase())} />
        <Input type="date" aria-label="Desde" value={filtros.desde ?? ''} onChange={(e) => onFiltro('desde', e.target.value)} />
        <Input type="date" aria-label="Hasta" value={filtros.hasta ?? ''} onChange={(e) => onFiltro('hasta', e.target.value)} />
      </div>
      <BannerError mensaje={error} onReintentar={onReintentar} />
      {cargando ? <SkeletonFilas /> : (
        <div className={refrescando ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
          <DataTable
            minWidth="0"
            minHeight="0"
            columns={[
              { field: 'numero', headerName: 'Número', render: (d: DevolucionVista) => <span className="font-medium">{d.numero}</span> },
              { field: 'estadoCodigo', headerName: 'Estado', render: (d: DevolucionVista) => <EstadoBadge codigo={d.estadoCodigo} /> },
              { field: 'creadaTexto', headerName: 'Fecha' },
              { field: 'bodegaSalida', headerName: 'Bodega' },
              { field: 'totalTexto', headerName: 'Total', align: 'right' },
              { field: 'acciones', headerName: '', align: 'right', render: (d: DevolucionVista) => <Button size="sm" variant="outline" onClick={() => onAbrir(d.id)}>Abrir</Button> },
            ]}
            data={pagina?.items ?? []}
            emptyMessage="No hay devoluciones con esos filtros."
            onRowHover={onHover}
            pagination={pagina ? { page: pagina.page, pageSize: pagina.limit, total: pagina.total, pageSizeOptions: [pagina.limit], onPageChange: onPagina } : undefined}
            hideFooter={!pagina}
          />
        </div>
      )}
    </div>
  );
}
