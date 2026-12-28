/**
 * Piezas de presentación compartidas del módulo de compras (§12.1 componentes sin lógica, §12.2 skeletons).
 * Solo props y markup: sin HTTP, sin reglas de negocio.
 * La paginación y las tablas viven en `admin/DataTable` (reutilizado, ver REUTILIZACION.md).
 * EN: Shared presentational pieces: skeleton, banners, status badge, form fields.
 */
import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';
import type { AyudaPantalla } from './ayudaPantallas';
import type { ReactNode } from 'react';
import { useToastError } from '@/app/hooks/compras/useToastError';
import { Silueta } from '@/app/presentation/components/common/Precarga';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Marcador de carga con forma de filas (en vez de un spinner de pantalla completa). */
export function SkeletonFilas({ filas = 5 }: { filas?: number }): React.ReactElement {
  return (
    <div className="space-y-2" role="status" aria-label="Cargando">
      {Array.from({ length: filas }, (_, i) => <Silueta key={i} className="h-9" />)}
    </div>
  );
}

/** Aviso de error: recuadro en pantalla y toast con el mismo mensaje. */
export function BannerError({ mensaje, onReintentar }: { mensaje?: string | null; onReintentar?: () => void }): React.ReactElement | null {
  useToastError(mensaje);
  if (!mensaje) return null;
  return (
    <Alert variant="destructive" className="flex items-center justify-between gap-3" role="alert">
      <span>{mensaje}</span>
      {onReintentar ? <Button size="sm" variant="outline" onClick={onReintentar}>Reintentar</Button> : null}
    </Alert>
  );
}

/** Aviso informativo o de éxito. */
export function BannerInfo({ mensaje, tipo = 'success' }: { mensaje?: string | null; tipo?: 'success' | 'info' | 'warning' }): React.ReactElement | null {
  if (!mensaje) return null;
  return <Alert variant={tipo} role="status">{mensaje}</Alert>;
}

/** Lista de mensajes de validación (errores o advertencias). */
export function ListaMensajes({ mensajes, tipo = 'destructive' }: { mensajes: string[]; tipo?: 'destructive' | 'warning' }): React.ReactElement | null {
  if (!mensajes.length) return null;
  return (
    <Alert variant={tipo}>
      <ul className="list-disc space-y-1 pl-5">{mensajes.map((m, i) => <li key={`${i}-${m}`}>{m}</li>)}</ul>
    </Alert>
  );
}

/** Insignia del código de estado del documento. */
export function EstadoBadge({ codigo }: { codigo: string }): React.ReactElement {
  return <Badge variant="secondary">{codigo || '—'}</Badge>;
}

/** Encabezado de pantalla. */
export function EncabezadoPantalla({ titulo, descripcion, acciones, ayuda }: { titulo: string; descripcion: string; acciones?: ReactNode; ayuda?: AyudaPantalla }): React.ReactElement {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{titulo}</h1>
        <p className="text-sm text-muted-foreground">{descripcion}</p>
      </div>
      {acciones || ayuda ? <div className="flex gap-2">{ayuda ? <ModuleHelpButton {...ayuda} /> : null}{acciones}</div> : null}
    </div>
  );
}

/** Campo de formulario con etiqueta. */
export function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: ReactNode }): React.ReactElement {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{etiqueta}</span>
      {children}
      {ayuda ? <span className="text-xs text-muted-foreground">{ayuda}</span> : null}
    </label>
  );
}

/** Entrada de texto/numérica/fecha con etiqueta. */
export function CampoInput({ etiqueta, valor, onCambio, tipo = 'text', ayuda, placeholder, deshabilitado }: { etiqueta: string; valor: string | number; onCambio: (v: string) => void; tipo?: string; ayuda?: string; placeholder?: string; deshabilitado?: boolean }): React.ReactElement {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda}>
      <Input type={tipo} value={valor} placeholder={placeholder} disabled={deshabilitado} onChange={(e) => onCambio(e.target.value)} />
    </Campo>
  );
}

/** Select nativo con etiqueta. */
export function CampoSelect({ etiqueta, valor, opciones, onCambio, vacio = 'Seleccione...', deshabilitado }: { etiqueta: string; valor: string; opciones: Array<{ valor: string; etiqueta: string }>; onCambio: (v: string) => void; vacio?: string; deshabilitado?: boolean }): React.ReactElement {
  return (
    <Campo etiqueta={etiqueta}>
      <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={valor} disabled={deshabilitado} onChange={(e) => onCambio(e.target.value)}>
        <option value="">{vacio}</option>
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
      </select>
    </Campo>
  );
}

/** Casilla con etiqueta. */
export function CampoCheck({ etiqueta, valor, onCambio, deshabilitado }: { etiqueta: string; valor: boolean; onCambio: (v: boolean) => void; deshabilitado?: boolean }): React.ReactElement {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={valor} disabled={deshabilitado} onChange={(e) => onCambio(e.target.checked)} />
      <span>{etiqueta}</span>
    </label>
  );
}
