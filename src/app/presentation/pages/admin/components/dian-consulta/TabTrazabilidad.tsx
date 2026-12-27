import { Loader2, RefreshCw, History, ListTree } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable } from '@/app/presentation/components/admin/DataTable';
import { type DianTrazabilidadEvento, type DianTrazabilidadTipoEvento } from '@/app/services/dianService';
import { TIPO_EVENTO_INFO, EventoBadge, formatearFecha, EventoDetalleDialog, ModoBusquedaTrazabilidad } from '../../DianConsultaPartes';
import { SelectorConBusqueda } from '@/app/presentation/components/common/SelectorConBusqueda';
import { useFacturasDianSelector } from './hooks/useFacturasDianSelector';
import { useTabTrazabilidad } from './hooks/useTabTrazabilidad';

export function TabTrazabilidad() {
  const {
    handleBuscar,
    descargarArchivo,
    descargandoId,
    handleReenviar,
    handleReintentar,
    reintentables,
    reintentandoId,
    modo,
    setModo,
    electronicInvoiceId,
    setElectronicInvoiceId,
    cufe,
    setCufe,
    tipoEventoFiltro,
    setTipoEventoFiltro,
    loading,
    eventos,
    pagina,
    tamano,
    cambiarPagina,
    hayMas,
    error,
    reenviando,
    reenvioMsg,
    eventoSeleccionado,
    setEventoSeleccionado,
    historialAbierto,
    setHistorialAbierto,
    ultimoFallo,
  } = useTabTrazabilidad();

  const selectorFacturas = useFacturasDianSelector(modo === 'factura');

  const columnas = [
    {
      field: 'tipoEvento',
      headerName: 'Evento',
      minWidth: 170,
      render: (row: DianTrazabilidadEvento) => <EventoBadge tipoEvento={row.tipoEvento} />,
    },
    {
      field: 'createdAt',
      headerName: 'Fecha',
      minWidth: 150,
      render: (row: DianTrazabilidadEvento) => (
        <span className="text-xs text-muted-foreground">{formatearFecha(row.createdAt)}</span>
      ),
    },
    {
      field: 'invoiceNumber',
      headerName: 'Factura',
      minWidth: 130,
      render: (row: DianTrazabilidadEvento) => row.invoiceNumber || '—',
    },
    {
      field: 'cufe',
      headerName: 'CUFE',
      minWidth: 140,
      render: (row: DianTrazabilidadEvento) => (
        row.cufe ? <span className="font-mono text-xs">{row.cufe.slice(0, 12)}...</span> : '—'
      ),
    },
    {
      field: 'estado',
      headerName: 'Estado',
      minWidth: 160,
      render: (row: DianTrazabilidadEvento) => (
        <span className="text-xs">
          {row.estadoAnterior || '—'} <span className="text-muted-foreground">→</span> {row.estadoNuevo || '—'}
        </span>
      ),
    },
    {
      field: 'origen',
      headerName: 'Origen',
      minWidth: 100,
      render: (row: DianTrazabilidadEvento) => (
        <Badge variant="outline" className="text-xs font-normal">{row.origen}</Badge>
      ),
    },
    {
      field: 'usuarioNombre',
      headerName: 'Usuario',
      minWidth: 150,
      // Auditoría: solo el nombre de quien ejecutó la acción; los eventos automáticos no tienen usuario.
      render: (row: DianTrazabilidadEvento) => <span className="text-xs">{row.usuarioNombre || (row.origen === 'AUTOMATIC' ? 'Sistema' : '—')}</span>,
    },
    {
      field: 'mensaje',
      headerName: 'Detalle',
      minWidth: 320,
      // Completo y con saltos de línea: aquí viene el motivo de un envío fallido.
      render: (row: DianTrazabilidadEvento) => (
        <span className="block whitespace-pre-wrap break-words text-xs text-muted-foreground">
          {row.mensaje || '—'}
        </span>
      ),
    },
    {
      field: 'actions',
      headerName: '',
      minWidth: 300,
      align: 'center' as const,
      render: (row: DianTrazabilidadEvento) => (
        <div className="flex items-center justify-center gap-1">
          {reintentables.has(row.iud) && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-xs"
              disabled={reintentandoId !== null}
              onClick={() => void handleReintentar(row)}
              title="Vuelve a enviar esta factura a la DIAN"
            >
              {reintentandoId === row.iud ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
              <span className="ml-1">{reintentandoId === row.iud ? 'Reintentando…' : 'Reintentar'}</span>
            </Button>
          )}
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setEventoSeleccionado(row)}>
            Ver detalle
          </Button>
          {row.archivosDisponibles ? (['xml', 'zip'] as const).map((formato) => (
            <Button key={formato} variant="outline" size="sm" className="h-7 px-2 text-xs"
              disabled={descargandoId !== null} onClick={() => void descargarArchivo(row, formato)}
              title={`Descargar ${formato.toUpperCase()} de este intento`}>
              {descargandoId === row.iud ? <Loader2 className="h-3 w-3 animate-spin" /> : formato.toUpperCase()}
            </Button>
          )) : <span className="text-xs text-muted-foreground" title="Este evento no conserva los archivos del intento">Sin archivos</span>}
        </div>
      ),
    },
  ];


  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1.5">
          <Label>Buscar por</Label>
          <Select value={modo} onValueChange={(v) => setModo(v as ModoBusquedaTrazabilidad)}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="factura">Factura</SelectItem>
              <SelectItem value="cufe">CUFE</SelectItem>
              <SelectItem value="tenant">Todas (tenant)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {modo === 'factura' && (
          <div className="space-y-1.5 flex-1 min-w-48">
            <Label htmlFor="traza-invoice-id">Factura electronica</Label>
            <SelectorConBusqueda
              id="traza-invoice-id"
              value={electronicInvoiceId}
              onValueChange={(id) => { setElectronicInvoiceId(id); selectorFacturas.seleccionar(id); }}
              onSearchChange={selectorFacturas.setBusqueda}
              options={selectorFacturas.opciones.map((factura) => ({
                value: factura.iud,
                label: factura.invoiceNumber + (factura.customer?.name ? ' - ' + factura.customer.name : ''),
                searchText: [factura.invoiceNumber, factura.customer?.name, factura.cufe].filter(Boolean).join(' '),
              }))}
              placeholder="Selecciona una factura"
              searchPlaceholder="Buscar por numero, cliente o CUFE"
              emptyMessage={selectorFacturas.cargando ? 'Buscando facturas...' : 'Sin facturas coincidentes'}
            />
            {selectorFacturas.cargando && <p className="text-xs text-muted-foreground">Buscando facturas...</p>}
            {selectorFacturas.error && <p role="alert" className="text-xs text-destructive">{selectorFacturas.error}</p>}
          </div>
        )}

        {modo === 'cufe' && (
          <div className="space-y-1.5 flex-1 min-w-48">
            <Label htmlFor="traza-cufe">CUFE</Label>
            <Input
              id="traza-cufe"
              value={cufe}
              onChange={(e) => setCufe(e.target.value)}
              placeholder="96 caracteres hex"
              className="font-mono text-xs"
              maxLength={96}
            />
          </div>
        )}

        {modo === 'tenant' && (
          <div className="space-y-1.5">
            <Label>Tipo de evento</Label>
            <Select value={tipoEventoFiltro} onValueChange={setTipoEventoFiltro}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos</SelectItem>
                {Object.keys(TIPO_EVENTO_INFO).map((tipo) => (
                  <SelectItem key={tipo} value={tipo}>{TIPO_EVENTO_INFO[tipo as DianTrazabilidadTipoEvento].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <Button onClick={handleBuscar} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <History className="h-4 w-4" />}
          <span className="ml-2">{loading ? 'Buscando...' : 'Buscar historial'}</span>
        </Button>

        {modo === 'factura' && (
          <Button
            variant="outline"
            onClick={handleReenviar}
            disabled={reenviando || !electronicInvoiceId.trim()}
            title="Solicita un nuevo envío a la DIAN de esta factura electrónica"
          >
            {reenviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            <span className="ml-2">{reenviando ? 'Reenviando...' : 'Reenviar a DIAN'}</span>
          </Button>
        )}
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {reenvioMsg && (
        <div className="rounded-md border border-info/20 bg-info/10 px-4 py-3 text-sm text-info">
          {reenvioMsg} El resultado final (aceptado/rechazado) llega de forma asíncrona — vuelve a
          buscar el historial en unos segundos para verlo.
        </div>
      )}

      {eventos && (
        <div className="space-y-3">
          <Separator />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              {eventos.length ? `${eventos.length} evento(s) en esta página.` : 'Sin eventos para esta búsqueda.'}
            </span>
            <Button variant="outline" onClick={() => setHistorialAbierto(true)}>
              <ListTree className="h-4 w-4" /><span className="ml-2">Ver historial de eventos</span>
            </Button>
          </div>
        </div>
      )}

      <Dialog open={historialAbierto && Boolean(eventos)} onOpenChange={setHistorialAbierto}>
        <DialogContent className="sm:max-w-5xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Historial de eventos ante la DIAN</DialogTitle>
            <DialogDescription>
              Envíos, reintentos y consultas, del más reciente al más antiguo. Usa «Agrandar» para verlo a pantalla completa
              y «Ver detalle» para la respuesta completa de la DIAN.
            </DialogDescription>
          </DialogHeader>
          {ultimoFallo && (
            <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
              <p className="font-medium text-destructive">Último envío fallido · {formatearFecha(ultimoFallo.createdAt)}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-foreground">
                {ultimoFallo.mensaje || 'La DIAN no devolvió un mensaje. Abre «Ver detalle» para revisar la respuesta completa.'}
              </p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setEventoSeleccionado(ultimoFallo)}>Ver detalle</Button>
            </div>
          )}
          {eventos && <DataTable
            data={eventos.map((e) => ({ ...e, id: e.iud }))}
            columns={columnas}
            loading={loading}
            pagination={{
              page: pagina,
              pageSize: tamano,
              hayMas,
              pageSizeOptions: [10, 25, 50],
              onPageChange: (page) => { void cambiarPagina(page); },
              onPageSizeChange: (size) => { void cambiarPagina(1, size); },
            }}
            minWidth="1100px"
          />}
        </DialogContent>
      </Dialog>

      <EventoDetalleDialog evento={eventoSeleccionado} onClose={() => setEventoSeleccionado(null)} />
    </div>
  );

}

// ── Componente principal ──────────────────────────────────────────────────────
