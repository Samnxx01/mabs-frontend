import React from 'react';
import { Eye, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useConsultaTenant } from '@/app/hooks/gobernanza/useConsultaTenant';

type Props<T> = {
  /** Texto del botón que abre el modal. */
  boton: string;
  titulo: string;
  descripcion: string;
  /** Tenants SuperAdmin que el actor puede consultar. */
  tenants: Array<{ id: string; label: string }>;
  /** Tenant elegido en el formulario de la página. */
  tenantSugerido: string;
  consultar: (tenantId: string) => Promise<T>;
  /** Presentación de lo consultado. */
  children: (datos: T, tenantId: string) => React.ReactNode;
};

/** Botón y modal de solo lectura con lo que tiene guardado un tenant SuperAdmin. */
export function ConsultaTenantDialog<T>({ boton, titulo, descripcion, tenants, tenantSugerido, consultar, children }: Props<T>): React.ReactElement {
  const sugerido = tenants.some((tenant) => tenant.id === tenantSugerido) ? tenantSugerido : '';
  const { abierto, cambiarApertura, tenantId, elegirTenant, datos, cargando, error } = useConsultaTenant(sugerido, consultar);

  return (
    <Dialog open={abierto} onOpenChange={cambiarApertura}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="w-full shrink-0 justify-center sm:w-auto">
          <Eye className="mr-2 h-4 w-4" aria-hidden />
          {boton}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border-border bg-card text-foreground">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        <div className="min-w-0">
          <Label htmlFor="consulta-tenant-sa">Tenant SuperAdmin</Label>
          <select
            id="consulta-tenant-sa"
            value={tenantId}
            onChange={(evento) => void elegirTenant(evento.target.value)}
            className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="">Selecciona un tenant</option>
            {tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.label}</option>)}
          </select>
        </div>
        <div aria-live="polite" className="min-w-0">
          {cargando ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Cargando…</p>
          ) : null}
          {error ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
              <p className="min-w-0 break-words">{error}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void elegirTenant(tenantId)}>Reintentar</Button>
            </div>
          ) : null}
          {datos !== null ? children(datos, tenantId) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
