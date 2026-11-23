import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, Link as LinkIcon, Loader2, Megaphone, Pencil, Power, Trash2 } from 'lucide-react';
import { GovernedButton, PUBLICIDAD_ACTION_IDS } from '@/app/presentation/actions';
import { colorResueltoDeToken } from '@/app/utils/paletaSemanticaTokens';
import { etiquetaDeToken, stripHtml, getPublicidadId } from '../../hooks/publicidadPanelTipos';
import type { PublicidadPanelEstado } from '@/app/presentation/pages/admin/hooks/usePublicidadPanel';

type Props = Pick<PublicidadPanelEstado, 'etiquetaDeTipo' | 'activeCount' | 'editarRegistro' | 'handleEliminar' | 'handleToggleEstado' | 'data' | 'loading' | 'submitting' | 'updatingId' | 'setPreviewTarget' | 'setHomePreviewAbierto' | 'eliminandoId'>;

/** Sección de Publicidad (PublicidadListadoCard); solo pinta con el estado que le entrega `usePublicidadPanel`. */
export function PublicidadListadoCard({ etiquetaDeTipo, activeCount, editarRegistro, handleEliminar, handleToggleEstado, data, loading, submitting, updatingId, setPreviewTarget, setHomePreviewAbierto, eliminandoId }: Props) {
  return (
      <Card className="overflow-hidden border-border/70 shadow-sm">
        <CardHeader className="flex-row items-start justify-between space-y-0 border-b p-5">
          <div className="space-y-1">
            <CardTitle className="text-base">Publicidades actuales</CardTitle>
            <CardDescription>
              {data.length} registros encontrados, {activeCount} activos
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <GovernedButton
              actionId={PUBLICIDAD_ACTION_IDS.PREVIEW_SECTION}
              id="btn-vista-previa-home"
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setHomePreviewAbierto(true)}
              title="Ver como queda la seccion en la pagina de inicio"
            >
              <Eye className="h-4 w-4" />
              Vista previa home
            </GovernedButton>
            <Badge variant="secondary" className="rounded-md">
              {activeCount} activas
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando publicidades...
            </div>
          ) : data.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center gap-2 px-6 text-center">
              <div className="rounded-full bg-muted p-3 text-muted-foreground">
                <Megaphone className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-foreground">No hay publicidades registradas</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Agrega la primera desde el formulario lateral.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data.map((pub, idx) => {
                const id = getPublicidadId(pub);
                const isActive = pub.estado === true;
                return (
                  <article key={id || `${pub.tittle || 'publicidad'}-${idx}`} className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        {pub.etiqueta ? (
                          <p className="truncate text-xs font-semibold uppercase tracking-wide text-primary">
                            {pub.etiqueta}
                          </p>
                        ) : null}
                        <h2 className="truncate text-sm font-semibold text-foreground">
                          {stripHtml(pub.tittle) || 'Sin titulo'}
                        </h2>
                        {pub.subtittle ? (
                          <p className="text-sm text-muted-foreground">{stripHtml(pub.subtittle)}</p>
                        ) : null}
                      </div>

                      <Badge variant={isActive ? 'default' : 'outline'} className="shrink-0 rounded-md">
                        {isActive ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </div>

                    {stripHtml(pub.body) ? (
                      <p className="text-sm leading-6 text-muted-foreground">{stripHtml(pub.body)}</p>
                    ) : null}

                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge variant="outline" className="rounded-md">
                        {etiquetaDeTipo(pub.presentacion)}
                      </Badge>
                      <Badge variant="secondary" className="rounded-md">
                        Orden: {pub.prioridad ?? 0}
                      </Badge>
                      <Badge variant="outline" className="rounded-md">
                        {pub.seccionPath ? `Ruta: ${pub.seccionPath}` : 'Modal de inicio'}
                      </Badge>
                      <Badge variant="outline" className="rounded-md">
                        {pub.scope?.tipo || 'GENERAL'}
                      </Badge>
                      {pub.scope?.tenantGlobal ? (
                        <Badge variant="secondary" className="rounded-md">
                          Global: {pub.scope.tenantGlobal.razon_social || pub.scope.tenantGlobal.titulo || pub.scope.tenantGlobal.nombre || pub.scope.tenantGlobal.iud || pub.scope.tenantGlobal._id}
                        </Badge>
                      ) : null}
                      {pub.scope?.tenantCorporativo ? (
                        <Badge variant="secondary" className="rounded-md">
                          Corp: {pub.scope.tenantCorporativo.razon_social || pub.scope.tenantCorporativo.titulo || pub.scope.tenantCorporativo.nombre || pub.scope.tenantCorporativo.iud || pub.scope.tenantCorporativo._id}
                        </Badge>
                      ) : null}
                      {pub.scope?.rutasPaths?.length ? (
                        <Badge variant="secondary" className="rounded-md">
                          {pub.scope.rutasPaths.length} rutas
                        </Badge>
                      ) : null}
                    </div>

                    {/* Trazabilidad de color: qué paleta gobierna el contenido y qué colores usa */}
                    {(pub.tokensColor?.length || pub.trazabilidadColor?.personalizados?.length) ? (
                      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border/60 bg-muted/30 p-2 text-xs">
                        <span className="font-medium text-muted-foreground">
                          Paleta {pub.trazabilidadColor?.paletaTipo === 'RUTA'
                            ? `de ruta${typeof pub.trazabilidadColor?.paletaRuta === 'object' && pub.trazabilidadColor?.paletaRuta?.nombre
                              ? `: ${pub.trazabilidadColor.paletaRuta.nombre}`
                              : ''}`
                            : 'global'}
                        </span>

                        {pub.tokensColor?.map((token) => (
                          <Badge key={token} variant="outline" className="gap-1 rounded-md font-normal">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full border border-border"
                              style={{ backgroundColor: colorResueltoDeToken(token) }}
                            />
                            {etiquetaDeToken(token)}
                          </Badge>
                        ))}

                        {pub.trazabilidadColor?.personalizados?.map((color) => (
                          <Badge
                            key={color.valor}
                            variant={color.tokenEquivalente ? 'outline' : 'secondary'}
                            className="gap-1 rounded-md font-normal"
                            title={color.tokenEquivalente
                              ? `Color fijo que coincide con ${etiquetaDeToken(color.tokenEquivalente)} de la paleta`
                              : 'Color fijo fuera de la paleta: no cambia si cambia la paleta'}
                          >
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full border border-border"
                              style={{ backgroundColor: color.valor }}
                            />
                            {color.valor}
                            {color.tokenEquivalente ? ` = ${etiquetaDeToken(color.tokenEquivalente)}` : ' (fuera de paleta)'}
                          </Badge>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      {(pub.buttonText || pub.buttonLink) ? (
                        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                          <LinkIcon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {pub.buttonText || 'Boton'}
                            {pub.buttonLink ? ` - ${pub.buttonLink}` : ''}
                          </span>
                        </div>
                      ) : <span />}

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <GovernedButton
                          actionId={PUBLICIDAD_ACTION_IDS.PREVIEW_RECORD}
                          id={`btn-vista-previa-${id}`}
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setPreviewTarget({ etiqueta: pub.etiqueta || '' })}
                          disabled={!pub.etiqueta}
                          title={pub.etiqueta ? 'Ver vista previa' : 'El registro no tiene etiqueta'}
                          className="w-full sm:w-auto"
                        >
                          <Eye className="h-4 w-4" />
                          Vista previa
                        </GovernedButton>

                        <GovernedButton
                          actionId={PUBLICIDAD_ACTION_IDS.UPDATE_RECORD}
                          id={`btn-editar-${id}`}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => editarRegistro(pub)}
                          disabled={!id || submitting}
                          title="Editar este registro"
                          className="w-full sm:w-auto"
                        >
                          <Pencil className="h-4 w-4" />
                          Editar
                        </GovernedButton>

                        <GovernedButton
                          actionId={PUBLICIDAD_ACTION_IDS.TOGGLE_RECORD}
                          id={`btn-estado-${id}`}
                          type="button"
                          variant={isActive ? 'outline' : 'default'}
                          size="sm"
                          onClick={() => void handleToggleEstado(pub)}
                          disabled={!id || updatingId === id}
                          title={isActive ? 'Desactivar este registro' : 'Activar este registro'}
                          className="w-full sm:w-auto"
                        >
                          {updatingId === id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Power className="h-4 w-4" />
                          )}
                          {isActive ? 'Desactivar' : 'Activar'}
                        </GovernedButton>

                        <GovernedButton
                          actionId={PUBLICIDAD_ACTION_IDS.DELETE_RECORD}
                          id={`btn-eliminar-${id}`}
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleEliminar(pub)}
                          disabled={!id || eliminandoId === id}
                          title="Eliminar este registro"
                          className="w-full text-destructive hover:text-destructive sm:w-auto"
                        >
                          {eliminandoId === id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                          Eliminar
                        </GovernedButton>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
  );
}
