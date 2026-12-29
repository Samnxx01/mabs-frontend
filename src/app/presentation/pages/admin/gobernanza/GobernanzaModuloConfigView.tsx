import { useGobernanzaModuloConfig } from '@/app/hooks/gobernanza/useGobernanzaModuloConfig';
import { normalizarIdFiltro,puedeAutorizarModuloConfig,puedeEliminarModuloConfig } from '@/app/services/gobernanza/moduloConfigFormulario';
import Precarga from '@/app/presentation/components/common/Precarga';
import React,{ useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
Building2,
Filter,
Link2,
Loader2,
RefreshCw,
Settings2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { esRolPrincipalSesionDios } from '@/app/utils/esDios';
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
Dialog,
DialogContent,
DialogDescription,
DialogFooter,
DialogHeader,
DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useGobernanzaModulosCatalogo,type GobernanzaModuloGridItem } from './useGobernanzaModulosCatalogo';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import {
GOBERNANZA_INVENTARIO_CARD,
GOBERNANZA_INVENTARIO_CARD_FOOTER,
GOBERNANZA_INVENTARIO_CARD_ICON,
GOBERNANZA_INVENTARIO_PATH_BAR,
GOBERNANZA_INVENTARIO_BTN_HEADER,
GOBERNANZA_INVENTARIO_BTN_CARD,
} from './gobernanzaInventarioLayout';

import {
buildGobernanzaModuloAutorizacionPayload,
} from './gobernanzaModuloSeedPayload';
import { accionesCatalogDesdeConfig } from './gobernanzaModuloParametrizarOpciones';
import { GobernanzaModuloParametrizarButton } from './GobernanzaModuloParametrizarButton';
import { BotonEliminarModulo } from './BotonEliminarModulo';
import { ModulosDesactivados } from './ModulosDesactivados';
import { useFiltroModulosPorNombre } from '@/app/hooks/gobernanza/useFiltroModulosPorNombre';
import { getGobernanzaModuloCatalogoLocal,normalizeGobernanzaModuloSlug } from './gobernanzaModulosCatalog';
import { METHOD_STYLE } from './parametrosGobernanzaSectionUi';

import {
contarAlcancesParametrizados,
tieneAlcancesParametrizados,
} from './gobernanzaModuloAlcance';

export type GobernanzaModuloConfigViewProps = {
  className?: string;
};

// Same component identity for direct imports, backend routes and the lazy loader.
export default GobernanzaModuloConfigView;

function resolveParametrizarSlug(item: Pick<GobernanzaModuloGridItem, 'slug' | 'section'>): string {
  const normalized = normalizeGobernanzaModuloSlug(item.slug);
  const local = getGobernanzaModuloCatalogoLocal(normalized);
  return local?.slug ?? item.section ?? normalized;
}

function resolveParametrizarMenuPath(item: Pick<GobernanzaModuloGridItem, 'menuPath' | 'path'>): string | null {
  return item.menuPath?.trim() || item.path?.trim() || null;
}

function tituloAutorizarModulo(item: GobernanzaModuloGridItem): string {
  if (!item.registradoEnBd || !item.rutaId) {
    return item.registradoEnBd
      ? 'Actualiza el menú antes de autorizar.'
      : 'Publica el menú con «Parametrizar menú» antes de autorizar.';
  }
  if (!tieneAlcancesParametrizados(item.filtrosVista)) {
    return 'Asigna alcance de visualización (tenant SA, TG o usuarios).';
  }
  return 'Actualizar alcance de visualización sobre el módulo publicado';
}

/** Solo módulos persistidos en gobernanzaModuloConfigs pueden desactivarse. */

function tituloEliminarModulo(item: GobernanzaModuloGridItem): string {
  if (puedeEliminarModuloConfig(item)) {
    return 'Desactivar registro en gobernanzaModuloConfigs';
  }
  return 'Módulo solo en catálogo local. Publica con Parametrizar menú o Importar catálogo.';
}

/**
 * Rejilla tipo ConfigInventario: módulos de gobernanza desde gobernanzaModuloConfigs + rutasSeguridad.
 */
export function GobernanzaModuloConfigView({ className }: GobernanzaModuloConfigViewProps): React.ReactElement {
  const navigate = useNavigate();
  const { user } = useAuth();
  const esDios = esRolPrincipalSesionDios(user);

  const { grid, loading, modulosDesdeApi, refresh } = useGobernanzaModulosCatalogo();
  const { nombreBuscado, setNombreBuscado, modulosFiltrados } = useFiltroModulosPorNombre(grid);
  const [verDesactivados, setVerDesactivados] = useState(false);
  const parametrizarSectionSlug = useMemo(
    () => (grid[0] ? resolveParametrizarSlug(grid[0]) : 'permisos'),
    [grid]
  );
  const {
    busySlug, sembrando, sincronizando, dialogOpen, setDialogOpen, dialogSlug, dialogConfig,
    cargandoDialogConfig, dialogConfigError, filtrosLoading, tenantSuperAdmins, tenantGlobales,
    usuariosFiltrados, selectedSaIds, selectedTgIds, setSelectedTgIds, selectedUsuarioIds,
    setSelectedUsuarioIds, needleUsuario, setNeedleUsuario, saIdsMarcados, toggleSa,
    abrirAutorizar, guardarAutorizacion, sembrarCatalogo, sincronizarApis, eliminarModulo, alcancesSeleccionados,
  } = useGobernanzaModuloConfig({ refresh, buildPayload: buildGobernanzaModuloAutorizacionPayload });
  const accionesCatalogoPublicadas = useMemo(() => accionesCatalogDesdeConfig(dialogConfig), [dialogConfig]);

  return (
    <div className={className ?? 'space-y-4'}>
      <Card className="border-border shadow-sm">
        <CardHeader className="flex flex-col gap-4 space-y-0 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <CardTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5" />
              ConfigGobernanza
            </CardTitle>
            <CardDescription>
              Centraliza la parametrizacion del modulo de gobernanza y sus secciones operativas.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {esDios && !modulosDesdeApi ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={GOBERNANZA_INVENTARIO_BTN_HEADER}
                disabled={loading || sembrando}
                onClick={() => void sembrarCatalogo()}
              >
                {sembrando ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Importar catálogo
              </Button>
            ) : null}
            <GobernanzaModuloParametrizarButton
              moduloSlug={parametrizarSectionSlug}
              onMenuRefresh={() => void refresh()}
              size="sm"
              className={GOBERNANZA_INVENTARIO_BTN_HEADER}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={GOBERNANZA_INVENTARIO_BTN_HEADER}
              disabled={loading || sincronizando}
              title="Vincula las APIs publicadas en gobernanzaModuloConfigs con apiconsumosfrontend (rutaFormulario)"
              onClick={() => void sincronizarApis()}
            >
              {sincronizando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Sincronizar APIs
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={GOBERNANZA_INVENTARIO_BTN_HEADER}
              disabled={loading}
              onClick={() => {
                const first = grid.find((m) => puedeAutorizarModuloConfig(m));
                if (first) abrirAutorizar(first);
                else toast.warning('No hay módulos publicados para autorizar. Use «Parametrizar menú».');
              }}
            >
              <Link2 className="h-4 w-4" />
              Autorización formularios
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={GOBERNANZA_INVENTARIO_BTN_HEADER}
              disabled={loading}
              onClick={() => void refresh()}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Actualizar catálogo
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <div className="col-span-full flex flex-wrap items-center gap-3">
            <Input
              type="search"
              aria-label="Filtrar por nombre de módulo"
              placeholder="Filtrar por nombre de módulo"
              className="sm:max-w-sm"
              value={nombreBuscado}
              onChange={(e) => setNombreBuscado(e.target.value)}
            />
            {esDios ? (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={verDesactivados} onCheckedChange={(checked) => setVerDesactivados(checked === true)} />
                Ver desactivados
              </label>
            ) : null}
          </div>
          {verDesactivados ? (
            <ModulosDesactivados
              nombreBuscado={nombreBuscado}
              cardClassName={GOBERNANZA_INVENTARIO_CARD}
              pathClassName={GOBERNANZA_INVENTARIO_PATH_BAR}
            />
          ) : null}
          {!verDesactivados && !loading && modulosFiltrados.length === 0 ? (
            <p className="col-span-full text-sm text-muted-foreground">No hay módulos con ese nombre.</p>
          ) : null}
          {verDesactivados ? null : loading ? (
            <Precarga variante="seccion" mensaje="Cargando módulos" className="col-span-full" />
          ) : (
              modulosFiltrados.map((item) => {
                const Icon = item.icon ?? Building2;
                const busy = busySlug === item.slug;
                const filtrosCount = contarAlcancesParametrizados(item.filtrosVista);
                return (
                  <div key={`${item.slug}-${item.menuPath ?? item.path}`} className={GOBERNANZA_INVENTARIO_CARD}>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span className={GOBERNANZA_INVENTARIO_CARD_ICON}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={!item.disponible}
                        onClick={() => navigate(item.path)}
                      >
                        Abrir
                      </Button>
                    </div>
                    <p className="text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</p>
                    <p className={GOBERNANZA_INVENTARIO_PATH_BAR}>{item.menuPath || item.path}</p>
                    {filtrosCount > 0 ? (
                      <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Filter className="h-3 w-3" />
                        {filtrosCount} filtro(s) parametrizados
                      </p>
                    ) : item.registradoEnBd ? (
                      <p className="mt-2 text-[11px] text-warning dark:text-warning">
                        Sin alcances parametrizados: el menú dinámico no se renderiza hasta autorizar.
                      </p>
                    ) : null}
                    <div className={GOBERNANZA_INVENTARIO_CARD_FOOTER}>
                      <GobernanzaModuloParametrizarButton
                        moduloSlug={resolveParametrizarSlug(item)}
                        menuPathInicial={resolveParametrizarMenuPath(item)}
                        esEdicion={Boolean(item.registradoEnBd)}
                        onMenuRefresh={() => void refresh()}
                        size="sm"
                        className={GOBERNANZA_INVENTARIO_BTN_CARD}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className={GOBERNANZA_INVENTARIO_BTN_CARD}
                        disabled={busy || !puedeAutorizarModuloConfig(item)}
                        title={tituloAutorizarModulo(item)}
                        onClick={() => abrirAutorizar(item)}
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        Autorizar
                      </Button>
                      {esDios ? (
                        <>
                          <BotonEliminarModulo
                            nombre={item.title}
                            ocupado={busy}
                            className={GOBERNANZA_INVENTARIO_BTN_CARD}
                            disabled={busy || !puedeEliminarModuloConfig(item)}
                            title={tituloEliminarModulo(item)}
                            onEliminar={(definitivo) => void eliminarModulo(item, definitivo)}
                          />
                        </>
                      ) : null}
                      {item.moduloId ? (
                        <AuditoriaCrudButton
                          entidad="GOBERNANZA_MODULO_CONFIG"
                          entidadId={item.moduloId}
                          titulo={`Auditoría de ${item.title}`}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })
          )}
        </CardContent>
      </Card>

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Autorización de formulario «{dialogSlug}»</DialogTitle>
            <DialogDescription>
              Asigna alcance (tenantSuperAdmin, tenant global y usuarios) sobre el módulo ya
              publicado en gobernanzaModuloConfigs. El menú y las operaciones se editan con
              «Parametrizar menú».
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-2">
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Módulo en catálogo</h3>
              {cargandoDialogConfig ? (
                <p className="flex items-center gap-2 text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Cargando gobernanzaModuloConfigs" /></p>
              ) : dialogConfigError ? (
                <p className="text-xs text-destructive">{dialogConfigError}</p>
              ) : dialogConfig ? (
                <div className="space-y-3 rounded-xl border border-border/80 bg-muted/20 p-4 text-xs">
                  <div>
                    <p className="font-semibold text-foreground">
                      {dialogConfig.nombre || dialogConfig.label}
                    </p>
                    {dialogConfig.description ? (
                      <p className="mt-1 text-muted-foreground">{dialogConfig.description}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1 text-muted-foreground">
                    <p>
                      <span className="font-medium text-foreground">Path:</span>{' '}
                      {dialogConfig.menuPath || dialogConfig.rutaPath || dialogConfig.frontPath}
                    </p>
                    {dialogConfig.formularioComponent ? (
                      <p>
                        <span className="font-medium text-foreground">Componente:</span>{' '}
                        {dialogConfig.formularioComponent}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground">
                      Operaciones habilitadas
                    </p>
                    {accionesCatalogoPublicadas.length === 0 ? (
                      <p className="text-muted-foreground">
                        Sin acciones publicadas. Parametrice el menú antes de autorizar.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {accionesCatalogoPublicadas.map((a) => {
                          const method = String(a.method || 'GET').toUpperCase();
                          const style = METHOD_STYLE[method as keyof typeof METHOD_STYLE] ?? METHOD_STYLE.GET;
                          return (
                            <li key={a.accionId} className="flex items-center gap-2">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${style}`}
                              >
                                {method}
                              </span>
                              <span className="text-foreground">{a.title || a.accionId}</span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              ) : null}
            </section>

            <Separator />

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Filtros de visualización</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Elige tenantSuperAdmin, tenantGlobal y usuarios asociados para acotar quién verá este
                módulo. Sin al menos un alcance parametrizado, el menú dinámico no se renderiza.
              </p>

              {filtrosLoading && !tenantSuperAdmins.length ? (
                <Precarga variante="seccion" mensaje="Cargando opciones" />
              ) : null}

              {tenantSuperAdmins.length > 0 ? (
                <div className="space-y-2">
                  <Label className="text-xs">Tenant Super Admin</Label>
                  <ScrollArea className="h-28 rounded-md border border-border p-2">
                    <div className="space-y-2 pr-2">
                      {tenantSuperAdmins.map((sa) => {
                        const saId = normalizarIdFiltro(sa.iud);
                        if (!saId) return null;
                        return (
                        <label
                          key={saId}
                          className="flex cursor-pointer items-start gap-2 text-xs"
                        >
                          <Checkbox
                            checked={Boolean(selectedSaIds[saId])}
                            onCheckedChange={(c) => toggleSa(saId, c === true)}
                          />
                          <span>{sa.label}</span>
                        </label>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </div>
              ) : null}

              {saIdsMarcados.length > 0 ? (
                <>
                  {filtrosLoading ? (
                    <p className="flex items-center gap-2 text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Cargando tenant global y usuarios de la rama" /></p>
                  ) : null}
                  <div className="space-y-2">
                    <Label className="text-xs">Tenant Global</Label>
                    <ScrollArea className="h-28 rounded-md border border-border p-2">
                      {tenantGlobales.length === 0 ? (
                        <p className="text-xs text-muted-foreground">Sin tenant global en la rama.</p>
                      ) : (
                        <div className="space-y-2 pr-2">
                          {tenantGlobales.map((tg) => (
                            <label
                              key={tg.iud}
                              className="flex cursor-pointer items-start gap-2 text-xs"
                            >
                              <Checkbox
                                checked={Boolean(selectedTgIds[tg.iud])}
                                onCheckedChange={(c) =>
                                  setSelectedTgIds((prev) => ({
                                    ...prev,
                                    [tg.iud]: c === true,
                                  }))
                                }
                              />
                              <span>{tg.label}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs">Usuarios asociados</Label>
                    <Input
                      value={needleUsuario}
                      onChange={(e) => setNeedleUsuario(e.target.value)}
                      placeholder="Buscar por nombre o correo"
                      className="h-8 text-xs"
                    />
                    <ScrollArea className="h-36 rounded-md border border-border p-2">
                      {usuariosFiltrados.length === 0 ? (
                        <p className="text-xs text-muted-foreground">Sin usuarios en la rama.</p>
                      ) : (
                        <div className="space-y-2 pr-2">
                          {usuariosFiltrados.map((u) => (
                            <label
                              key={u.iud}
                              className="flex cursor-pointer items-start gap-2 text-xs"
                            >
                              <Checkbox
                                checked={Boolean(selectedUsuarioIds[u.iud])}
                                onCheckedChange={(c) =>
                                  setSelectedUsuarioIds((prev) => ({
                                    ...prev,
                                    [u.iud]: c === true,
                                  }))
                                }
                              />
                              <span>
                                {u.nombre}
                                {u.correo ? (
                                  <span className="block text-[10px] text-muted-foreground">
                                    {u.correo}
                                  </span>
                                ) : null}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </div>
                </>
              ) : (
                <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                  Marca al menos un Tenant Super Admin para cargar tenant global y usuarios.
                </p>
              )}
            </section>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={
                Boolean(busySlug)
                || cargandoDialogConfig
                || !dialogConfig
                || Boolean(dialogConfigError)
                || accionesCatalogoPublicadas.length === 0
                || alcancesSeleccionados === 0
              }
              onClick={() => void guardarAutorizacion()}
            >
              {busySlug ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
