import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { CalendarDays, CreditCard, DollarSign, RefreshCcw, Save, Settings } from 'lucide-react';
import { monedaId, monedaLabel } from '@/app/presentation/pages/admin/inventario/monedaInventarioDraft';
import InventarioMonedaInventarioModal from './InventarioMonedaInventarioModal';
import ReglasContablesParametrizacion from '../ParametrizacionContable/ReglasContablesParametrizacion';
import MetodosPagoParametrizacion from '../ParametrizacionPagos/MetodosPagoParametrizacion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useInventarioTrmConfiguracionTab } from './hooks/useInventarioTrmConfiguracionTab';
import { InventarioTrmConfiguracionTabProps, formatTrmValue } from './hooks/inventarioTrmConfiguracionTabTipos';

export default function InventarioTrmConfiguracionTab(props: InventarioTrmConfiguracionTabProps): React.ReactElement {
  const { saving } = props;
  const {
    monedaConfig,
    monedaOptions,
    sincronizarMonedasInventory,
    abrirModalMoneda,
    guardarMonedaInventario,
    sincronizarTrm,
    guardarTrm,
    valorTrm,
    setValorTrm,
    fechaVigencia,
    setFechaVigencia,
    fuente,
    setFuente,
    sincronizacionActiva,
    setSincronizacionActiva,
    sincronizando,
    guardandoTrm,
    historialTrm,
    historialLoading,
    monedasLoading,
    sincronizandoMonedas,
    ultimaActualizacion,
    monedaModalOpen,
    setMonedaModalOpen,
    metodosPagoModalOpen,
    setMetodosPagoModalOpen,
    monedaDraft,
    setMonedaDraft,
  } = useInventarioTrmConfiguracionTab(props);

  return (
    <div className="space-y-6">
    <div className="grid gap-4 xl:grid-cols-[minmax(320px,420px)_1fr]">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Configuracion de TRM
              </CardTitle>
              <CardDescription>
                Parametros de tasa representativa del mercado para costos, compras e inventario.
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={abrirModalMoneda} disabled={saving}>
              <Settings className="mr-2 h-4 w-4" />
              Moneda
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Moneda base</Label>
              <Select value={monedaConfig.monedaBaseId || ''}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monedaOptions.map((moneda) => (
                    <SelectItem key={monedaId(moneda)} value={monedaId(moneda)}>{monedaLabel(moneda)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Moneda origen</Label>
              <Select value={monedaConfig.monedaCompraId || ''}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monedaOptions.map((moneda) => (
                    <SelectItem key={monedaId(moneda)} value={monedaId(moneda)}>{monedaLabel(moneda)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>TRM vigente</Label>
            <Input
              inputMode="decimal"
              value={valorTrm}
              onChange={(event) => setValorTrm(event.target.value)}
              placeholder="4000.00"
            />
          </div>

          <div className="space-y-2">
            <Label>Fecha de vigencia</Label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                type="date"
                value={fechaVigencia}
                onChange={(event) => setFechaVigencia(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Fuente</Label>
            <Select value={fuente} onValueChange={setFuente}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MANUAL">Manual</SelectItem>
                <SelectItem value="DOLAR_API">DolarApi TRM</SelectItem>
                <SelectItem value="DOLAR_API_COTIZACION_USD">DolarApi Cotizacion USD</SelectItem>
                <SelectItem value="BANCO_REPUBLICA">Banco de la Republica</SelectItem>
                <SelectItem value="DIAN">DIAN</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-md border border-border px-3 py-3">
            <div>
              <p className="text-sm font-medium">Sincronizacion automatica</p>
              <p className="text-xs text-muted-foreground">Actualiza la TRM diaria desde la fuente configurada.</p>
            </div>
            <Switch checked={sincronizacionActiva} onCheckedChange={setSincronizacionActiva} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Button variant="outline" type="button" disabled={sincronizando || guardandoTrm} onClick={() => void sincronizarTrm()}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              {sincronizando ? 'Sincronizando' : 'Sincronizar'}
            </Button>
            <Button type="button" disabled={guardandoTrm || sincronizando} onClick={() => void guardarTrm()}>
              <Save className="mr-2 h-4 w-4" />
              {guardandoTrm ? 'Guardando' : 'Guardar TRM'}
            </Button>
          </div>

          {ultimaActualizacion ? (
            <p className="text-xs text-muted-foreground">
              Ultima actualizacion API: {new Date(ultimaActualizacion).toLocaleString('es-CO')}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Historial TRM</CardTitle>
              <CardDescription>Ultimos valores configurados para conversion de costos.</CardDescription>
            </div>
            <Badge variant={sincronizacionActiva ? 'default' : 'secondary'}>
              {sincronizacionActiva ? 'Auto' : 'Manual'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>TRM</TableHead>
                  <TableHead>Fuente</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historialLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground"><Precarga variante="seccion" mensaje="Cargando historial TRM" /></TableCell>
                  </TableRow>
                ) : historialTrm.length ? (
                  historialTrm.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.fechaVigencia}</TableCell>
                      <TableCell>$ {formatTrmValue(item.valor)}</TableCell>
                      <TableCell>{item.fuente}</TableCell>
                      <TableCell>
                        <Badge variant={item.estado === 'ACTIVA' ? 'default' : 'secondary'}>{item.estado}</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                      No hay TRM guardadas.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <InventarioMonedaInventarioModal
        open={monedaModalOpen}
        saving={saving}
        draft={monedaDraft}
        monedaOptions={monedaOptions}
        monedasLoading={monedasLoading}
        sincronizandoMonedas={sincronizandoMonedas}
        onOpenChange={setMonedaModalOpen}
        onDraftChange={setMonedaDraft}
        onSincronizarMonedas={sincronizarMonedasInventory}
        onSave={() => void guardarMonedaInventario()}
      />
    </div>

    <ReglasContablesParametrizacion saving={saving} />

    <Card className="border-primary/20">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-primary">
              <CreditCard className="h-5 w-5" />
              Métodos de pago
            </CardTitle>
            <CardDescription>
              Parametrice los métodos de pago disponibles y su mapeo al medio de pago DIAN para la facturación electrónica.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMetodosPagoModalOpen(true)}
            disabled={saving}
          >
            <Settings className="mr-2 h-4 w-4" />
            Configurar métodos de pago
          </Button>
        </div>
      </CardHeader>
    </Card>

    <Dialog open={metodosPagoModalOpen} onOpenChange={setMetodosPagoModalOpen}>
      <DialogContent className="max-h-[90dvh] w-[min(96vw,72rem)] max-w-none overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Métodos de pago
          </DialogTitle>
        </DialogHeader>
        <MetodosPagoParametrizacion embedded saving={saving} />
      </DialogContent>
    </Dialog>
    </div>
  );

}
