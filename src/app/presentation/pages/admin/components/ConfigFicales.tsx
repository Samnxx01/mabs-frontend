import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { BookOpenCheck, CalendarDays, CheckCircle2, FileText, Layers, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { type InventarioLibroFiscalConfig } from '@/app/services/inventarioService';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import InventarioLibroFiscalCatalogoTenantModal from './InventarioLibroFiscalCatalogoTenantModal';
import InventarioLibroFiscalFormatosModal from './InventarioLibroFiscalFormatosModal';
import { monedaCodigo, monedaId, monedaLabel } from '../inventario/monedaInventarioDraft';
import { useConfigFicales } from './hooks/useConfigFicales';
import { ConfigFicalesProps, FORMATOS, previewConsecutivo } from './hooks/configFicalesTipos';

export default function ConfigFicales(props: ConfigFicalesProps): React.ReactElement {
  const {
    tiposLibroActivos,
    periodicidadesActivas,
    monedasActivas,
    monedasPorId,
    catalogosListos,
    configActiva,
    periodoActivo,
    savingContable,
    periodosOpciones,
    setPeriodoActivo,
    cargarCatalogos,
    patchDraft,
    limpiarDraft,
    agregarOActualizar,
    editar,
    eliminar,
    toggleActivo,
    abrirFormatos,
    guardar,
    cerrarPeriodoSeleccionado,
    activos,
    monedaNombre,
    rows,
    draft,
    catalogoTenantModal,
    setCatalogoTenantModal,
    loading,
    saving,
    savingPeriodo,
    error,
    formatosLibro,
    setFormatosLibro,
  } = useConfigFicales(props);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            Configuracion contable
          </CardTitle>
          <CardDescription>Periodos contables cerrados.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Periodo a cerrar</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={periodoActivo || undefined}
                disabled={savingContable || periodosOpciones.length === 0}
                onValueChange={(value) => setPeriodoActivo(value)}
              >
                <SelectTrigger className="h-9 w-[9.5rem]">
                  <SelectValue placeholder="YYYY-MM" />
                </SelectTrigger>
                <SelectContent>
                  {periodosOpciones.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 shrink-0"
                disabled={savingContable || !periodoActivo}
                title="Cerrar periodo seleccionado"
                aria-label="Cerrar periodo seleccionado"
                onClick={() => void cerrarPeriodoSeleccionado()}
              >
                {savingPeriodo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              </Button>
            </div>
            {periodosOpciones.length === 0 ? (
              <p className="text-xs text-muted-foreground">No hay periodos pendientes por cerrar.</p>
            ) : null}
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Periodos cerrados</p>
            <div className="flex flex-wrap gap-2">
              {(configActiva?.periodosCerrados || []).length > 0 ? (
                configActiva?.periodosCerrados.map((item) => <Badge key={item} variant="secondary">{item}</Badge>)
              ) : (
                <p className="text-sm text-muted-foreground">No hay periodos cerrados.</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
      <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <BookOpenCheck className="h-5 w-5" />
            Libros fiscales
          </CardTitle>
          <CardDescription>
            Primero parametriza tipos de libro y periodicidades; luego crea y guarda cada libro fiscal.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setCatalogoTenantModal('tipos-libro')}>
            <Layers className="h-4 w-4" />
            Tipos libro
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setCatalogoTenantModal('periodicidades')}>
            <CalendarDays className="h-4 w-4" />
            Periodicidades
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => abrirFormatos()}>
            <FileText className="h-4 w-4" />
            Formatos
          </Button>
          <Badge variant="secondary" className="rounded-md">
            {activos}/{rows.length} activos
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {error ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        {!catalogosListos ? (
          <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-warning dark:text-warning">
            Parametriza al menos un tipo de libro, una periodicidad y una moneda activa antes de crear o guardar libros fiscales.
          </div>
        ) : null}

        <div className="grid gap-4 rounded-md border border-border bg-muted/30 p-4 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>Codigo *</Label>
            <Input value={draft.codigo} onChange={(event) => patchDraft({ codigo: event.target.value })} placeholder="LIBRO_INVENTARIO" />
          </div>
          <div className="space-y-2 lg:col-span-2">
            <Label>Nombre *</Label>
            <Input value={draft.nombre} onChange={(event) => patchDraft({ nombre: event.target.value })} placeholder="Libro fiscal de inventario" />
          </div>
          <div className="space-y-2">
            <Label>Anio fiscal *</Label>
            <Input inputMode="numeric" value={draft.anioFiscal} onChange={(event) => patchDraft({ anioFiscal: Number(event.target.value) })} />
          </div>
          <div className="space-y-2">
            <Label>Tipo libro</Label>
            <Select
              value={draft.tipoLibro || undefined}
              disabled={!tiposLibroActivos.length}
              onValueChange={(value) => patchDraft({ tipoLibro: value })}
            >
              <SelectTrigger><SelectValue placeholder="Parametriza tipos de libro" /></SelectTrigger>
              <SelectContent>
                {tiposLibroActivos.map((tipo) => (
                  <SelectItem key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Periodicidad</Label>
            <Select
              value={draft.periodicidad || undefined}
              disabled={!periodicidadesActivas.length}
              onValueChange={(value) => patchDraft({ periodicidad: value })}
            >
              <SelectTrigger><SelectValue placeholder="Parametriza periodicidades" /></SelectTrigger>
              <SelectContent>
                {periodicidadesActivas.map((periodo) => (
                  <SelectItem key={periodo.codigo} value={periodo.codigo}>{periodo.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Formato</Label>
            <Select value={draft.formato} onValueChange={(value) => patchDraft({ formato: value as InventarioLibroFiscalConfig['formato'] })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {FORMATOS.map((formato) => <SelectItem key={formato} value={formato}>{formato}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Moneda</Label>
            <Select
              value={draft.monedaId || undefined}
              disabled={!monedasActivas.length}
              onValueChange={(value) => {
                const moneda = monedasPorId.get(value);
                patchDraft({ monedaId: value, moneda: moneda ? monedaCodigo(moneda) : '' });
              }}
            >
              <SelectTrigger><SelectValue placeholder="Selecciona moneda" /></SelectTrigger>
              <SelectContent>
                {monedasActivas.map((moneda) => (
                  <SelectItem key={monedaId(moneda)} value={monedaId(moneda)}>{monedaLabel(moneda)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Activo</Label>
            <div className="flex h-10 items-center justify-between rounded-md border border-border px-3">
              <span className="text-sm">{draft.activo ? 'Activo' : 'Inactivo'}</span>
              <Switch checked={draft.activo} onCheckedChange={(checked) => patchDraft({ activo: checked })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Prefijo</Label>
            <Input value={draft.prefijo} onChange={(event) => patchDraft({ prefijo: event.target.value })} placeholder="LFI" />
          </div>
          <div className="space-y-2">
            <Label>Digitos</Label>
            <Input inputMode="numeric" value={draft.padding} onChange={(event) => patchDraft({ padding: Number(event.target.value) })} />
          </div>
          <div className="space-y-2">
            <Label>Siguiente</Label>
            <Input inputMode="numeric" value={draft.siguiente} onChange={(event) => patchDraft({ siguiente: Number(event.target.value) })} />
          </div>
          <div className="space-y-2">
            <Label>Vista previa</Label>
            <div className="flex h-10 items-center rounded-md border border-border bg-background px-3 text-sm font-medium">
              {previewConsecutivo(draft)}
            </div>
          </div>
          <div className="space-y-2 lg:col-span-4">
            <Label>Descripcion</Label>
            <Textarea value={draft.descripcion || ''} onChange={(event) => patchDraft({ descripcion: event.target.value })} rows={2} />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:col-span-4">
            <Button type="button" onClick={agregarOActualizar} disabled={!catalogosListos}>
              <Plus className="h-4 w-4" />
              Agregar / actualizar
            </Button>
            <Button type="button" variant="outline" onClick={limpiarDraft}>
              Limpiar
            </Button>
            <Button type="button" className="sm:ml-auto" onClick={() => void guardar()} disabled={saving || loading || !catalogosListos}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Guardar libros fiscales
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Libro fiscal</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Periodo</TableHead>
                <TableHead>Formato</TableHead>
                <TableHead>Moneda</TableHead>
                <TableHead>Consecutivo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground"><Precarga variante="seccion" mensaje="Cargando libros fiscales" /></TableCell>
                </TableRow>
              ) : rows.length ? (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="min-w-64">
                      <div className="font-medium text-foreground">{row.nombre}</div>
                      <div className="text-xs text-muted-foreground">{row.codigo} - {row.anioFiscal}</div>
                      {/* La revisión permite reconocer el guardado vigente al editar desde varias sesiones. */}
                      {row.version ? <div className="text-xs text-muted-foreground">Versión {row.version}</div> : null}
                    </TableCell>
                    <TableCell>{row.tipoLibro}</TableCell>
                    <TableCell>{row.periodicidad}</TableCell>
                    <TableCell>{row.formato}</TableCell>
                    <TableCell>{monedaNombre(row)}</TableCell>
                    <TableCell className="font-mono text-xs">{previewConsecutivo(row)}</TableCell>
                    <TableCell>
                      <button type="button" onClick={() => toggleActivo(row.id)} className="text-left">
                        <Badge variant={row.activo ? 'default' : 'secondary'} className="rounded-md">
                          {row.activo ? 'ACTIVO' : 'INACTIVO'}
                        </Badge>
                      </button>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => editar(row)}>
                          Editar
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => abrirFormatos(row)}>
                          Formatos
                        </Button>
                        {row.iud ? (
                          <Button type="button" variant="outline" size="sm" disabled={!row.activo} onClick={() => eliminar(row.id)}>
                            Desactivar
                          </Button>
                        ) : (
                          <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Eliminar borrador" onClick={() => eliminar(row.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                    No hay libros fiscales parametrizados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      </Card>

      <InventarioLibroFiscalCatalogoTenantModal
        open={Boolean(catalogoTenantModal)}
        modo={catalogoTenantModal || 'tipos-libro'}
        onOpenChange={(open) => {
          if (!open) setCatalogoTenantModal(null);
        }}
        onSaved={() => {
          void cargarCatalogos();
        }}
      />
      <InventarioLibroFiscalFormatosModal
        open={Boolean(formatosLibro)}
        libro={formatosLibro}
        onOpenChange={(open) => {
          if (!open) setFormatosLibro(null);
        }}
      />
    </div>
  );

}
