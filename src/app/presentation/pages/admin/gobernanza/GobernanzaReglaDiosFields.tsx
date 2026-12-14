import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';
import type { EndpointSpec } from './parametrosGobernanzaTypes';
import { getEntityId } from './parametrosGobernanzaPureHelpers';
import { DiosReglaRecursosJerarquiaPanel } from './DiosReglaRecursosJerarquiaPanel';
import { esRolDiosRecortado } from '@/app/utils/esDios';
import { alternarIds, calcularTablaReglaDios, contarMarcados, idsAlSeleccionarTodas } from '@/app/services/gobernanza/formulario/tablaReglaDios';

/** Recursos y acciones de la regla DIOS, con el mismo estado de filtro de su formulario. */
export function GobernanzaReglaDiosFields({ endpoint, filtroRutasDios, setFiltroRutasDios }: {
  endpoint: EndpointSpec;
  filtroRutasDios: string;
  setFiltroRutasDios: React.Dispatch<React.SetStateAction<string>>;
}) {
  const {
    acciones,
    diosRecursosByFormId,
    diosRecursosJerarquiaFlat,
    diosRecursosJerarquiaLoading,
    diosRecursosJerarquiaTree,
    diosReglaAccionesSeleccion,
    diosReglaRecursosSeleccion,
    jerarquiaSaCounters,
    ruleCatalog,
    rutasJerarquia,
    tenantGlobalActor,
    vistas,
    saJerarquiaConCorporativo,
    esJwtSoloTenantSuperAdmin,
    scopeJwtSaAlcanceJerarquiaValidado,
    saJerarquiaTieneCorporativoEnCountersEfectivo,
    setDiosReglaAccionesSeleccion,
    setDiosReglaRecursosSeleccion,
    getDiosReglaTenantsSel,
    getFieldValue,
    modoSoloLecturaReglasDios,
  } = useParametrosGobernanzaCtx();
  return <>
      {(endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') ? (() => {
        const {
          soloLecturaDios,
          acotarPorRegla,
          etiquetaReglaRol,
          mostrarTablaRutasArbolDios,
          tableRows,
          rowsFromGetSorted,
          recursosMostrar,
          recursosJerarquiaTree,
          accionesMostrar,
          mostrarBloqueTablaReferenciaCorp,
        } = calcularTablaReglaDios({
          endpoint,
          tenantGlobalActor,
          getDiosReglaTenantsSel,
          getFieldValue,
          ruleCatalog,
          jerarquiaSaCounters,
          modoSoloLecturaReglasDios,
          esJwtSoloTenantSuperAdmin,
          saJerarquiaConCorporativo,
          rutasJerarquia,
          diosRecursosJerarquiaFlat,
          diosRecursosByFormId,
          vistas,
          diosReglaRecursosSeleccion,
          diosRecursosJerarquiaTree,
          acciones,
        });
        return (
          <div className="space-y-2">
            {soloLecturaDios ? (
              <div className="rounded-md border border-warning/20 bg-warning/10 px-3 py-2 text-xs text-warning-foreground">
                <span className="font-semibold">Modo referencia (jerarquía con corporativo): </span>
                vistas y acciones acotadas a la regla DIOS parametrizada para tu tenantSuperAdmin. Ejecutar está deshabilitado; el servidor también bloquea crear/sincronizar totales en este perfil.
              </div>
            ) : scopeJwtSaAlcanceJerarquiaValidado && esRolDiosRecortado(tenantGlobalActor?.rol) ? (
              <div className="rounded-md border border-success/20 bg-success/10 px-3 py-2 text-xs text-success-foreground">
                Alcance JWT validado en{' '}
                <code className="rounded bg-card/80 px-1">tenantJerarquiaCounter</code>. Puedes crear la regla DIOS y
                usar &quot;Sincronizar regla DIOS&quot; para alinear todas las vistas activas (el servidor valida configs NVL y rama).
              </div>
            ) : esJwtSoloTenantSuperAdmin && !scopeJwtSaAlcanceJerarquiaValidado ? (
              <div className="rounded-md border border-warning/20 bg-warning/10 px-3 py-2 text-xs text-warning-foreground">
                {saJerarquiaTieneCorporativoEnCountersEfectivo === undefined
                  ? 'Validando scope JWT… Recarga datos API si los botones no se habilitan.'
                  : 'Jerarquía con corporativo en counters: botones deshabilitados (solo referencia de la regla parametrizada).'}
              </div>
            ) : null}
            {mostrarBloqueTablaReferenciaCorp ? (
              <div className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="border-b border-border bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground">
                  Regla DIOS — vista desde GET <code className="rounded bg-muted px-1">/api/config/tenant/listar/reglas</code> ({tableRows.length} filas
                  {rowsFromGetSorted.length ? ' · recurso de la regla' : ' · sin recurso en regla; árbol acotado'})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead className="sticky top-0 bg-muted text-foreground">
                      <tr>
                        <th className="px-3 py-2">Nombre</th>
                        <th className="px-3 py-2">Tipo nodo</th>
                        <th className="px-3 py-2">Acciones asociadas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tableRows.map((row, idx) => (
                        <tr key={getEntityId(row) || `cre-${idx}`} className="border-t border-border/80">
                          <td className="px-3 py-2">{row.name}</td>
                          <td className="px-3 py-2">{row.tipo}</td>
                          <td className="max-w-md px-3 py-2 text-[11px] text-muted-foreground">{row.accionesText}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
            {(endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') &&
            !soloLecturaDios &&
            mostrarTablaRutasArbolDios &&
            recursosMostrar.length > 0 ? (
              <div className="overflow-hidden rounded-lg border border-dashed border-primary/30 bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/50 px-3 py-2">
                  <div className="text-[11px] font-semibold text-foreground">
                    Recursos parametrizables (vistas/rutas){' '}
                    {endpoint.id === 'tenant-crear-dios-reglas' ? `para crear la regla ${etiquetaReglaRol}` : '— vista previa / filtro (PUT sincroniza todas las rutas activas en servidor)'} (
                    {contarMarcados(recursosMostrar, diosReglaRecursosSeleccion[endpoint.id])} / {recursosMostrar.length}
                    {acotarPorRegla ? ' · techo regla' : ''}
                    {diosRecursosJerarquiaTree.length ? ' · jerarquía countertiponodorutas' : ''})
                  </div>
                  <Input
                    value={filtroRutasDios}
                    onChange={(e) => setFiltroRutasDios(e.target.value)}
                    placeholder="Filtrar rutas por nombre o ruta…"
                    className="h-7 w-full max-w-xs text-[11px]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px]"
                      onClick={() =>
                        setDiosReglaRecursosSeleccion((p) => ({
                          ...p,
                                          [endpoint.id]: idsAlSeleccionarTodas(p[endpoint.id], recursosMostrar, filtroRutasDios),
                        }))
                      }
                    >
                      Seleccionar todas
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px]"
                      onClick={() => setDiosReglaRecursosSeleccion((p) => ({ ...p, [endpoint.id]: [] }))}
                    >
                      Limpiar
                    </Button>
                  </div>
                </div>
                <div className="max-h-72 overflow-y-auto px-3 py-2">
                  <DiosReglaRecursosJerarquiaPanel
                    tree={recursosJerarquiaTree}
                    flatFallback={recursosMostrar.map((r) => ({
                      _id: r._id,
                      name: r.name,
                      path: r.path,
                      tipo: r.tipo,
                    }))}
                    seleccionados={diosReglaRecursosSeleccion[endpoint.id] ?? []}
                    onChangeSeleccion={(ids) =>
                      setDiosReglaRecursosSeleccion((prev) => ({ ...prev, [endpoint.id]: ids }))
                    }
                    onToggleIds={(ids, on) =>
                      setDiosReglaRecursosSeleccion((prev) => ({ ...prev, [endpoint.id]: alternarIds(prev[endpoint.id], ids, on) }))
                    }
                    disabled={soloLecturaDios}
                    search={filtroRutasDios}
                    loading={diosRecursosJerarquiaLoading && !diosRecursosJerarquiaTree.length}
                  />
                </div>
              </div>
            ) : null}
            {accionesMostrar.length > 0 ? (
              endpoint.id === 'tenant-crear-dios-reglas' && !modoSoloLecturaReglasDios(endpoint) ? (
                <div className="overflow-hidden rounded-lg border border-dashed border-primary/30 bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/50 px-3 py-2">
                    <div className="text-[11px] font-semibold text-foreground">
                      Acciones parametrizables para la regla {etiquetaReglaRol} ({(diosReglaAccionesSeleccion['tenant-crear-dios-reglas'] ?? []).length} / {accionesMostrar.length}
                      {acotarPorRegla ? ' · techo regla' : ''})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-[11px]"
                        onClick={() =>
                          setDiosReglaAccionesSeleccion((p) => ({
                            ...p,
                            'tenant-crear-dios-reglas': accionesMostrar.map((a) => a.id),
                          }))
                        }
                      >
                        Seleccionar todas
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-[11px]"
                        onClick={() => setDiosReglaAccionesSeleccion((p) => ({ ...p, 'tenant-crear-dios-reglas': [] }))}
                      >
                        Limpiar
                      </Button>
                    </div>
                  </div>
                  <div className="px-3 py-2">
                    {accionesMostrar.map((a) => {
                      const checked = (diosReglaAccionesSeleccion['tenant-crear-dios-reglas'] ?? []).includes(a.id);
                      return (
                        <label key={a.id} className="mb-1.5 flex cursor-pointer items-center gap-2 text-xs text-foreground">
                          <input
                            type="checkbox"
                            className="accent-primary"
                            checked={checked}
                            onChange={(e) => {
                              const on = e.target.checked;
                              setDiosReglaAccionesSeleccion((prev) => {
                                const k = 'tenant-crear-dios-reglas';
                                return { ...prev, [k]: alternarIds(prev[k], [a.id], on) };
                              });
                            }}
                          />
                          <span>
                            {a.label}
                            {a.method ? <span className="text-muted-foreground"> ({a.method})</span> : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-dashed border-border bg-muted/30">
                  <div className="border-b border-border/80 bg-muted/50 px-3 py-1.5 text-[11px] font-semibold text-foreground">
                    Catálogo de acciones ({accionesMostrar.length}
                    {acotarPorRegla ? ' · heredables según regla' : ''})
                  </div>
                  <div className="px-3 py-2 text-[11px] text-muted-foreground">
                    {accionesMostrar.map((a) => (
                      <span key={a.id} className="mr-2 inline-block rounded bg-card px-1.5 py-0.5">
                        {a.label}{a.method ? ` (${a.method})` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )
            ) : null}
            <p className="text-xs text-muted-foreground">
              {acotarPorRegla
                ? `Vista previa acotada al techo de la regla ${etiquetaReglaRol} (recurso / accionesUsu) aplicable al Tenant SuperAdmin elegido (GET listar reglas cuando hay recurso persistido).`
                : mostrarTablaRutasArbolDios && endpoint.id === 'tenant-crear-dios-reglas' && !soloLecturaDios
                  ? 'El POST envía dominio, securityPlatform, alcances (tenants SA y usuarios opcionales), recursosSeleccionadas y accionesSeleccionadas. Las políticas runtime se validan al guardar (roles del tenant vs. políticas parametrizadas).'
                : mostrarTablaRutasArbolDios && endpoint.id === 'tenant-actualizar-dios-reglas' && !soloLecturaDios
                  ? 'Elige Tenant SuperAdmin: el PUT sincroniza todas las rutas y acciones activas para esa regla. Los checks de recursos filtran qué formularios se envían.'
                : mostrarTablaRutasArbolDios
                  ? 'Sin fila con corporativo en tenantJerarquiaCounter para tu SA: tabla con datos de GET listar reglas cuando la regla ya tiene recurso; si no, vista desde el árbol.'
                  : soloLecturaDios
                    ? 'Con corporativo en counters: solo referencia desde GET listar reglas (tabla compacta), sin el árbol completo de creación.'
                    : 'La regla DIOS en el servidor sigue la política de creación/sincronización según tu jerarquía.'}
            </p>
          </div>
        );
      })() : null}
  </>;
}
