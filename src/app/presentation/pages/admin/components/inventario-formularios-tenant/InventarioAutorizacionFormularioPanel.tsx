import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { normalizarIdApi, resolverRutaIdDesdeTarjetaConfig } from '../hooks/inventarioFormulariosTenantModalTipos';
import type { InventarioFormulariosTenantModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioFormulariosTenantModal';

type Props = Pick<InventarioFormulariosTenantModalEstado, 'rutaContextoRow' | 'tituloCatalogoParaContexto' | 'moduloParametrizarInfo' | 'tarjetaSeleccionadaAutorizacion' | 'refreshRamasSeleccionadas' | 'aplicarAlcanceDesdeTarjetaConfig' | 'usarSaMultiSelect' | 'saIdsMarcados' | 'filteredTarjetasConfigAuth' | 'filteredTenantGlobales' | 'filteredTenantSuperAdmins' | 'toggleSa' | 'selectAllSaVisible' | 'filteredUsuarios' | 'rutaIdsMarcados' | 'alcanceParametrizacionIds' | 'alcanceParametrizacionLabel' | 'mostrarSelectorSaEnAutorizacion' | 'toggleUsuario' | 'toggleTenantGlobal' | 'selectAllTenantGlobalVisible' | 'selectAllSaArbolVisible' | 'selectAllUsuariosVisible' | 'needleSa' | 'setNeedleSa' | 'needleTenantGlobal' | 'setNeedleTenantGlobal' | 'needleUsuario' | 'setNeedleUsuario' | 'loading' | 'rows' | 'tenantGlobales' | 'tenantSuperAdmins' | 'saArbolRama' | 'jerarquiaSaCounters' | 'usuarios' | 'selectedUsuarios' | 'seleccionSaId' | 'selectedSaIds' | 'setSelectedSaIds' | 'selectedTenantGlobales' | 'tarjetasConfig' | 'selectedTarjetaConfigId' | 'needleTarjetasConfig' | 'setNeedleTarjetasConfig' | 'meta'>;

/** Sección de formularios del tenant de inventario (InventarioAutorizacionFormularioPanel); solo pinta con el estado que le entrega `useInventarioFormulariosTenantModal`. */
export function InventarioAutorizacionFormularioPanel({ rutaContextoRow, tituloCatalogoParaContexto, moduloParametrizarInfo, tarjetaSeleccionadaAutorizacion, refreshRamasSeleccionadas, aplicarAlcanceDesdeTarjetaConfig, usarSaMultiSelect, saIdsMarcados, filteredTarjetasConfigAuth, filteredTenantGlobales, filteredTenantSuperAdmins, toggleSa, selectAllSaVisible, filteredUsuarios, rutaIdsMarcados, alcanceParametrizacionIds, alcanceParametrizacionLabel, mostrarSelectorSaEnAutorizacion, toggleUsuario, toggleTenantGlobal, selectAllTenantGlobalVisible, selectAllSaArbolVisible, selectAllUsuariosVisible, needleSa, setNeedleSa, needleTenantGlobal, setNeedleTenantGlobal, needleUsuario, setNeedleUsuario, loading, rows, tenantGlobales, tenantSuperAdmins, saArbolRama, jerarquiaSaCounters, usuarios, selectedUsuarios, seleccionSaId, selectedSaIds, setSelectedSaIds, selectedTenantGlobales, tarjetasConfig, selectedTarjetaConfigId, needleTarjetasConfig, setNeedleTarjetasConfig, meta }: Props) {
  return (
      <div className="flex min-h-0 flex-col gap-3">
        <div className="shrink-0 space-y-2 rounded-md border border-border bg-muted/20 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label className="text-xs font-medium text-foreground">
              Parametrizacion guardada (inventarioconfigtarjetas)
            </Label>
            <span className="text-[10px] text-muted-foreground">
              {filteredTarjetasConfigAuth.length} tarjeta(s)
              {saIdsMarcados.length ? ` · filtradas por ${saIdsMarcados.length} SA` : ''}
            </span>
          </div>
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            Elige una tarjeta para aplicar alcance (tenant SuperAdmin), la ruta configurada y el contexto de menu.
            Tambien puedes parametrizar desde <span className="font-medium">Parametrizacion menu</span>.
          </p>
          <Input
            value={needleTarjetasConfig}
            onChange={(e) => setNeedleTarjetasConfig(e.target.value)}
            placeholder="Filtrar por titulo, path, modulo, tab o id..."
            disabled={loading}
            className="h-8 text-xs"
          />
          <ScrollArea className="h-[min(200px,28vh)] rounded-md border border-border bg-background">
            <div className="space-y-0 p-2">
              {loading && !tarjetasConfig.length ? (
                <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Cargando tarjetas...
                </div>
              ) : filteredTarjetasConfigAuth.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  {tarjetasConfig.length === 0
                    ? 'Sin tarjetas en inventarioconfigtarjetas. Guarda primero en Parametrizacion menu.'
                    : 'Sin tarjetas con el filtro o el SA marcado.'}
                </p>
              ) : (
                filteredTarjetasConfigAuth.map((tarjeta) => {
                  const activa = selectedTarjetaConfigId === tarjeta.id;
                  const saLabel = tarjeta.tenantSuperAdminId
                    ? tenantSuperAdmins.find((t) => normalizarIdApi(t.iud) === normalizarIdApi(tarjeta.tenantSuperAdminId))
                        ?.label
                      || `SA …${String(tarjeta.tenantSuperAdminId).slice(-8)}`
                    : 'Global';
                  const rutaId = resolverRutaIdDesdeTarjetaConfig(tarjeta, rows);
                  const rutaRow = rutaId ? rows.find((r) => normalizarIdApi(r.id) === rutaId) : null;
                  return (
                    <button
                      key={tarjeta.id}
                      type="button"
                      onClick={() => void aplicarAlcanceDesdeTarjetaConfig(tarjeta)}
                      className={`mb-1.5 w-full rounded-md border px-2 py-2 text-left text-[11px] transition-colors last:mb-0 ${
                        activa
                          ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                          : 'border-border/60 bg-background hover:bg-muted/40'
                      }`}
                    >
                      <span className="block font-medium text-foreground">{tarjeta.titulo}</span>
                      {tarjeta.descripcion ? (
                        <span className="mt-0.5 block text-[10px] text-muted-foreground">{tarjeta.descripcion}</span>
                      ) : null}
                      <span className="mt-1 block break-all font-mono text-[10px] text-muted-foreground">
                        {tarjeta.path}
                      </span>
                      <span className="mt-1 block text-[10px] text-muted-foreground">
                        Alcance: {saLabel}
                        {tarjeta.tab ? ` · tab ${tarjeta.tab}` : ''}
                        {rutaRow ? ` · ruta ${rutaRow.name}` : rutaId ? '' : ' · ruta no encontrada en catalogo'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </ScrollArea>
          {tarjetaSeleccionadaAutorizacion ? (
            <p className="text-[10px] text-success dark:text-success">
              Tarjeta activa: {tarjetaSeleccionadaAutorizacion.titulo} (id …{tarjetaSeleccionadaAutorizacion.id.slice(-8)})
            </p>
          ) : null}
        </div>

        {!rutaIdsMarcados.length ? (
          <Alert className="shrink-0 border-warning/50 bg-warning/80 py-2 text-warning dark:bg-warning/20 dark:text-warning">
            <AlertTitle className="text-xs font-medium">Sin formularios seleccionados</AlertTitle>
            <AlertDescription className="text-[11px] leading-relaxed">
              Elige una tarjeta guardada arriba (aplica ruta y alcance) o abre{' '}
              <span className="font-medium">Parametrizacion menu</span> si aun no existe la tarjeta.
            </AlertDescription>
          </Alert>
        ) : null}

        {moduloParametrizarInfo ? (
          <Alert className="shrink-0 border-border bg-muted/30 py-2">
            <AlertTitle className="text-xs font-medium">Contexto de menu</AlertTitle>
            <AlertDescription className="space-y-1 text-[11px] leading-relaxed">
              <span className="font-medium text-foreground">{moduloParametrizarInfo.title}</span>
              <span className="block text-[10px] text-muted-foreground">
                {rutaIdsMarcados.length} formulario(s) marcado(s) para autorizar.
              </span>
            </AlertDescription>
          </Alert>
        ) : null}

        {rutaContextoRow ? (
          <Alert className="shrink-0 border-primary/40 bg-primary/5 py-2">
            <AlertTitle className="text-xs font-medium">Ruta activa (ultima marcada)</AlertTitle>
            <AlertDescription className="space-y-1 text-[11px] leading-relaxed">
              <span className="font-medium text-foreground">{rutaContextoRow.name}</span>
              {tituloCatalogoParaContexto && !moduloParametrizarInfo ? (
                <span className="block text-[10px] text-muted-foreground">
                  Modulo de menu relacionado:{' '}
                  <span className="font-medium text-foreground">{tituloCatalogoParaContexto}</span>
                </span>
              ) : null}
              <span className="block break-all font-mono text-[10px] text-muted-foreground">{rutaContextoRow.path}</span>
              <span className="mt-1 block text-[10px] text-muted-foreground">
                Marca usuarios abajo y guarda para aplicar{' '}
                <code className="rounded bg-muted px-0.5">formulariosConfig</code> a las rutas marcadas.
              </span>
            </AlertDescription>
          </Alert>
        ) : null}

        {alcanceParametrizacionLabel ? (
          <Alert className="shrink-0 border-border bg-muted/30 py-2">
            <AlertTitle className="text-xs font-medium">Alcance (desde ConfigInventario)</AlertTitle>
            <AlertDescription className="text-[11px] leading-relaxed">
              <span className="font-medium text-foreground">{alcanceParametrizacionLabel}</span>
            </AlertDescription>
          </Alert>
        ) : null}

        {meta?.requiereParametrizacionTenantSuperAdmin ? (
                  <Alert className="border-warning/50 bg-warning/80 text-warning dark:bg-warning/20 dark:text-warning">
                    <AlertTitle className="text-sm">Parametrizar tenantSuperAdmin</AlertTitle>
                    <AlertDescription className="text-xs leading-relaxed">
                      Rol DIOS sin ancla en el token. Elige un tenantSuperAdmin para cargar la rama de
                      tenant global y los usuarios asociados.
                    </AlertDescription>
                  </Alert>
                ) : null}

                {mostrarSelectorSaEnAutorizacion ? (
                  <div className="shrink-0 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label className="text-xs font-medium text-muted-foreground">
                        1. TenantSuperAdmin
                        {usarSaMultiSelect ? ` (${saIdsMarcados.length} marcado(s))` : ''}
                      </Label>
                      {usarSaMultiSelect ? (
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 border-border bg-background text-[10px] text-foreground"
                            disabled={loading}
                            onClick={() => selectAllSaVisible(true)}
                          >
                            {needleSa.trim() ? 'Marcar visibles' : 'Marcar todos'}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-[10px]"
                            disabled={loading}
                            onClick={() => selectAllSaVisible(false)}
                          >
                            {needleSa.trim() ? 'Quitar visibles' : 'Ninguno'}
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    <Input
                      value={needleSa}
                      onChange={(e) => setNeedleSa(e.target.value)}
                      placeholder="Filtrar SA por codigo, id o etiqueta..."
                      disabled={loading}
                      className="h-8 text-xs"
                    />

                    {usarSaMultiSelect ? (
                      <ScrollArea className="h-[min(140px,20vh)] rounded-md border border-border bg-background">
                        <div className="space-y-0 p-2">
                          {loading ? (
                            <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Cargando...
                            </div>
                          ) : filteredTenantSuperAdmins.length === 0 ? (
                            <p className="py-3 text-center text-xs text-muted-foreground">
                              {needleSa.trim()
                                ? 'Sin SA con ese filtro.'
                                : 'Sin tenant SuperAdmin en catalogo.'}
                            </p>
                          ) : (
                            filteredTenantSuperAdmins.map((t) => {
                              const esVista = seleccionSaId === t.iud;
                              return (
                                <label
                                  key={t.iud}
                                  className={`flex cursor-pointer items-start gap-2 border-b border-border/50 py-1.5 last:border-0 ${
                                    esVista ? 'rounded bg-primary/5 px-1' : ''
                                  }`}
                                >
                                  <Checkbox
                                    checked={Boolean(selectedSaIds[t.iud])}
                                    onCheckedChange={(v) => toggleSa(t.iud, v === true)}
                                    className="mt-0.5"
                                  />
                                  <span className="min-w-0 flex-1 text-xs">
                                    <span className="font-medium text-foreground">{t.label}</span>
                                    <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">{t.iud}</span>
                                    {esVista ? (
                                      <span className="text-[10px] text-primary">Vista previa de rama activa</span>
                                    ) : null}
                                  </span>
                                </label>
                              );
                            })
                          )}
                        </div>
                      </ScrollArea>
                    ) : (
                      <Select
                        value={seleccionSaId || undefined}
                        onValueChange={(v) => {
                          setSelectedSaIds({ [v]: true });
                          void refreshRamasSeleccionadas([v]);
                        }}
                        disabled={loading || tenantSuperAdmins.length === 0}
                      >
                        <SelectTrigger className="h-9 bg-background text-xs">
                          <SelectValue placeholder="Selecciona tenantSuperAdmin..." />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredTenantSuperAdmins.map((t) => (
                            <SelectItem key={t.iud} value={t.iud} className="text-xs">
                              {t.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}

                    <p className="text-[10px] text-muted-foreground">
                      {usarSaMultiSelect
                        ? 'Marca uno o todos los SA. La validacion y usuarios muestran la union de todas las ramas marcadas.'
                        : 'Con el SA elegido se consulta la jerarquia de tenant global y los usuarios enlazados a esa rama.'}
                    </p>
                  </div>
                ) : null}

                {saIdsMarcados.length > 0 || saArbolRama.length > 0 ? (
                  <div className="flex min-h-0 shrink-0 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label className="text-xs font-medium text-muted-foreground">
                        Tenants SuperAdmin de la rama (alcance)
                        {saArbolRama.length > 0 ? ` · ${saArbolRama.length} nodo(s)` : ''}
                        {saIdsMarcados.length > 0 ? ` · ${saIdsMarcados.length} marcado(s)` : ''}
                      </Label>
                      {saArbolRama.length > 0 ? (
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 border-border bg-background text-[10px] text-foreground"
                            disabled={loading}
                            onClick={() => selectAllSaArbolVisible(true)}
                          >
                            Marcar rama
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-[10px]"
                            disabled={loading}
                            onClick={() => selectAllSaArbolVisible(false)}
                          >
                            Ninguno
                          </Button>
                        </div>
                      ) : null}
                    </div>
                    <ScrollArea className="h-[min(140px,18vh)] rounded-md border border-border bg-muted/10">
                      <div className="space-y-0 p-2">
                        {loading ? (
                          <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Cargando árbol...
                          </div>
                        ) : saArbolRama.length === 0 ? (
                          <p className="py-3 text-center text-xs text-muted-foreground">
                            Sin subárbol SA visible para el tenant marcado (revisa tenantjerarquiacounters o
                            codigoPadre en tenantsupertenants).
                          </p>
                        ) : (
                          saArbolRama.map((t) => {
                            const depth = t.profundidad ?? 0;
                            const tid = normalizarIdApi(t.iud);
                            const marcado = Boolean(tid && selectedSaIds[tid]);
                            const esAncla = tid ? alcanceParametrizacionIds.includes(tid) : false;
                            return (
                              <label
                                key={t.iud}
                                className={`flex cursor-pointer items-start gap-2 border-b border-border/40 py-1.5 text-xs last:border-0 ${
                                  marcado ? 'rounded bg-primary/5 px-1' : ''
                                }`}
                                style={{ paddingLeft: `${8 + depth * 14}px` }}
                              >
                                <Checkbox
                                  checked={marcado}
                                  onCheckedChange={(v) => tid && toggleSa(tid, v === true)}
                                  className="mt-0.5"
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="font-medium text-foreground">
                                    {t.codigoJerarquia ? `SA ${t.codigoJerarquia}` : t.label}
                                  </span>
                                  {t.codigoPadre ? (
                                    <span className="ml-1 text-[10px] text-muted-foreground">← {t.codigoPadre}</span>
                                  ) : null}
                                  {esAncla ? (
                                    <span className="ml-1 text-[10px] font-medium text-primary">ancla ConfigInventario</span>
                                  ) : null}
                                  <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">{t.iud}</span>
                                </span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </ScrollArea>
                    {jerarquiaSaCounters.length > 0 ? (
                      <p className="text-[10px] text-muted-foreground">
                        Marca los tenants de la rama a los que aplica el alcance. Índice counters: {jerarquiaSaCounters.length}{' '}
                        fila(s).
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex min-h-0 shrink-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-xs font-medium text-muted-foreground">
                      2. Tenants global de la rama (alcance)
                    </Label>
                    {filteredTenantGlobales.length > 0 ? (
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 border-border bg-background text-[10px] text-foreground"
                          disabled={loading || saIdsMarcados.length === 0}
                          onClick={() => selectAllTenantGlobalVisible(true)}
                        >
                          {needleTenantGlobal.trim() ? 'Marcar visibles' : 'Marcar todos'}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-[10px]"
                          disabled={loading || saIdsMarcados.length === 0}
                          onClick={() => selectAllTenantGlobalVisible(false)}
                        >
                          Ninguno
                        </Button>
                      </div>
                    ) : null}
                  </div>
                  <Input
                    value={needleTenantGlobal}
                    onChange={(e) => setNeedleTenantGlobal(e.target.value)}
                    placeholder="Filtrar tenant global por codigo, id o etiqueta..."
                    disabled={loading || saIdsMarcados.length === 0}
                    className="h-8 text-xs"
                  />
                  {saIdsMarcados.length > 0 ? (
                    <p className="text-[10px] leading-relaxed text-muted-foreground">
                      SA marcados: <span className="font-semibold">{saIdsMarcados.length}</span>
                      {meta?.inventarioFormulariosModoAlcance ? ` · modo ${meta.inventarioFormulariosModoAlcance}` : ''}
                      {meta?.totalTenantGlobalEnRama != null
                        ? ` · ${meta.totalTenantGlobalEnRama} tenant global(es) en union`
                        : ''}
                      {filteredUsuarios.length > 0 ? ` · ${filteredUsuarios.length} usuario(s) en union` : ''}
                      {(meta?.inventarioFormulariosModoAlcance === 'jwt_sa' ||
                        meta?.inventarioFormulariosModoAlcance === 'jwt_tg') &&
                      (meta?.filtroCorporativoCountersActivo ? (
                        <span className="ml-1 text-muted-foreground">
                          · JWT / counters: hay filas con <code className="rounded bg-muted px-0.5">corporativo</code> → SA acotados a
                          counters+corporativo.
                        </span>
                      ) : (
                        <span className="ml-1 text-muted-foreground">
                          · JWT / counters: sin corporativo en el ancla del token → parametrizacion libre (SA visibles en jerarquia).
                        </span>
                      ))}
                      {meta?.inventarioFormulariosModoAlcance === 'dios_multi_sa' ? (
                        <span className="ml-1 text-muted-foreground">
                          · DIOS: union de {saIdsMarcados.length} rama(s) SA marcadas.
                        </span>
                      ) : null}
                      {meta?.inventarioFormulariosModoAlcance === 'dios_param' ? (
                        <span className="ml-1 text-muted-foreground">
                          · DIOS: SA seleccionado{' '}
                          {meta?.filtroCorporativoCountersActivo
                            ? 'con corporativo en counters (rama restringida).'
                            : 'sin corporativo en counters (parametrizacion libre en subrama).'}
                        </span>
                      ) : null}
                      {meta?.formulariosFiltradosPorHerencia ? (
                        <span className="ml-1 text-muted-foreground">
                          · Formularios acotados a {meta.totalVistasHerenciaRama ?? 0} vista(s) heredada(s) en la rama.
                        </span>
                      ) : null}
                      {meta?.herenciaVistasVacias ? (
                        <span className="ml-1 text-warning dark:text-warning">
                          · Sin vistas en herencia para esta rama; se muestra catalogo inventario completo.
                        </span>
                      ) : null}
                      {meta?.ejecutorBypassHerencia ? (
                        <span className="ml-1 text-success dark:text-success">
                          · Ejecutor con bypass de herencia (politicas runtime / counters).
                        </span>
                      ) : null}
                      {meta?.tenantGlobalJerarquiaOk ? (
                        <span className="mt-1 block text-success dark:text-success">
                          Jerarquia tenant global: con filas en al menos una rama marcada.
                        </span>
                      ) : (
                        <span className="mt-1 block text-warning dark:text-warning">
                          {saIdsMarcados.length > 1
                            ? 'Sin tenant global en ninguna de las ramas SA marcadas (revisa counters por SA).'
                            : 'Sin tenant global en la rama del SA seleccionado (revisa tenantJerarquiaCountersGlobal).'}
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-[10px] text-muted-foreground">Sin ancla SA todavia.</p>
                  )}
                  <ScrollArea className="h-[min(120px,16vh)] rounded-md border border-border">
                    <div className="space-y-0 p-2">
                      {loading ? (
                        <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          ...
                        </div>
                      ) : filteredTenantGlobales.length === 0 ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">
                          {saIdsMarcados.length === 0
                            ? 'Marca al menos un TenantSuperAdmin para validar tenant global.'
                            : needleTenantGlobal.trim() && tenantGlobales.length > 0
                              ? 'Sin tenant global con ese filtro en la rama marcada.'
                            : saIdsMarcados.length > 1
                              ? `Sin tenant global en las ${saIdsMarcados.length} ramas marcadas.`
                              : 'Sin tenant global en la rama del SA seleccionado.'}
                        </p>
                      ) : (
                        filteredTenantGlobales.map((t) => {
                          const tid = normalizarIdApi(t.iud);
                          const marcado = Boolean(tid && selectedTenantGlobales[tid]);
                          return (
                            <label
                              key={t.iud}
                              className={`flex cursor-pointer items-start gap-2 border-b border-border/50 py-1.5 text-xs last:border-0 ${
                                marcado ? 'rounded bg-primary/5 px-1' : ''
                              }`}
                            >
                              <Checkbox
                                checked={marcado}
                                onCheckedChange={(v) => tid && toggleTenantGlobal(tid, v === true)}
                                className="mt-0.5"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="font-medium text-foreground">{t.label}</span>
                                <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">{t.iud}</span>
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </ScrollArea>
                </div>

                {meta?.inventarioFormulariosModoAlcance === 'jwt_tg' ? (
                  <div className="flex min-h-0 flex-col gap-1">
                    <Label className="text-xs font-medium text-muted-foreground">TenantSuperAdmin (referencia, modo tenant global)</Label>
                    <ScrollArea className="h-[min(100px,14vh)] rounded-md border border-border">
                      <div className="space-y-0 p-2">
                        {filteredTenantSuperAdmins.length === 0 ? (
                          <p className="py-2 text-center text-[10px] text-muted-foreground">Sin datos SA en este modo.</p>
                        ) : (
                          filteredTenantSuperAdmins.map((t) => (
                            <div key={t.iud} className="border-b border-border/40 py-1 text-[10px] last:border-0">
                              {t.label}
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                ) : null}

                {saIdsMarcados.length > 0 ? (
                  <div className="rounded-md border border-dashed border-border/80 bg-muted/15 px-2.5 py-2 text-[10px] leading-relaxed text-muted-foreground">
                    <p className="font-medium text-foreground">Diagnóstico resolución (GET meta)</p>
                    <p className="mt-1">
                      Usuarios rama: <span className="font-semibold text-foreground">{meta?.totalUsuariosRama ?? 0}</span>
                      {' · '}
                      SA canónico:{' '}
                      <code className="rounded bg-muted px-0.5">
                        {meta?.jwtTenantSuperAdminCanonicoId?.slice(-12) || meta?.tenantSuperAdminAnclaId?.slice(-12) || '—'}
                      </code>
                      {meta?.jwtSaDesincronizado ? (
                        <span className="text-warning dark:text-warning"> · JWT SA desincronizado (corregido en canónico)</span>
                      ) : null}
                    </p>
                    <p>
                      Rol parametrizado:{' '}
                      <span className="text-foreground">
                        {meta?.tenantSuperAdminRolParametrizado?.nombre || '—'}{' '}
                        {meta?.tenantSuperAdminRolParametrizado?.id
                          ? `(${meta.tenantSuperAdminRolParametrizado.id.slice(-8)})`
                          : ''}
                      </span>
                      {' · '}
                      Rol sesión: {meta?.rolSesionNombre || '—'}
                      {meta?.rolParametrizadoCoincideSesion ? (
                        <span className="text-success dark:text-success"> · coincide</span>
                      ) : meta?.tenantSuperAdminRolParametrizado?.id ? (
                        <span className="text-warning dark:text-warning"> · no coincide con sesión</span>
                      ) : null}
                    </p>
                    {meta?.diagnosticoRamaUsuarios ? (
                      <p>
                        Regis candidatos: {meta.diagnosticoRamaUsuarios.documentosRegisCandidatos ?? 0}
                        {' · '}
                        rechazados filtro: {meta.diagnosticoRamaUsuarios.rechazadosPorFiltro ?? 0}
                        {' · '}
                        SA en rama: {meta.diagnosticoRamaUsuarios.saIdsEnRama?.length ?? 0}
                        {' · '}
                        TG: {meta.diagnosticoRamaUsuarios.totalTgEnRama ?? 0}
                        {' · '}
                        roles: {meta.diagnosticoRamaUsuarios.totalRolesEnRama ?? 0}
                        {' · '}
                        dueños SA: {meta.diagnosticoRamaUsuarios.propietariosSa?.length ?? 0}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex min-h-[min(240px,32vh)] flex-1 flex-col gap-2 border-t border-border/60 pt-3">
                  <div className="flex shrink-0 flex-wrap items-end justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground">3. Usuarios de la rama (autorizar)</Label>
                      <Input
                        value={needleUsuario}
                        onChange={(e) => setNeedleUsuario(e.target.value)}
                        placeholder="Filtrar por nombre o correo..."
                        disabled={loading || saIdsMarcados.length === 0}
                        className="h-8 text-xs"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 shrink-0 text-[10px]"
                      disabled={loading || saIdsMarcados.length === 0}
                      onClick={() => selectAllUsuariosVisible(true)}
                    >
                      Marcar visibles
                    </Button>
                  </div>
                  <ScrollArea className="h-[min(220px,30vh)] rounded-md border border-border">
                    <div className="space-y-0 p-2">
                      {loading ? (
                        <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          ...
                        </div>
                      ) : filteredUsuarios.length === 0 ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">
                          {saIdsMarcados.length === 0
                            ? 'Marca un TenantSuperAdmin para cargar usuarios de su rama.'
                            : needleUsuario.trim() && usuarios.length > 0
                              ? 'Sin usuarios con ese filtro en la rama marcada.'
                              : 'Sin usuarios en esta rama. Asegura usuarios con rol, tenantId o perfil asociado al tenant seleccionado.'}
                        </p>
                      ) : (
                        filteredUsuarios.map((u) => (
                          <label
                            key={u.iud}
                            className="flex cursor-pointer items-start gap-2 border-b border-border/50 py-1.5 last:border-0"
                          >
                            <Checkbox
                              checked={Boolean(selectedUsuarios[u.iud])}
                              onCheckedChange={(v) => toggleUsuario(u.iud, v === true)}
                              className="mt-0.5"
                            />
                            <span className="min-w-0 flex-1 text-xs">
                              <span className="font-medium text-foreground">{u.nombre}</span>
                              <span className="mt-0.5 block truncate text-muted-foreground">{u.correo}</span>
                              <span className="mt-0.5 block text-[10px] text-muted-foreground">
                                Rol: {u.rol || '—'} · SA: {u.tenantSuperAdmin || '—'}
                                {u.tenantGlobal ? ` · TG: ${u.tenantGlobal}` : ''}
                                {(u as { bypassHerencia?: boolean }).bypassHerencia ? (
                                  <span className="ml-1 text-success dark:text-success">· bypass herencia</span>
                                ) : null}
                              </span>
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </div>
      </div>
  );
}
