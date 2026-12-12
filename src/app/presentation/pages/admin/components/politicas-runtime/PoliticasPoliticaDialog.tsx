import { Loader2, Play, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { TIPO_ACCION, esPoliticaBypassLike } from '../../hooks/politicasRuntimePanelTipos';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';
import { useVistaPoliticaDialog } from './hooks/useVistaPoliticaDialog';

/** Sección de políticas runtime (PoliticasPoliticaDialog); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasPoliticaDialog({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement {
  const { scopeResumenSa, scopeResumenTg, scopeResumenTc, scopeResumenUsuarios, apisDominiosCatalogo, apisDominiosSeleccionados, bypassDominiosSeleccionados, bypassAlcancesOpciones, motorEventoPlaceholder, etiquetaMotorEvento, seleccionarMotorEvento, abrirScopeParam, rutasCatalogo, rutaSeleccionada, rutasFiltradas, accionesVisibles, onReferenciaChange, toggleApisDominio, marcarTodosApisDominios, limpiarApisDominios, toggleAccion, seleccionarRuta, simular, guardar, simulando, guardando, codigo, tipo, setTipo, efecto, setEfecto, dominio, scopeSaIds, scopeTgIds, scopeTcIds, scopeUsuarioIds, motorEvento, apisDominiosIds, accionIds, recursoRutaId, recursoFormulario, setRecursoFormulario, filtroRuta, setFiltroRuta, filtroAccion, setFiltroAccion, decision, formOpen } = estado;
  const { tiposActivos, efectosActivos, referenciasActivas, abrirCatalogoBypass, cambiarApertura, gruposMotorEvento, alPulsarTeclaEvento, accionesElegidas, mensajeSinAcciones, resultadoDecision, opcionesMotorEvento, esNueva } = useVistaPoliticaDialog(estado);
  return (
      <Dialog
        open={formOpen}
        onOpenChange={cambiarApertura}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{esNueva ? 'Nueva política runtime' : 'Editar política runtime'}</DialogTitle>
            <DialogDescription>
              Guarda políticas acotadas al scope tenant (SA / TG / TC) del JWT y evalúa sin modificar datos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Button type="button" variant="outline" className="w-full" onClick={abrirCatalogoBypass}>Parametrizar catálogo de bypass</Button>
          </div>
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger>
                <SelectValue placeholder="Tipo de política" />
              </SelectTrigger>
              <SelectContent>
                {tiposActivos.map((item) => (
                  <SelectItem key={item.valor} value={item.valor}>
                    {item.label ? `${item.label} (${item.valor})` : item.valor}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Efecto</Label>
            <Select value={efecto} onValueChange={setEfecto}>
              <SelectTrigger>
                <SelectValue placeholder="Efecto" />
              </SelectTrigger>
              <SelectContent>
                {efectosActivos.map((item) => (
                  <SelectItem key={item.valor} value={item.valor}>
                    {item.label ? `${item.label} (${item.valor})` : item.valor}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Referencia</Label>
            <Select value={dominio || ''} onValueChange={onReferenciaChange}>
              <SelectTrigger>
                <SelectValue placeholder="Referencia (catálogo)" />
              </SelectTrigger>
              <SelectContent className="z-[200] max-h-72">
                {referenciasActivas.length === 0 ? (
                  <SelectItem value="__sin_referencias__" disabled>
                    Sin referencias — créalas en Tipos y efectos → Referencia
                  </SelectItem>
                ) : null}
                {referenciasActivas.map((item) => (
                  <SelectItem key={item.valor} value={item.valor}>
                    {item.label ? `${item.label} (${item.valor})` : item.valor}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              Dominio de negocio. Se envía en <code className="rounded bg-muted px-1 text-xs">dominio</code> y{' '}
              <code className="rounded bg-muted px-1 text-xs">condiciones.referencia</code>.
              Catálogo: Tipos y efectos → Referencia.
            </p>
          </div>
          <div className="space-y-2 md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Dominio (apisdominios)</Label>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[10px]"
                  onClick={marcarTodosApisDominios}
                  disabled={!apisDominiosCatalogo.length}
                >
                  Todos
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[10px]"
                  onClick={limpiarApisDominios}
                  disabled={!apisDominiosIds.length}
                >
                  Ninguno
                </Button>
              </div>
            </div>
            <ScrollArea className="h-32 rounded-md border p-2">
              <div className="space-y-2">
                {apisDominiosCatalogo.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    Sin apisdominios — configura en Catálogos
                  </p>
                ) : null}
                {apisDominiosCatalogo.map((item) => (
                  <label key={item.id} className="flex cursor-pointer items-start gap-2 text-xs">
                    <Checkbox
                      checked={apisDominiosIds.includes(item.id)}
                      onCheckedChange={(checked) => toggleApisDominio(item.id, checked === true)}
                    />
                    <span>
                      {item.etiquetas ? `${item.etiquetas} · ` : ''}{item.dominio || item.id}
                    </span>
                  </label>
                ))}
              </div>
            </ScrollArea>
            {apisDominiosIds.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {apisDominiosSeleccionados.map((item) => (
                  <Badge key={item.id} variant="secondary" className="gap-1 pr-1">
                    <span>{item.etiquetas || item.dominio || item.id}</span>
                    <button
                      type="button"
                      className="rounded-full p-0.5 hover:bg-muted"
                      aria-label="Quitar dominio"
                      onClick={() => toggleApisDominio(item.id, false)}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-destructive">
                Obligatorio para guardar. Vincula la política al dominio API del tenant (JWT).
              </p>
            )}
            {bypassDominiosSeleccionados.length > 0 ? (
              <p className="text-[11px] text-muted-foreground">
                Bypass dominios: {bypassDominiosSeleccionados.join(', ')}
              </p>
            ) : null}
          </div>
          <div className="space-y-2 md:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Alcance tenant (scope)</Label>
              <Button type="button" size="sm" variant="outline" onClick={abrirScopeParam}>
                Parametrizar alcance
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Selecciona tenants SA / TG / TC y, opcionalmente, usuarios concretos. Los arrays se guardan en{' '}
              <code className="rounded bg-muted px-1 text-xs">condiciones.metadata</code> y el primer ID canónico en{' '}
              <code className="rounded bg-muted px-1 text-xs">scope</code>.
            </p>
            <div className="rounded-md border bg-muted/20 p-3 text-xs space-y-2">
              <p>
                <span className="font-medium">SA ({scopeSaIds.length}):</span>{' '}
                {scopeResumenSa.length ? scopeResumenSa.join(' · ') : '—'}
              </p>
              <p>
                <span className="font-medium">TG ({scopeTgIds.length}):</span>{' '}
                {scopeResumenTg.length ? scopeResumenTg.join(' · ') : '—'}
              </p>
              <p>
                <span className="font-medium">TC ({scopeTcIds.length}):</span>{' '}
                {scopeResumenTc.length ? scopeResumenTc.join(' · ') : '—'}
              </p>
              <p>
                <span className="font-medium">Usuarios ({scopeUsuarioIds.length}):</span>{' '}
                {scopeResumenUsuarios.length ? scopeResumenUsuarios.join(' · ') : 'Todos en tenants marcados'}
              </p>
            </div>
          </div>
          {esPoliticaBypassLike(tipo, codigo) ? (
            <div className="space-y-3 rounded-md border border-warning/30 bg-warning/5 p-3 md:col-span-3">
              <p className="text-xs font-medium text-foreground">Bypass dinamico por motor evento y JWT</p>
              <div className="space-y-1">
                <Label className="text-xs">Motor evento (por etiqueta)</Label>
                <Select
                  value={motorEvento || undefined}
                  onValueChange={seleccionarMotorEvento}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={motorEventoPlaceholder}>
                      {motorEvento ? etiquetaMotorEvento(motorEvento) : null}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="z-[200] max-h-72">
                    {opcionesMotorEvento.map((item) => (
                      <SelectItem key={item.nombre} value={item.nombre}>
                        [{item.pipeline}] {item.etiqueta}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  Elige un evento de la lista (ej. «Referidos y membresía»), no el título del pipeline.
                  También puedes pulsar una tarjeta de abajo. Se guarda el nombre en <code>metadata.motorEvento</code>.
                </p>
                {motorEvento ? (
                  <p className="text-[11px] text-foreground">
                    Seleccionado: <span className="font-mono">{motorEvento}</span>
                    {' · '}
                    {etiquetaMotorEvento(motorEvento)}
                  </p>
                ) : null}
              </div>
              {bypassAlcancesOpciones.length ? (
                <div className="space-y-3">
                  {gruposMotorEvento.map((pipeline) => (
                    <div key={pipeline.nombre} className="space-y-2">
                      <p className="text-[11px] font-medium">{pipeline.label}</p>
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {pipeline.eventos.map((item) => (
                          <li
                            key={item.nombre}
                            role="button"
                            tabIndex={0}
                            className={cn(
                              'rounded border border-border/60 bg-background/60 p-2 text-[11px] cursor-pointer transition-colors hover:border-primary/50 hover:bg-primary/5',
                              item.activo && 'border-primary bg-primary/10 ring-1 ring-primary/30',
                            )}
                            onClick={() => seleccionarMotorEvento(item.nombre)}
                            onKeyDown={(e) => alPulsarTeclaEvento(e, item.nombre)}
                          >
                            <span className="font-mono font-medium">{item.nombre}</span>
                            <span className="text-muted-foreground"> — {item.etiqueta}</span>
                            {item.activo ? (
                              <span className="ml-1 text-primary">· seleccionado</span>
                            ) : null}
                            {item.descripcion ? (
                              <p className="mt-1 text-muted-foreground">{item.descripcion}</p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Catálogo de motor eventos no disponible. Créalos en «Tipos y efectos» → Motor evento.
                </p>
              )}
            </div>
          ) : null}
          {tipo === TIPO_ACCION ? (
            <div className="space-y-3 rounded-md border border-primary/30 bg-muted/20 p-3 md:col-span-3">
              <div className="space-y-2">
                <Label>Ruta / formulario (opcional)</Label>
                <Input
                  value={filtroRuta}
                  placeholder="Buscar por nombre, path o componente…"
                  onChange={(e) => setFiltroRuta(e.target.value)}
                />
                <Select
                  value={recursoRutaId || '__none__'}
                  onValueChange={seleccionarRuta}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todas las rutas del dominio" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="__none__">Sin ruta (aplica a todo el dominio)</SelectItem>
                    {rutasFiltradas.map((ruta) => (
                      <SelectItem key={ruta.id} value={ruta.id}>
                        {ruta.label}
                        {ruta.component ? ` · ${ruta.component}` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  {rutasCatalogo.length} ruta(s) activas en catálogo.
                  {rutaSeleccionada?.accionIds?.length
                    ? ` Esta ruta tiene ${rutaSeleccionada.accionIds.length} acción(es) parametrizada(s).`
                    : ''}
                </p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Componente (desde la ruta)</Label>
                <Input
                  value={recursoFormulario}
                  readOnly={Boolean(rutaSeleccionada?.component)}
                  placeholder={rutaSeleccionada ? 'Sin component en la ruta' : 'Se completa al elegir una ruta'}
                  className={rutaSeleccionada?.component ? 'bg-muted/50' : undefined}
                  onChange={(e) => setRecursoFormulario(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">
                  Se toma de <code>rutaSeguridad.component</code> al seleccionar la ruta. Solo editable si la ruta no tiene componente.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Acciones HTTP (colección acciones)</Label>
                <Input
                  value={filtroAccion}
                  placeholder="Buscar acción por etiqueta o método HTTP…"
                  onChange={(e) => setFiltroAccion(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {accionesVisibles.map((accion) => {
                    const activa = accionIds.includes(accion.id);
                    return (
                      <Button
                        key={accion.id}
                        type="button"
                        size="sm"
                        variant={activa ? 'default' : 'outline'}
                        onClick={() => toggleAccion(accion.id)}
                      >
                        {accion.label || accion.method || accion.id}
                      </Button>
                    );
                  })}
                  {accionesVisibles.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground">
                      {mensajeSinAcciones}
                    </span>
                  ) : null}
                </div>
                {accionIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {accionesElegidas.map(({ id, label }) => (
                      <Badge key={id} variant="secondary" className="gap-1 pr-1">
                        <span>{label}</span>
                        <button
                          type="button"
                          className="rounded-full p-0.5 hover:bg-muted"
                          aria-label="Quitar acción"
                          onClick={() => toggleAccion(id)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                ) : null}
                <p className="text-[11px] text-muted-foreground">
                  Vacío = aplica a todas las acciones visibles. Con ruta seleccionada se listan primero las acciones de esa ruta.
                  El efecto (ALLOW/DENY) define si concede o bloquea.
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Sin ruta ni acciones, la regla aplica a todo el dominio. Con ruta/acciones se acota el alcance.
              </p>
            </div>
          ) : null}
          <div className="flex gap-2 md:col-span-2 md:items-end">
            <Button type="button" disabled={guardando} onClick={() => void guardar()}>
              {guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {esNueva ? 'Crear nueva política' : 'Actualizar política'}
            </Button>
            <Button type="button" variant="outline" disabled={simulando} onClick={() => void simular()}>
              {simulando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
              Simular
            </Button>
          </div>
          </div>
          {decision ? (
            <div className="mt-3 border-t pt-3 text-sm">
              <p>
                Resultado:{' '}
                <Badge variant={resultadoDecision?.variante}>{resultadoDecision?.texto}</Badge>
                {decision.efecto ? <span className="ml-2 font-mono text-xs">{decision.efecto}</span> : null}
              </p>
              {decision.mensaje ? (
                <p className="mt-1 text-xs text-muted-foreground">{decision.mensaje}</p>
              ) : null}
              <p className="mt-2 text-xs text-muted-foreground">
                Política: <span className="font-mono">{decision.politica?.codigo || '—'}</span>
              </p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
  );
}
