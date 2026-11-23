import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { InventarioFormulariosTenantModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioFormulariosTenantModal';
import type { InventarioFormulariosTenantModalProps } from '@/app/presentation/pages/admin/components/hooks/inventarioFormulariosTenantModalTipos';

type Props = Pick<InventarioFormulariosTenantModalEstado, 'moduleRouteMatches' | 'moduloParametrizarInfo' | 'moduloParametrizarTieneRuta' | 'tarjetaModuloActiva' | 'filteredRutas' | 'alcanceParametrizacionIds' | 'alcanceParametrizacionLabel' | 'toggleRuta' | 'toggleModuloParametrizar' | 'selectAllRutasVisible' | 'needleRutas' | 'setNeedleRutas' | 'loading' | 'rows' | 'selectedRutas' | 'setSelectedRutas' | 'esDios' | 'meta' | 'rutaContextoId' | 'setRutaContextoId' | 'moduloParametrizarPath'> & Required<Pick<InventarioFormulariosTenantModalProps, 'modules'>>;

/** Sección de formularios del tenant de inventario (InventarioParametrizacionMenuPanel); solo pinta con el estado que le entrega `useInventarioFormulariosTenantModal`. */
export function InventarioParametrizacionMenuPanel({ moduleRouteMatches, moduloParametrizarInfo, moduloParametrizarTieneRuta, tarjetaModuloActiva, filteredRutas, alcanceParametrizacionIds, alcanceParametrizacionLabel, toggleRuta, toggleModuloParametrizar, selectAllRutasVisible, needleRutas, setNeedleRutas, loading, rows, selectedRutas, setSelectedRutas, esDios, meta, rutaContextoId, setRutaContextoId, moduloParametrizarPath, modules }: Props) {
  return (
      <div className="flex min-h-0 flex-col gap-2">
        {alcanceParametrizacionLabel ? (
          <Alert className="shrink-0 border-border bg-muted/30 py-2">
            <AlertTitle className="text-xs font-medium">Alcance (desde ConfigInventario)</AlertTitle>
            <AlertDescription className="text-[11px] leading-relaxed">
              <span className="font-medium text-foreground">{alcanceParametrizacionLabel}</span>
              <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                {alcanceParametrizacionIds[0]}
              </span>
            </AlertDescription>
          </Alert>
        ) : esDios ? (
          <Alert className="shrink-0 border-warning/50 bg-warning/80 py-2 text-warning dark:bg-warning/20 dark:text-warning">
            <AlertTitle className="text-xs font-medium">Sin alcance en sesion</AlertTitle>
            <AlertDescription className="text-[11px] leading-relaxed">
              Abre Parametrizacion menu desde una tarjeta de ConfigInventario o con un JWT que incluya tenantSuperAdmin.
            </AlertDescription>
          </Alert>
        ) : null}

        {modules.length > 0 ? (
          <div className="rounded-md border border-border bg-muted/30 p-2">
            <p className="mb-1 text-[11px] font-medium text-foreground">
              1. Modulo de inventario a parametrizar (obligatorio para guardar)
            </p>
            <p className="mb-2 text-[10px] text-muted-foreground">
              Marca un solo modulo: define el contexto del menu. Luego elige la(s) fila(s) reales en el listado de abajo.
            </p>
            <div className="max-h-[min(220px,40vh)] space-y-1.5 overflow-y-auto pr-1">
              {moduleRouteMatches.map((item, idx) => {
                const estadoEtiqueta =
                  item.matchKind === 'exact'
                    ? 'Ruta exacta'
                    : item.matchKind === 'fuzzy'
                      ? 'Ruta sugerida'
                      : 'Sin coincidencia en listado';
                const estadoClass =
                  item.matchKind === 'none'
                    ? 'text-warning dark:text-warning'
                    : item.matchKind === 'fuzzy'
                      ? 'text-info dark:text-info'
                      : 'text-success dark:text-success';
                const mid = `modulo-param-${idx}`;
                const marcado = moduloParametrizarPath === item.path;
                return (
                  <div
                    key={item.path}
                    className={`rounded border px-2 py-1.5 text-[10px] ${
                      marcado ? 'border-primary bg-primary/5 ring-1 ring-primary/25' : 'border-border/60 bg-background/50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <Checkbox
                        checked={marcado}
                        onCheckedChange={(v) => toggleModuloParametrizar(item.path, v === true)}
                        className="mt-0.5"
                        id={mid}
                      />
                      <div className="min-w-0 flex-1">
                        <label htmlFor={mid} className="cursor-pointer">
                          <span className="font-medium text-foreground">{item.title}</span>
                          <span className="mt-0.5 block break-all font-mono text-muted-foreground">{item.path}</span>
                        </label>
                        {item.route ? (
                          <span className="mt-0.5 block break-all font-mono text-[10px] text-muted-foreground">
                            Posible fila en listado: {item.route.path}
                          </span>
                        ) : (
                          <span className="mt-0.5 block text-[10px] text-warning dark:text-warning">
                            Sin coincidencia automatica: busca y marca el formulario correcto en el listado de abajo.
                          </span>
                        )}
                      </div>
                      <span className={`shrink-0 font-medium ${estadoClass}`}>{estadoEtiqueta}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {modules.length > 0 && !moduloParametrizarPath ? (
          <Alert className="shrink-0 border-warning/50 bg-warning/80 py-2 text-warning dark:bg-warning/20 dark:text-warning">
            <AlertTitle className="text-xs font-medium">Falta elegir modulo</AlertTitle>
            <AlertDescription className="text-[11px] leading-relaxed">
              Marca un modulo arriba para poder guardar la parametrizacion del menu.
            </AlertDescription>
          </Alert>
        ) : null}

        {modules.length > 0 && moduloParametrizarPath && !moduloParametrizarTieneRuta ? (
          <Alert className="shrink-0 border-warning/50 bg-warning/80 py-2 text-warning dark:bg-warning/20 dark:text-warning">
            <AlertTitle className="text-xs font-medium">Sin coincidencia automatica de ruta</AlertTitle>
            <AlertDescription className="text-[11px] leading-relaxed">
              El path del catalogo no coincide con ninguna fila del listado. Usa el buscador de abajo, marca el
              formulario real y guarda la parametrizacion; despues asigna usuarios en Autorizacion de formulario.
            </AlertDescription>
          </Alert>
        ) : null}

        {moduloParametrizarInfo ? (
          <Alert className="shrink-0 border-border bg-muted/30 py-2">
            <AlertTitle className="text-xs font-medium">Modulo marcado para parametrizar</AlertTitle>
            <AlertDescription className="space-y-1 text-[11px] leading-relaxed">
              <span className="font-medium text-foreground">{moduloParametrizarInfo.title}</span>
              <span className="block break-all font-mono text-[10px] text-muted-foreground">{moduloParametrizarInfo.path}</span>
              {tarjetaModuloActiva ? (
                <span className="block text-[10px] text-success dark:text-success">
                  Tarjeta en menu: registrada (id {tarjetaModuloActiva.id.slice(-8)}).
                </span>
              ) : (
                <span className="block text-[10px] text-warning dark:text-warning">
                  Sin tarjeta en menu: guarda parametrizacion aqui; luego autoriza usuarios en Autorizacion de formulario.
                </span>
              )}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-2">
          <Label htmlFor="filtro-formularios-inventario" className="text-sm font-medium">
            2. Formularios inventario (name y path)
          </Label>
          <Button type="button" variant="ghost" size="sm" className="h-8 text-xs" onClick={() => selectAllRutasVisible(true)}>
            Marcar visibles
          </Button>
        </div>
        <Input
          id="filtro-formularios-inventario"
          name="filtro-formularios-inventario"
          autoComplete="off"
          value={needleRutas}
          onChange={(e) => setNeedleRutas(e.target.value)}
          placeholder="Name, path, tipo de nodo o id (varias palabras)..."
          disabled={loading}
        />
        <p className="text-[11px] text-muted-foreground">
          {needleRutas.trim()
            ? `${filteredRutas.length} visibles con filtro · ${rows.length} en catalogo`
            : `${rows.length} registro(s) en catalogo`}
          {meta?.totalRutasActivas != null ? ` · ${meta.totalRutasActivas} rutas activas totales` : ''}
          {meta?.totalFormulariosSubformularios != null
            ? ` · ${meta.totalFormulariosSubformularios} candidato(s) formulario/subformulario`
            : ''}
          {meta?.origenResolucion ? ` · Origen: ${meta.origenResolucion}` : ''}
        </p>
        <ScrollArea key={needleRutas} className="h-[min(360px,45vh)] rounded-md border border-border">
          <div className="space-y-0 p-3">
            {loading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando...
              </div>
            ) : filteredRutas.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {rows.length === 0 ? 'Sin formularios de inventario en catalogo.' : 'Sin coincidencias con el filtro.'}
              </p>
            ) : (
              filteredRutas.map((row) => {
                const esContexto = rutaContextoId === row.id;
                return (
                  <div
                    key={row.id}
                    className={`flex flex-col gap-1 border-b border-border/60 py-2 last:border-0 ${
                      esContexto ? 'rounded-md bg-primary/5 px-1 ring-1 ring-primary/25' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <Checkbox
                        checked={Boolean(selectedRutas[row.id])}
                        onCheckedChange={(v) => toggleRuta(row.id, v === true)}
                        className="mt-1"
                        id={`ruta-${row.id}`}
                      />
                      <label htmlFor={`ruta-${row.id}`} className="min-w-0 flex-1 cursor-pointer text-sm">
                        <span className="font-medium text-foreground">{row.name}</span>
                        <span className="ml-2 rounded bg-muted px-1.5 text-[10px] uppercase text-muted-foreground">
                          {row.tipoNodo}
                        </span>
                        <span className="mt-0.5 block break-all font-mono text-xs text-muted-foreground">{row.path}</span>
                      </label>
                    </div>
                    <div className="flex justify-end pl-7">
                      <button
                        type="button"
                        className="text-[10px] font-medium text-primary underline-offset-2 hover:underline"
                        onClick={() => {
                          setSelectedRutas({ [row.id]: true });
                          setRutaContextoId(row.id);
                        }}
                      >
                        Usar solo esta ruta en el guardado
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
        {meta?.ayuda ? (
          <Alert variant="default" className="border-warning/50 bg-warning/80 text-warning dark:bg-warning/20 dark:text-warning">
            <AlertTitle className="text-sm">Como asociar rutas</AlertTitle>
            <AlertDescription className="text-xs leading-relaxed">{meta.ayuda}</AlertDescription>
          </Alert>
        ) : null}
      </div>
  );
}
