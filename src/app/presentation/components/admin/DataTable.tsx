import React from 'react';
// Importamos los componentes de tabla de Shadcn
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/components/ui/table';

// Lucide icons
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

import type { DataTableProps } from '@/types/components';

// Constantes de estilo (traducidas a Tailwind si es posible)
const BORDER_COLOR = "border-border";
const HEADER_BG_COLOR = "bg-muted/50";
const ROW_HOVER_COLOR = "hover:bg-primary/5"; // Sustituye '#FBF4EB'

interface DataTableColumn {
    field: string;
    headerName: string;
    minWidth?: number;
    flex?: number;
    align?: 'left' | 'center' | 'right';
    render?: (row: any) => React.ReactNode;
    valueGetter?: (value: any) => React.ReactNode;
}

interface DataTableRow {
    id: string ;
    [key: string]: any;
}

/** Paginación real (controlada por quien usa la tabla). Sin esta prop el footer conserva su aspecto anterior. */
export interface DataTablePagination {
    /** Página actual, desde 1. */
    page: number;
    pageSize: number;
    /** Total de filas (no solo las de la página). */
    total: number;
    pageSizeOptions?: number[];
    onPageChange: (page: number) => void;
    onPageSizeChange?: (pageSize: number) => void;
}

interface ExtendedDataTableProps extends Omit<DataTableProps, 'columns'> {
    pagination?: DataTablePagination;
    emptyMessage?: React.ReactNode;
    rows?: DataTableRow[];
    columns: DataTableColumn[];
    minWidth?: string;
    minHeight?: string;
}

// Nota: Este componente ya no se comportará como un DataGrid avanzado (sin sorting, filtering, etc.) 
// sino como una tabla HTML estilizada por Shadcn.

export const DataTable = ({ 
    data = [], 
    columns = [], 
    loading = false, 
    onEdit, 
    onDelete,
    pagination,
    emptyMessage,
    ...props 
}: ExtendedDataTableProps): React.ReactElement => {
    
    // Para compatibilidad con props legacy
    const rows = (props as any).rows || data;
    const tableColumns = (props as any).columns || columns;

    // Función para renderizar el contenido de una celda
    const renderCellContent = (row: DataTableRow, column: DataTableColumn): React.ReactNode => {
        // 1. Si la columna tiene una función de renderizado (como las acciones, estado, etc.)
        if (column.render) {
            // Pasamos la fila completa (incluyendo ID)
            return column.render(row);
        }

        // 2. Si la columna tiene un valueGetter (para formatear datos, como la fecha)
        if (column.valueGetter) {
            return column.valueGetter(row[column.field]);
        }

        // 3. Renderizado de campo simple
        return row[column.field];
    };

    // Nota: La paginación real necesitaría lógica de estado (currentPage, totalPages, etc.)
    // Aquí solo se simula la estructura visual del footer.

    const MIN_WIDTH = (props as any).minWidth || '900px';
    const MIN_HEIGHT = (props as any).minHeight || '200px';

    if (loading) {
        return (
            <div className="w-full bg-card rounded-lg border border-border shadow-sm p-8 text-center" style={{ minHeight: MIN_HEIGHT }}>
                <p className="text-muted-foreground">Cargando...</p>
            </div>
        );
    }

    return (
        // Contenedor principal - Reemplaza Box con sus estilos
        <div
            className="w-full bg-card rounded-lg overflow-hidden border border-border shadow-sm"
            style={{ minHeight: MIN_HEIGHT }}
        >
            {/* Contenedor de la tabla interna con minWidth para el scroll horizontal */}
            <div className="overflow-x-auto">
                <Table style={{ minWidth: MIN_WIDTH }}>

                    {/* Cabecera de la Tabla */}
                    <TableHeader className={`sticky top-0 z-10 ${HEADER_BG_COLOR}`}>
                        <TableRow className="border-b border-border">
                            {tableColumns.map((column: DataTableColumn) => (
                                <TableHead
                                    key={column.field}
                                    className={`
                                        text-xs uppercase text-muted-foreground font-semibold 
                                        h-10 
                                        ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                                    `}
                                    style={{
                                        minWidth: column.minWidth ? `${column.minWidth}px` : 'auto',
                                        flex: column.flex || 'none'
                                    }}
                                >
                                    {column.headerName}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>

                    {/* Cuerpo de la Tabla */}
                    <TableBody>
                        {rows.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={tableColumns.length} className="h-24 text-center text-muted-foreground">
                                    {emptyMessage ?? 'No se encontraron datos.'}
                                </TableCell>
                            </TableRow>
                        ) : (
                            rows.map((row: DataTableRow) => (
                                <TableRow
                                    key={row.id}
                                    className={ROW_HOVER_COLOR} // Hover de la fila
                                >
                                    {tableColumns.map((column: DataTableColumn) => (
                                        <TableCell
                                            key={column.field}
                                            className={`
                                                py-3 px-4 text-sm font-normal text-foreground whitespace-nowrap
                                                ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                                            `}
                                        >
                                            {/* Renderizamos el contenido basado en la lógica de la columna */}
                                            {renderCellContent(row, column)}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {pagination ? (() => {
                const totalPaginas = Math.max(1, Math.ceil(pagination.total / pagination.pageSize));
                const desde = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
                const hasta = Math.min(pagination.total, pagination.page * pagination.pageSize);
                return (
                    <div className={`flex flex-wrap justify-end items-center gap-2 min-h-[56px] border-t ${BORDER_COLOR} ${HEADER_BG_COLOR} px-4 py-2`}>
                        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                            <label htmlFor="datatable-page-size" className="hidden sm:block">Filas por página:</label>
                            <select
                                id="datatable-page-size"
                                className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                value={pagination.pageSize}
                                onChange={(e) => pagination.onPageSizeChange?.(Number(e.target.value))}
                                disabled={!pagination.onPageSizeChange}
                            >
                                {(pagination.pageSizeOptions ?? [5, 10, 25, 50]).map((opcion) => (
                                    <option key={opcion} value={opcion}>{opcion}</option>
                                ))}
                            </select>
                            <p className="ml-2">{desde}-{hasta} de {pagination.total}</p>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted"
                                aria-label="Página anterior" disabled={pagination.page <= 1}
                                onClick={() => pagination.onPageChange(pagination.page - 1)}>
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="text-xs">Página {Math.min(pagination.page, totalPaginas)} de {totalPaginas}</span>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted"
                                aria-label="Página siguiente" disabled={pagination.page >= totalPaginas}
                                onClick={() => pagination.onPageChange(pagination.page + 1)}>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                );
            })() : (
            /* Footer de Paginación (Simulado para replicar el estilo de MUI) */
            <div className={`flex justify-end items-center h-14 min-h-[56px] border-t ${BORDER_COLOR} ${HEADER_BG_COLOR} px-4 py-2`}>
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <p className="hidden sm:block">Filas por página: 10</p>
                    <p className="ml-4">1-{rows.length} de {rows.length}</p>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted">
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted">
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
            )}
        </div>
    );
};

export default DataTable;