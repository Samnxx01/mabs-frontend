import { esAlcanceSuperAdmin, esAlcanceTenantGlobal } from '@/app/services/acceso/alcanceUsuarios';
import AlcanceGeneracionesButton from '../components/AlcanceGeneracionesButton';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Loader2, Plus, RefreshCw, AlertCircle, Pencil, Trash2, GitBranch, Percent, Users, Download, Upload } from 'lucide-react';
import { GovernedButton, MULTILEVEL_ACTION_IDS } from '@/app/presentation/actions';
import AlcanceTenantsMultinivelDialog from './AlcanceTenantsMultinivelDialog';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import DataTable from '@/app/presentation/components/admin/DataTable';
import { useParametrizacionGenyProcent } from './hooks/useParametrizacionGenyProcent';
import { NivelGeneracion, GEN_BADGE, GEN_DOT, GEN_ROL, fmtPct, Props, ORIGEN_LABEL } from './hooks/parametrizacionGenyProcentTipos';
export type { AlcanceMultinivel } from './hooks/parametrizacionGenyProcentTipos';

// ─── Types ────────────────────────────────────────────────────────────────────

export default function ParametrizacionGenyProcent(props: Props) {
  const { scope = 'SUPER_ADMIN', onAlcanceGuardado } = props;
  const {
    inputImportRef,
    estadoSocket,
    conAlcanceTenant,
    puedeEditar,
    puedeCrearEliminar,
    puedePersonalizar,
    puedeImportar,
    cargarNiveles,
    abrirCrear,
    handleCrear,
    handlePersonalizar,
    handleExportar,
    handleArchivoSeleccionado,
    confirmarImportacion,
    abrirEditar,
    handleGuardarEdicion,
    handleEliminar,
    maxAlcanzado,
    siguienteGen,
    nivelesConComision,
    etiquetaDestinoImport,
    paginaActual,
    filasPagina,
    alcanceDialogOpen,
    setAlcanceDialogOpen,
    setPagina,
    filasPorPagina,
    setFilasPorPagina,
    ultimaActualizacion,
    ultimoAvisoRecibido,
    importPendiente,
    setImportPendiente,
    importando,
    importTerminado,
    setImportTerminado,
    saActorId,
    destinoImport,
    setDestinoImport,
    origen,
    propios,
    maxGeneracion,
    politicaNiveles,
    crearAbierto,
    setCrearAbierto,
    pctCrear,
    setPctCrear,
    puedeAgregarGeneracion,
    esDiosRaiz,
    personalizando,
    niveles,
    loading,
    creando,
    errorMsg,
    modalAbierto,
    setModalAbierto,
    formEditar,
    setFormEditar,
    loadingEditar,
    eliminandoId,
  } = useParametrizacionGenyProcent(props);

  const columnasNiveles = [
    {
      field: 'GeneracionLevel',
      headerName: 'Generación',
      render: (n: NivelGeneracion) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${GEN_BADGE[n.GeneracionLevel] ?? GEN_BADGE[4]}`}>
          Gen{n.GeneracionLevel}
        </span>
      ),
    },
    { field: 'NombreLevel', headerName: 'Nombre' },
    {
      field: 'porcentaje',
      headerName: '% Comisión',
      render: (n: NivelGeneracion) => (<span className="font-mono font-semibold text-foreground">{fmtPct(n.porcentaje)}</span>),
    },
    {
      field: 'rol',
      headerName: 'Rol en red',
      render: (n: NivelGeneracion) => (
        <span className="text-muted-foreground">
          {n.GeneracionLevel === 4 && maxGeneracion === null
            ? 'Nivel 4'
            : (GEN_ROL[n.GeneracionLevel] ?? `Nivel ${n.GeneracionLevel}`)}
        </span>
      ),
    },
    {
      field: 'acciones',
      headerName: 'Acciones',
      align: 'center' as const,
      render: (n: NivelGeneracion) => {
        const isEliminando = eliminandoId === n.iud;
        return (
          <div className="flex items-center justify-center gap-1">
            <AuditoriaCrudButton
              entidad="NIVEL_REFERIDO"
              entidadId={adminEntityIdForPath(adminEntityId(n))}
              titulo={`Auditoría de ${n.NombreLevel}`}
            />
            {!puedeEditar && <span className="text-[11px] text-muted-foreground">—</span>}
            {puedeEditar && (
              <button
                onClick={() => abrirEditar(n)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title="Editar"
              >
                <Pencil className="w-3 h-3" />
                Editar
              </button>
            )}
            {puedeCrearEliminar && (
              <button
                onClick={() => handleEliminar(n.iud, n.NombreLevel)}
                disabled={isEliminando}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-destructive hover:text-destructive hover:bg-destructive/10 dark:hover:bg-destructive/30 transition-colors disabled:opacity-50"
                title="Eliminar"
              >
                {isEliminando ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                Eliminar
              </button>
            )}
          </div>
        );
      },
    },
  ];


  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      <Card className="border border-border/50 shadow-sm">

        {/* Header */}
        <CardHeader className="pb-4 px-6 pt-5 border-b border-border/40">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <GitBranch className="w-4 h-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-sm font-semibold text-foreground">
                  Parametrización de Generaciones y Porcentajes
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Define los niveles del sistema multinivel y sus porcentajes de comisión.
                </p>
              </div>
            </div>
            <button
              onClick={cargarNiveles}
              disabled={loading}
              className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
              title="Recargar"
            >
              {loading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <RefreshCw className="w-4 h-4" />
              }
            </button>
          </div>
        </CardHeader>

        <CardContent className="px-6 py-5 space-y-5">

          {/* Error */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg text-xs border bg-destructive/10 dark:bg-destructive/30 text-destructive dark:text-destructive border-destructive/20 dark:border-destructive">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Origen de los niveles: propios del tenant o heredados */}
          {(conAlcanceTenant || esAlcanceTenantGlobal(scope)) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant={propios ? 'secondary' : 'outline'}>{ORIGEN_LABEL[origen]}</Badge>
              {!propios && (
                <span className="text-muted-foreground">
                  Heredados: se usan los {origen === 'TENANT_SUPERADMIN' ? 'de tu SuperAdmin' : 'globales'} hasta que personalices los tuyos.
                </span>
              )}
            </div>
          )}

          {/* Contador + Botón crear */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Percent className="w-3.5 h-3.5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                Niveles configurados:
                <span className="font-semibold text-foreground ml-1">
                  {niveles.length}
                </span>
              </p>
              {/* Estado del tiempo real: verde = conectado; ámbar = reconectando; rojo = sin conexión (se refresca cada 20 s). */}
              <span
                data-testid="estado-tiempo-real"
                className="inline-flex items-center gap-1.5 rounded-full border border-foreground/20 px-2 py-0.5 text-[11px] text-foreground"
                title={[
                  estadoSocket === 'connected'
                    ? 'Conectado: los cambios de otros usuarios llegan al instante.'
                    : 'Sin conexión en tiempo real: la tabla se actualiza cada 20 s y al volver a la pestaña.',
                  ultimaActualizacion ? `Última consulta: ${ultimaActualizacion.toLocaleTimeString('es-CO')}` : '',
                  ultimoAvisoRecibido ? `Último aviso recibido: ${ultimoAvisoRecibido.toLocaleTimeString('es-CO')}` : 'Aún no se ha recibido ningún aviso.',
                ].filter(Boolean).join('\n')}
              >
                <span className={`h-2 w-2 rounded-full ${estadoSocket === 'connected' ? 'bg-green-600' : estadoSocket === 'connecting' ? 'bg-amber-500 animate-pulse' : 'bg-red-600'}`} />
                {estadoSocket === 'connected' ? 'Tiempo real activo' : estadoSocket === 'connecting' ? 'Reconectando…' : 'Tiempo real inactivo'}
                {ultimaActualizacion && (
                  <span className="text-muted-foreground"> · {ultimaActualizacion.toLocaleTimeString('es-CO')}</span>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
            {esAlcanceSuperAdmin(scope) && (
              <GovernedButton
                actionId={MULTILEVEL_ACTION_IDS.MANAGE_TENANT_SCOPE}
                type="button"
                size="sm"
                variant="outline"
                className="gap-2 h-8 text-xs"
                onClick={() => setAlcanceDialogOpen(true)}
              >
                <Users className="w-3.5 h-3.5" />
                Dar alcance SA / TG
              </GovernedButton>
            )}
            <GovernedButton
              actionId={MULTILEVEL_ACTION_IDS.EXPORT_LEVELS}
              type="button" size="sm" variant="outline" className="gap-2 h-8 text-xs"
              disabled={loading || niveles.length === 0}
              onClick={handleExportar}
            >
              <Download className="w-3.5 h-3.5" />
              Exportar
            </GovernedButton>
            {puedeImportar && (
              <>
                <input ref={inputImportRef} type="file" accept="application/json,.json" className="hidden"
                  onChange={(e) => void handleArchivoSeleccionado(e)} />
                <GovernedButton
                  actionId={MULTILEVEL_ACTION_IDS.IMPORT_LEVELS}
                  type="button" size="sm" variant="outline" className="gap-2 h-8 text-xs"
                  disabled={importando}
                  onClick={() => inputImportRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Importar
                </GovernedButton>
              </>
            )}
            {puedePersonalizar && (
              <Button size="sm" onClick={handlePersonalizar} disabled={personalizando} className="gap-2 h-8 text-xs">
                {personalizando && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Personalizar niveles
              </Button>
            )}
            {!puedePersonalizar && !puedeCrearEliminar && (
              <Badge variant="secondary" className="text-xs">
                {puedeEditar
                  ? 'Puedes editar · sin permiso para crear o eliminar niveles'
                  : 'Solo lectura · sin permiso para editar'}
              </Badge>
            )}
            {/* El botón de crear siempre se muestra; se deshabilita cuando no aplica. */}
            {esDiosRaiz && <AlcanceGeneracionesButton modulo="referidos" onSaved={cargarNiveles} />}
            {puedeAgregarGeneracion && (<GovernedButton actionId="multilevel.generations.create"
              size="sm"
              onClick={abrirCrear}
              disabled={creando || maxAlcanzado || !puedeCrearEliminar}
              title={maxAlcanzado
                ? `Ya existe el máximo de generaciones (Gen${maxGeneracion})`
                : !puedeCrearEliminar ? 'No tienes alcance para crear niveles' : undefined}
              className="gap-2 h-8 text-xs"
            >
              {creando
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <Plus className="w-3.5 h-3.5" />
              }
              Crear Gen{siguienteGen}
            </GovernedButton>)}
            {/* Indicador del tope de generaciones de tu rol (visible siempre junto al botón de crear). */}
            {maxGeneracion === null ? (
              <Badge variant="secondary" className="text-[11px]" title={politicaNiveles ? `Política ${politicaNiveles}: sin tope de generaciones` : 'Tu rol no tiene un tope de generaciones definido'}>
                {esDiosRaiz ? 'DIOS raíz · ' : ''}sin límite de generaciones
              </Badge>
            ) : (
              <span className="text-[11px] text-muted-foreground" title={politicaNiveles ? `Política ${politicaNiveles}` : undefined}>
                Máximo permitido: Gen{maxGeneracion}
              </span>
            )}
            </div>
          </div>

          <Separator />

          {/* Tabla */}
          <DataTable
            loading={loading && niveles.length === 0}
            minWidth="720px"
            minHeight="120px"
            columns={columnasNiveles}
            data={filasPagina}
            emptyMessage={(
              <span className="flex flex-col items-center gap-2 py-4">
                <GitBranch className="w-7 h-7 text-muted-foreground/30" />
                <span className="text-xs">
                  No hay niveles configurados. Crea el primero (Gen0){puedeImportar ? ' o importa un archivo.' : '.'}
                </span>
              </span>
            )}
            pagination={{
              page: paginaActual,
              pageSize: filasPorPagina,
              total: niveles.length,
              pageSizeOptions: [5, 10, 25],
              onPageChange: setPagina,
              onPageSizeChange: (n) => { setFilasPorPagina(n); setPagina(1); },
            }}
          />

          {/* Resumen de distribución */}
          {nivelesConComision.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-foreground">
                  Distribución al registrarse un nuevo referido
                </p>
                <p className="text-xs text-muted-foreground">
                  El sistema recorre el árbol hacia arriba asignando comisiones por generación.
                </p>
                <div className="flex flex-wrap gap-2">
                  {nivelesConComision.map(n => (
                    <div
                      key={n.iud}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50 bg-muted/20"
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${GEN_DOT[n.GeneracionLevel] ?? 'bg-muted-foreground'}`} />
                      <span className="text-[11px] font-medium text-foreground">
                        {n.NombreLevel}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-foreground">
                        {fmtPct(n.porcentaje)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Confirmación de importación: indica qué tenant se actualiza */}
      <Dialog open={!!importPendiente} onOpenChange={(v) => { if (!v && !importando) setImportPendiente(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">Importar niveles</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <p>
              Se actualizarán los niveles de <strong>{etiquetaDestinoImport}</strong> con{' '}
              <strong>{importPendiente?.filas.length}</strong> generación(es) del archivo{' '}
              <span className="text-muted-foreground">{importPendiente?.archivo}</span>.
            </p>
            {/* Sin tenant elegido: el destino por defecto es mi TenantSuperAdmin; se puede importar como globales. */}
            {!conAlcanceTenant && saActorId && (
              <fieldset className="space-y-1.5 rounded-md border p-2">
                <legend className="px-1 text-xs font-medium">Destino de la importación</legend>
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input type="radio" name="destino-import" className="mt-1"
                    checked={destinoImport === 'MI_SA'} onChange={() => setDestinoImport('MI_SA')} />
                  <span>
                    Mi TenantSuperAdmin
                    <span className="block text-[11px] text-muted-foreground">Los niveles quedan con tu SuperAdmin; sus TenantGlobal los heredan.</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input type="radio" name="destino-import" className="mt-1"
                    checked={destinoImport === 'GLOBAL'} onChange={() => setDestinoImport('GLOBAL')} />
                  <span>
                    Niveles globales
                    <span className="block text-[11px] text-muted-foreground">Sin SuperAdmin (null): son los que usan hoy las comisiones y el registro.</span>
                  </span>
                </label>
              </fieldset>
            )}
            <p className="text-xs text-muted-foreground">
              Las generaciones existentes se actualizan (nombre y porcentaje) y las que falten se crean.
              No se elimina ningún nivel que no venga en el archivo.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportPendiente(null)} disabled={importando}>Cancelar</Button>
            <Button onClick={() => void confirmarImportacion()} disabled={importando}>
              {importando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Importar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tras importar: ofrece dar alcance a los tenants */}
      <Dialog open={!!importTerminado} onOpenChange={(v) => { if (!v) setImportTerminado(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">Importación completada</DialogTitle>
          </DialogHeader>
          <p className="text-sm">
            {importTerminado?.creados} nivel(es) creado(s) y {importTerminado?.actualizados} actualizado(s)
            en <strong>{importTerminado?.destino}</strong>.
            {esAlcanceSuperAdmin(scope) ? ' ¿Quieres dar alcance a los tenants ahora?' : ''}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportTerminado(null)}>Cerrar</Button>
            {esAlcanceSuperAdmin(scope) && (
              <Button onClick={() => { setImportTerminado(null); setAlcanceDialogOpen(true); }}>
                Dar alcance SA / TG
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlcanceTenantsMultinivelDialog
        open={alcanceDialogOpen}
        onOpenChange={setAlcanceDialogOpen}
        onSaved={onAlcanceGuardado}
      />

      {/* Modal editar */}
      <Dialog open={modalAbierto} onOpenChange={setModalAbierto}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <Pencil className="w-4 h-4 text-primary" />
              Editar nivel de generación
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">

            {errorMsg && (
              <div className="flex items-start gap-2 px-3 py-2 rounded-lg text-xs border bg-destructive/10 dark:bg-destructive/30 text-destructive dark:text-destructive border-destructive/20 dark:border-destructive">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Nombre */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground flex items-center gap-1">
                Nombre del nivel
                <span className="text-destructive">*</span>
              </Label>
              <Input
                placeholder="Gen1"
                value={formEditar.NombreLevel}
                onChange={e => setFormEditar(p => ({ ...p, NombreLevel: e.target.value }))}
                className="h-9 text-sm"
              />
            </div>

            {/* Porcentaje */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground flex items-center gap-1">
                Porcentaje de comisión
                <Badge variant="outline" className="text-[10px] py-0 font-normal ml-1">%</Badge>
              </Label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="25"
                  value={formEditar.porcentaje}
                  onChange={e => {
                    const valor = e.target.value;
                    if (/^\d*(?:[.,]\d*)?$/.test(valor) && (valor === '' || valor === '.' || valor === ',' || Number(valor.replace(',', '.')) <= 100)) {
                      setFormEditar(p => ({ ...p, porcentaje: valor }));
                    }
                  }}
                  className="h-9 text-sm pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground select-none">
                  %
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Ingresa el valor como porcentaje. Ejemplo: <span className="font-mono font-medium">25</span> para 25%.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="ghost" size="sm"
              onClick={() => setModalAbierto(false)}
              disabled={loadingEditar}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleGuardarEdicion}
              disabled={loadingEditar}
              className="gap-2"
            >
              {loadingEditar
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <RefreshCw className="w-3.5 h-3.5" />
              }
              Guardar cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={crearAbierto} onOpenChange={(abierto) => { if (!creando) setCrearAbierto(abierto); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Plus className="w-4 h-4 text-primary" />
              Crear Gen{siguienteGen}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label htmlFor="pct-crear-nivel" className="text-xs font-medium text-foreground flex items-center gap-1">
              Porcentaje de comisión
              <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                id="pct-crear-nivel"
                type="text"
                inputMode="decimal"
                placeholder="Ej. 25"
                autoFocus
                value={pctCrear}
                onChange={e => {
                  const valor = e.target.value;
                  if (/^\d*(?:[.,]\d*)?$/.test(valor) && (valor === '' || valor === '.' || valor === ',' || Number(valor.replace(',', '.')) <= 100)) {
                    setPctCrear(valor);
                  }
                }}
                onKeyDown={e => { if (e.key === 'Enter') void handleCrear(); }}
                disabled={creando}
                className="h-9 text-sm pr-8"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground select-none">%</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Obligatorio: el sistema no asigna porcentajes por defecto. Ejemplo: <span className="font-mono font-medium">25</span> para 25%.
            </p>
          </div>
          <DialogFooter className="gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setCrearAbierto(false)} disabled={creando}>Cancelar</Button>
            <Button size="sm" onClick={() => void handleCrear()} disabled={creando || pctCrear.trim() === ''} className="gap-2">
              {creando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Crear
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

}
