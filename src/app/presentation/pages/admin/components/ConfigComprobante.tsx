import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { FileText, Loader2, Plus, RefreshCw, Settings2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import InventarioDocumentoSoporteConfigModal from './InventarioDocumentoSoporteConfigModal';
import { useConfigComprobante } from './hooks/useConfigComprobante';
import { useAsientosContables, type VistaContable } from './hooks/useAsientosContables';
import AsientosPeriodoPanel from './asientos/AsientosPeriodoPanel';
import FiltroPeriodoAsientos from './asientos/FiltroPeriodoAsientos';
import VisorContableConfigModal from './asientos/VisorContableConfigModal';
import { AYUDA_ASIENTOS } from './asientos/asientosUtils';
import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { money, qty, shortHash, textoUsuarioComprobante, formatDate, labelTipoMovimientoLedger } from './hooks/configComprobanteTipos';

export type ConfigComprobanteProps = {
  /** Cuando es true, omite su propio `<Card>` contenedor (para montarse dentro de un Dialog). */
  embedded?: boolean;
};



export default function ConfigComprobante({ embedded = false }: ConfigComprobanteProps = {}): React.ReactElement {
  const asientos = useAsientosContables();
  const {
    productosConSku,
    cargarComprobantes,
    cargarTiposDocumento,
    refrescarSiguienteNumero,
    guardarComprobante,
    rows,
    loading,
    saving,
    error,
    modalOpen,
    setModalOpen,
    configOpen,
    setConfigOpen,
    tiposDoc,
    siguientePreview,
    form,
    setForm,
    productosLoading,
    bodegas,
  } = useConfigComprobante(asientos.periodo);

  const tablaComprobantes = (
    <>
      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}
      <div className="overflow-x-auto rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Comprobante</TableHead>
              <TableHead>Ejecutado por</TableHead>
              <TableHead>Creado</TableHead>
              <TableHead>Actualizado</TableHead>
              <TableHead>Movs</TableHead>
              <TableHead>Productos</TableHead>
              <TableHead>Entrada</TableHead>
              <TableHead>Salida</TableHead>
              <TableHead>Valor neto</TableHead>
              <TableHead>Tipo mov.</TableHead>
              <TableHead>Hash</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={11} className="py-8 text-center text-sm text-muted-foreground"><Precarga variante="seccion" mensaje="Cargando comprobantes contables" /></TableCell>
              </TableRow>
            ) : rows.length ? (
              rows.map((row) => {
                const neto = Number(row.valorEntrada || 0) - Number(row.valorSalida || 0);
                return (
                  <TableRow key={row.id}>
                    <TableCell className="min-w-48">
                      <div className="font-medium text-foreground">{row.tipo}</div>
                      <div className="font-mono text-xs text-muted-foreground">{row.numero}</div>
                      {row.comprobanteEntrada?.numero ? (
                        <div className="mt-1 text-xs text-muted-foreground">
                          Entrada: {row.comprobanteEntrada.tipo || 'RECEPCION'} · {row.comprobanteEntrada.numero}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="min-w-40">
                      <div className="text-sm text-foreground">{textoUsuarioComprobante(row.usuario)}</div>
                      {row.usuario?.correo && row.usuario?.nombre ? (
                        <div className="text-xs text-muted-foreground">{row.usuario.correo}</div>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatDate(row.creadoEn || row.fechaPrimera)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatDate(row.actualizadoEn || row.fechaUltima)}
                    </TableCell>
                    <TableCell>{row.totalMovimientos}</TableCell>
                    <TableCell>{row.totalProductos}</TableCell>
                    <TableCell>
                      <div>{qty(row.cantidadEntrada)}</div>
                      <div className="text-xs text-muted-foreground">{money(row.valorEntrada)}</div>
                    </TableCell>
                    <TableCell>
                      <div>{qty(row.cantidadSalida)}</div>
                      <div className="text-xs text-muted-foreground">{money(row.valorSalida)}</div>
                    </TableCell>
                    <TableCell className={neto >= 0 ? 'text-success' : 'text-destructive'}>
                      {money(neto)}
                    </TableCell>
                    <TableCell>
                      <div className="flex max-w-56 flex-wrap gap-1">
                        {row.tiposMovimiento.map((tipo) => (
                          <Badge
                            key={tipo}
                            variant="outline"
                            className="border-border bg-card font-normal text-foreground"
                            title={tipo}
                          >
                            {labelTipoMovimientoLedger(tipo)}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{shortHash(row.ultimoHash)}</TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={11} className="py-8 text-center text-sm text-muted-foreground">
                  No hay comprobantes contables registrados.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );


  const cuerpoComprobantes = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={asientos.vista} onValueChange={(valor) => asientos.cambiarVista(valor as VistaContable)}>
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="asientos">Asientos por movimiento</TabsTrigger>
            <TabsTrigger value="ingresos">Ventas y membresías</TabsTrigger>
            <TabsTrigger value="comprobantes">Resumen por comprobante</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <VisorContableConfigModal estado={asientos} />
          <ModuleHelpButton compact id="btn-ayuda-asientos-contables" title={AYUDA_ASIENTOS.title} description={AYUDA_ASIENTOS.description} details={AYUDA_ASIENTOS.details} />
        </div>
      </div>
      {asientos.errorVisor ? <p className="text-xs text-destructive">{asientos.errorVisor}</p> : null}
      <FiltroPeriodoAsientos estado={asientos} />
      {asientos.vista === 'comprobantes' ? tablaComprobantes : <AsientosPeriodoPanel estado={asientos} />}
    </div>
  );


  const acciones = (
    <div className="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => setConfigOpen(true)}>
        <Settings2 className="h-4 w-4" />
        Secuencias
      </Button>
      <Button type="button" size="sm" onClick={() => setModalOpen(true)} disabled={loading || saving}>
        <Plus className="h-4 w-4" />
        Nuevo
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => { void cargarComprobantes(); void asientos.cargar(); }} disabled={loading || asientos.loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        Actualizar
      </Button>
    </div>
  );


  const modales = (
    <>
      <InventarioDocumentoSoporteConfigModal
        open={configOpen}
        onOpenChange={setConfigOpen}
        onSaved={async () => {
          const activos = await cargarTiposDocumento();
          const codigo = form.documentoCodigo || activos[0]?.codigo;
          if (codigo) await refrescarSiguienteNumero(codigo);
        }}
      />

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-2xl overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nuevo comprobante contable</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <Label>Tipo de secuencia (parametrizable)</Label>
                <Button type="button" variant="outline" size="sm" onClick={() => setConfigOpen(true)}>
                  <Settings2 className="mr-2 h-4 w-4" />
                  Configurar secuencias
                </Button>
              </div>
              <Select
                value={form.documentoCodigo || form.referenceDocument.type}
                onValueChange={(value) => void refrescarSiguienteNumero(value)}
                disabled={saving}
              >
                <SelectTrigger><SelectValue placeholder="Tipo documento" /></SelectTrigger>
                <SelectContent>
                  {tiposDoc.filter((t) => t.activo).map((t) => (
                    <SelectItem key={t.codigo} value={t.codigo}>
                      {t.codigo} · {t.prefijo}-…
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Numero unico (siguiente consecutivo)</Label>
              <Input value={siguientePreview} readOnly className="font-mono" />
              <p className="text-xs text-muted-foreground">
                Se asigna automaticamente al guardar. Configura prefijo y digitos en Documentos soporte.
              </p>
            </div>
            <div className="space-y-2">
              <Label>SKU</Label>
              <Select
                value={form.sku}
                onValueChange={(value) => setForm((prev) => ({ ...prev, sku: value }))}
                disabled={saving || productosLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={productosLoading ? <Precarga variante="linea" mensaje="Cargando productos" /> : 'Selecciona un SKU'} />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {productosConSku.map((p) => (
                    <SelectItem key={p.sku} value={p.sku as string}>
                      {p.sku} · {p.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {productosLoading
                  ? <Precarga variante="linea" mensaje="Cargando catálogo de productos" />
                  : productosConSku.length
                    ? 'Solo productos activos con SKU registrado en el catálogo.'
                    : 'No hay productos activos con SKU en el catálogo.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Bodega</Label>
              <Select value={form.bodega} onValueChange={(value) => setForm((prev) => ({ ...prev, bodega: value }))} disabled={saving}>
                <SelectTrigger aria-label="Bodega"><SelectValue placeholder="Selecciona la bodega" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {bodegas.map((b) => <SelectItem key={b.nombre} value={b.nombre}>{b.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">El asiento contable queda relacionado con esta bodega.</p>
            </div>
            <div className="space-y-2">
              <Label>Direccion</Label>
              <Select
                value={form.direction}
                onValueChange={(value) => setForm((prev) => ({ ...prev, direction: value as 'IN' | 'OUT' }))}
                disabled={saving}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN">Entrada</SelectItem>
                  <SelectItem value="OUT">Salida</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Cantidad</Label>
              <Input
                type="number"
                min="0.000001"
                step="0.001"
                value={form.quantity}
                onChange={(event) => setForm((prev) => ({ ...prev, quantity: Number(event.target.value) }))}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label>Costo unitario</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.unitCost ?? 0}
                onChange={(event) => setForm((prev) => ({ ...prev, unitCost: Number(event.target.value) }))}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label>Fecha documento</Label>
              <Input
                type="date"
                value={form.referenceDocument.issuedAt || ''}
                onChange={(event) => setForm((prev) => ({
                  ...prev,
                  referenceDocument: { ...prev.referenceDocument, issuedAt: event.target.value },
                }))}
                disabled={saving}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Motivo (auditoria)</Label>
              <Textarea
                value={form.reason}
                onChange={(event) => setForm((prev) => ({ ...prev, reason: event.target.value }))}
                disabled={saving}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void guardarComprobante()} disabled={saving || !form.sku || !form.bodega}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );


  if (embedded) {
    return (
      <>
        {modales}
        <div className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Un comprobante = numero de secuencia parametrizable (documentos soporte) con auditoria del ejecutor.
            </p>
            {acciones}
          </div>
          <div className="space-y-3">{cuerpoComprobantes}</div>
        </div>
      </>
    );
  }

  return (
    <>
      {modales}
      <Card>
        <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1.5">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Comprobantes contables
            </CardTitle>
            <CardDescription>
              Un comprobante = numero de secuencia parametrizable (documentos soporte) con auditoria del ejecutor.
            </CardDescription>
          </div>
          {acciones}
        </CardHeader>
        <CardContent className="space-y-3">
          {cuerpoComprobantes}
        </CardContent>
      </Card>
    </>
  );

}
