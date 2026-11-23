import React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Briefcase, Building2, Globe, Layers, List, Lock, Network, Pencil, Plus, Route, Shield, Trash2, Users } from 'lucide-react';
import { HttpMethod, EndpointSection, FieldSpec, EndpointSpec, METHOD_STYLE } from './parametrizacionCatologTenantDatos';

/** Tipos, utilidades y piezas auxiliares de ParametrizacionCatologTenant, separados del componente. */
export const METHOD_ICON: Record<HttpMethod, React.ReactNode> = {
  GET:    <List    className="h-3 w-3" />,
  POST:   <Plus    className="h-3 w-3" />,
  PUT:    <Pencil  className="h-3 w-3" />,
  PATCH:  <Pencil  className="h-3 w-3" />,
  DELETE: <Trash2  className="h-3 w-3" />,
};

export const SECTION_ICON: Record<EndpointSection, React.ReactNode> = {
  'catalogos':       <Layers    className="h-4 w-4" />,
  'nvl-global':      <Network   className="h-4 w-4" />,
  'nvl-corporativo': <Building2 className="h-4 w-4" />,
  'roles':           <Users     className="h-4 w-4" />,
  'catalogo-corp':   <Briefcase className="h-4 w-4" />,
  'reglas':          <Shield    className="h-4 w-4" />,
  'rutas':           <Route     className="h-4 w-4" />,
  'dominios':        <Globe     className="h-4 w-4" />,
  'governance':      <Lock      className="h-4 w-4" />,
};

// ─────────────────────────────────────────────────────────────────
// SUBCOMPONENTE: Badge HTTP
// ─────────────────────────────────────────────────────────────────
export function MethodBadge({ method, size = 'md' }: { method: HttpMethod; size?: 'sm' | 'md' }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded border px-1.5 font-mono font-semibold',
      size === 'sm' ? 'text-[10px] py-0' : 'text-xs py-0.5',
      METHOD_STYLE[method]
    )}>
      {METHOD_ICON[method]}
      {method}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────
// SUBCOMPONENTE: Item del sidebar
// ─────────────────────────────────────────────────────────────────
export function NavItem({ endpoint, isActive, onClick }: {
  endpoint: EndpointSpec; isActive: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-2.5 px-3 py-2 rounded-lg text-left transition-colors',
        isActive ? 'bg-destructive/10 text-destructive ring-1 ring-destructive/20' : 'hover:bg-muted text-foreground'
      )}
    >
      <span className="mt-0.5 shrink-0"><MethodBadge method={endpoint.method} size="sm" /></span>
      <span className={cn('text-sm leading-tight', isActive && 'font-medium')}>{endpoint.title}</span>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────
// SUBCOMPONENTE: Fila de campo
// ─────────────────────────────────────────────────────────────────
export function FieldRow({ field, renderField }: {
  field: FieldSpec; value: string; onChange: (v: string) => void;
  renderField: () => React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-2 flex-wrap">
        <Label className="text-sm font-medium text-foreground">
          {field.label}
          {field.required && <span className="text-destructive ml-1">*</span>}
        </Label>
        {field.pathParam && <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">path param</Badge>}
        {field.type === 'boolean' && <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 text-muted-foreground">boolean</Badge>}
        {field.type === 'number'  && <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 text-muted-foreground">number</Badge>}
        {field.type === 'id'      && <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 text-info">ObjectId</Badge>}
      </div>
      {renderField()}
      {field.hint && <p className="text-xs text-muted-foreground leading-snug">{field.hint}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────
