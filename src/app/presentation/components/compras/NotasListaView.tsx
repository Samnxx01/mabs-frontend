/**
 * Vista de la lista de notas crédito/débito (filtros en servidor + tabla + paginador). Sin lógica (§12.1).
 * Reutiliza `admin/DataTable`; el backend no entrega total, por eso pagina con `hayMas`.
 * EN: Notes list view.
 */
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/app/presentation/components/admin/DataTable';
import type { NotaFiltros, NotaVista, PaginaNotas } from '@/app/services/compras/notaCompraService';
import { BannerError, EstadoBadge, SkeletonFilas } from './CompraUi';

interface Props {
  pagina?: PaginaNotas;
  filtros: NotaFiltros;
  cargando: boolean;
  error?: string | null;
  onFiltro: (campo: keyof NotaFiltros, valor: string) => void;
  onPagina: (p: number) => void;
  onAbrir: (id: string) => void;
  onHover: (id: string) => void;
  onReintentar: () => void;
}

export function NotasListaView({ pagina, filtros, cargando, error, onFiltro, onPagina, onAbrir, onHover, onReintentar }: Props): React.ReactElement {
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" aria-label="Naturaleza" value={filtros.naturaleza ?? ''} onChange={(e) => onFiltro('naturaleza', e.target.value)}>
          <option value="">Crédito y débito</option><option value="CREDITO">Crédito</option><option value="DEBITO">Débito</option>
        </select>
        <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" aria-label="Emisor" value={filtros.emisor ?? ''} onChange={(e) => onFiltro('emisor', e.target.value)}>
          <option value="">Cualquier emisor</option><option value="PROVEEDOR">Proveedor (XML)</option><option value="EMPRESA">Empresa (ajuste)</option>
        </select>
        <Input placeholder="Concepto (código)" value={filtros.conceptoCodigo ?? ''} onChange={(e) => onFiltro('conceptoCodigo', e.target.value.toUpperCase())} />
        <Input type="date" aria-label="Desde" value={filtros.desde ?? ''} onChange={(e) => onFiltro('desde', e.target.value)} />
        <Input type="date" aria-label="Hasta" value={filtros.hasta ?? ''} onChange={(e) => onFiltro('hasta', e.target.value)} />
      </div>
      <BannerError mensaje={error} onReintentar={onReintentar} />
      {cargando ? <SkeletonFilas /> : (
        <DataTable
          minWidth="0"
          minHeight="0"
          columns={[
            { field: 'numero', headerName: 'Número', render: (n: NotaVista) => <span className="font-medium">{n.numero}</span> },
            { field: 'naturaleza', headerName: 'Naturaleza', render: (n: NotaVista) => (n.naturaleza === 'CREDITO' ? 'Crédito' : 'Débito') },
            { field: 'conceptoCodigo', headerName: 'Concepto' },
            { field: 'emisor', headerName: 'Emisor' },
            { field: 'estadoCodigo', headerName: 'Estado', render: (n: NotaVista) => <EstadoBadge codigo={n.estadoCodigo} /> },
            { field: 'fechaTexto', headerName: 'Fecha' },
            { field: 'totalTexto', headerName: 'Total', align: 'right' },
            { field: 'acciones', headerName: '', align: 'right', render: (n: NotaVista) => <Button size="sm" variant="outline" onClick={() => onAbrir(n.id)}>Abrir</Button> },
          ]}
          data={pagina?.items ?? []}
          emptyMessage="No hay notas con esos filtros."
          onRowHover={onHover}
          pagination={pagina ? { page: pagina.page, pageSize: pagina.limit, hayMas: pagina.hayMas, pageSizeOptions: [pagina.limit], onPageChange: onPagina } : undefined}
          hideFooter={!pagina}
        />
      )}
    </div>
  );
}
