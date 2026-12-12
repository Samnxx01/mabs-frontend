import React from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { textoCelda } from '@/app/utils/filasRespuesta';
import { useTablaRespuesta } from './hooks/useTablaRespuesta';

export default function EndpointResponseTable({ response }: { response: unknown }): React.ReactElement {
  const { page, setPage, pageSize, setPageSize, rows, columns, pages, visible } = useTablaRespuesta(response);

  if (!rows.length) {
    return <pre className="max-h-[420px] overflow-auto rounded-lg bg-button p-4 font-mono text-xs text-foreground whitespace-pre-wrap break-words">{JSON.stringify(response, null, 2)}</pre>;
  }

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">{rows.length} registro(s)</p>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Filas</span>
          <Select value={String(pageSize)} onValueChange={(value) => setPageSize(Number(value))}>
            <SelectTrigger className="h-8 w-20"><SelectValue /></SelectTrigger>
            <SelectContent>{[5, 10, 20, 50].map((size) => <SelectItem key={size} value={String(size)}>{size}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="w-full overflow-x-auto rounded-lg border border-border bg-card">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-muted text-foreground">
            <tr>{columns.map((column) => <th key={column} className="whitespace-nowrap px-3 py-2 font-semibold">{column}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((row, index) => (
              <tr key={String(row.iud || row._id || index)} className="hover:bg-muted/50">
                {columns.map((column) => <td key={column} className="max-w-72 px-3 py-2 align-top text-foreground"><span className="block max-h-20 overflow-auto break-words">{textoCelda(row[column])}</span></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-sm text-muted-foreground">Página {page} de {pages}</span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Anterior</Button>
          <Button type="button" variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Siguiente</Button>
        </div>
      </div>
    </div>
  );
}
