import React from 'react';
import { Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { claveSubaccion } from '../hooks/useSubaccionesPermisos';
import type { EstadoSubaccion, MetodoHttp, SubaccionApi } from '../types/subacciones.types';

/** Color del verbo HTTP para reconocerlo de un vistazo. */
const COLOR_METODO: Record<MetodoHttp, string> = {
  GET: 'bg-emerald-100 text-emerald-800',
  POST: 'bg-blue-100 text-blue-800',
  PUT: 'bg-amber-100 text-amber-800',
  PATCH: 'bg-amber-100 text-amber-800',
  DELETE: 'bg-red-100 text-red-800',
};

/** Texto y estilo de la insignia de cada estado. */
const ETIQUETA_ESTADO: Record<EstadoSubaccion, { texto: string; variante: 'outline' | 'destructive' | 'secondary' }> = {
  HEREDADA: { texto: 'Sin bloqueo adicional', variante: 'outline' },
  BLOQUEADA: { texto: 'Bloqueada', variante: 'destructive' },
  SIN_ACCION_EN_ROL: { texto: 'Sin acción en el rol', variante: 'secondary' },
};

interface Props {
  /** Nombre del formulario (o el título de la sección de APIs sin formulario). */
  titulo: string;
  /** Detalle bajo el título: path de la vista y componente. */
  descripcion?: string;
  apis: SubaccionApi[];
  /** Clave (`VERBO path`) de la API que se está guardando, o `null`. */
  guardando: string | null;
  onAlternar: (api: SubaccionApi) => void;
}

/**
 * Tarjeta de un formulario con las APIs (sub-acciones) que consume y un interruptor por API:
 * encendido = permitida (se hereda el permiso actual), apagado = bloqueada para el rol elegido.
 * Una API sin la acción del verbo en el rol no se puede cambiar aquí: el motor ya la deniega.
 */
export function SubaccionesFormularioCard({ titulo, descripcion, apis, guardando, onAlternar }: Props): React.ReactElement {
  const bloqueadas = apis.filter((a) => a.estado === 'BLOQUEADA').length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">{titulo}</CardTitle>
          <Badge variant={bloqueadas ? 'destructive' : 'outline'}>
            {bloqueadas ? `${bloqueadas} bloqueada(s) de ${apis.length}` : `${apis.length} API(s)`}
          </Badge>
        </div>
        {descripcion ? <CardDescription>{descripcion}</CardDescription> : null}
      </CardHeader>
      <CardContent className="divide-y p-0">
        {apis.map((api) => {
          const clave = claveSubaccion(api);
          const estado = ETIQUETA_ESTADO[api.estado];
          const enCurso = guardando === clave;
          return (
            <div key={clave} className="flex flex-wrap items-center gap-3 px-6 py-3">
              <span className={`w-16 shrink-0 rounded px-2 py-0.5 text-center text-xs font-semibold ${COLOR_METODO[api.method]}`}>
                {api.method}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-sm" title={api.path}>{api.path}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {api.etiqueta ? `${api.etiqueta} · ` : ''}{api.totalConsumos} consumo(s)
                  {api.motivo ? ` · Motivo: ${api.motivo}` : ''}
                </p>
                {api.relaciones ? <div className="space-y-1 text-xs">
                  <p>Techo: {api.relaciones.techo.replaceAll('_', ' ')}</p>
                  {api.relaciones.herencias.length ? api.relaciones.herencias.map(h => <p key={h.origen + h.id} className="break-all">{h.origen}: {h.id}{h.usuarioId ? ' ? Usuario: ' + h.usuarioId : ' ? Tenant'}</p>) : <p>Sin herencia relacionada para esta vista y accion.</p>}
                </div> : null}
              </div>
              <Badge variant={estado.variante}>{estado.texto}</Badge>
              {enCurso ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <Switch
                checked={api.estado === 'HEREDADA'}
                disabled={api.estado === 'SIN_ACCION_EN_ROL' || guardando !== null}
                onCheckedChange={() => onAlternar(api)}
                aria-label={`${api.estado === 'BLOQUEADA' ? 'Permitir' : 'Bloquear'} ${api.method} ${api.path}`}
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
