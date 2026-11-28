import React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { List, Pencil, Plus, Trash2 } from 'lucide-react';
import type { HttpMethod, FieldSpec, EndpointSpec, SeccionCatalogo } from './parametrizacionCatologTenantDatos';
import { claseTono, iconoDe } from './components/catalogo-tenant/estilosCatalogo';

/** Piezas de presentación de ParametrizacionCatologTenant; los colores llegan como tono de la paleta. */
export const METHOD_ICON: Record<HttpMethod, React.ReactNode> = {
  GET:    <List    className="h-3 w-3" />,
  POST:   <Plus    className="h-3 w-3" />,
  PUT:    <Pencil  className="h-3 w-3" />,
  PATCH:  <Pencil  className="h-3 w-3" />,
  DELETE: <Trash2  className="h-3 w-3" />,
};

/** Icono de una sección sobre el color de su tono. */
export function SeccionIcono({ seccion }: { seccion?: SeccionCatalogo }) {
  const Icono = iconoDe(seccion?.icono);
  return (
    <span className={cn('inline-flex shrink-0 rounded p-1', claseTono(seccion?.tono))}>
      <Icono className="h-3.5 w-3.5" />
    </span>
  );
}

export function MethodBadge({ method, tono, size = 'md' }: { method: HttpMethod; tono?: string; size?: 'sm' | 'md' }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded border border-border px-1.5 font-mono font-semibold',
      size === 'sm' ? 'text-[10px] py-0' : 'text-xs py-0.5',
      claseTono(tono),
    )}>
      {METHOD_ICON[method]}
      {method}
    </span>
  );
}

export function NavItem({ endpoint, tono, isActive, onClick }: {
  endpoint: EndpointSpec; tono?: string; isActive: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-2.5 px-3 py-2 rounded-lg text-left transition-colors',
        isActive ? 'bg-primary text-primary-foreground' : 'text-card-foreground hover:bg-accent hover:text-accent-foreground'
      )}
    >
      <span className="mt-0.5 shrink-0"><MethodBadge method={endpoint.method} tono={tono} size="sm" /></span>
      <span className={cn('text-sm leading-tight', isActive && 'font-medium')}>{endpoint.title}</span>
    </button>
  );
}

export function FieldRow({ field, children }: { field: FieldSpec; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-2 flex-wrap">
        <Label className="text-sm font-medium text-card-foreground">
          {field.label}
          {field.required && <span className="ml-1">*</span>}
        </Label>
        {field.pathParam && <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">path param</Badge>}
        {field.type === 'boolean' && <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">boolean</Badge>}
        {field.type === 'number'  && <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">number</Badge>}
        {field.type === 'id'      && <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">ObjectId</Badge>}
      </div>
      {children}
      {field.hint && <p className="text-xs text-muted-foreground leading-snug">{field.hint}</p>}
    </div>
  );
}
