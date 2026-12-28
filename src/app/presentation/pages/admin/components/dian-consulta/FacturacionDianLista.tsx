/**
 * Lista de la facturación propia en «Consultar desde XML»: filtro Ventas/Compras/Todas, búsqueda, consulta de estado por CUFE
 * y descarga de ZIP/XML conservados. Sin lógica: estado y acciones llegan de `useFacturacionDian`.
 * EN: Own invoices list (presentational).
 */
import { Download, FileSearch, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { useFacturacionDian } from './hooks/useFacturacionDian';
import type { FacturaDianListado } from '@/app/services/dianService';
import { ETIQUETA_CONSULTA_FACTURA, OPCIONES_TIPO_FACTURA, consultaFactura, etiquetaTipoFactura, terceroFactura, type FiltroTipoFactura } from '@/app/utils/dian/flujosConsultaDian';

interface Props {
  f: ReturnType<typeof useFacturacionDian>;
}

/** Cliente (venta) o proveedor (compra) con su NIT. EN: Counterparty cell. */
function CeldaTercero({ factura }: { factura: FacturaDianListado }) {
  const t = terceroFactura(factura);
  return <td className="p-2">{t.nombre}{t.nit ? <span className="block text-muted-foreground">NIT {t.nit}</span> : null}</td>;
}

export function FacturacionDianLista({ f }: Props) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <div className="space-y-1">
          <Label htmlFor="filtro-tipo-factura">Tipo de factura</Label>
          <select id="filtro-tipo-factura" className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" value={f.tipo} onChange={(e) => f.cambiarTipo(e.target.value as FiltroTipoFactura)}>
            {OPCIONES_TIPO_FACTURA.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="buscar-factura-dian">Buscar</Label>
          <Input id="buscar-factura-dian" maxLength={120} placeholder="Número, CUFE, cliente o NIT" value={f.busqueda} onChange={(e) => f.cambiarBusqueda(e.target.value)} />
        </div>
      </div>

      {f.errorLista ? <p className="text-sm text-destructive">{f.errorLista}</p> : null}

      <div className="max-h-[50vh] overflow-auto rounded-md border">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-muted text-left">
            <tr><th className="p-2">Número</th><th className="p-2">Tipo</th><th className="p-2">Cliente / proveedor</th><th className="p-2">Estado</th><th className="p-2">Fecha</th><th className="p-2 text-right">Acciones</th></tr>
          </thead>
          <tbody>
            {f.facturas.map((fa) => (
              <tr key={fa.iud} className="border-t align-top">
                <td className="p-2 font-mono">{fa.invoiceNumber}<span className="block max-w-[220px] truncate text-muted-foreground" title={fa.cufe}>{fa.cufe || 'Sin CUFE'}</span></td>
                <td className="p-2">{etiquetaTipoFactura(fa.type)}</td>
                <CeldaTercero factura={fa} />
                <td className="p-2">{fa.transmission?.status || '—'}</td>
                <td className="p-2">{(fa.issueDate || fa.createdAt || '').slice(0, 10) || '—'}</td>
                <td className="p-2">
                  <div className="flex flex-wrap justify-end gap-1">
                    <Button size="sm" variant="outline" disabled={consultaFactura(fa) === 'SIN_ENVIAR' || f.ocupadoId !== null} onClick={() => void f.consultar(fa)}>
                      {f.ocupadoId === fa.iud ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <FileSearch className="mr-1 h-3 w-3" />}{ETIQUETA_CONSULTA_FACTURA[consultaFactura(fa)]}
                    </Button>
                    <Button size="sm" variant="ghost" disabled={!fa.archivosDisponibles || f.ocupadoId !== null} title={fa.archivosDisponibles ? undefined : 'Sin ZIP/XML conservados en el sistema'} onClick={() => void f.descargar(fa, 'zip')}><Download className="mr-1 h-3 w-3" />ZIP</Button>
                    <Button size="sm" variant="ghost" disabled={!fa.archivosDisponibles || f.ocupadoId !== null} title={fa.archivosDisponibles ? undefined : 'Sin ZIP/XML conservados en el sistema'} onClick={() => void f.descargar(fa, 'xml')}><Download className="mr-1 h-3 w-3" />XML</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!f.cargando && !f.facturas.length && !f.errorLista ? <p className="p-3 text-sm text-muted-foreground">No hay facturas con este filtro.</p> : null}
        {f.cargando ? <p className="flex items-center gap-2 p-3 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Cargando facturación…</p> : null}
      </div>
      {f.hayMas ? <Button variant="outline" size="sm" disabled={f.cargando} onClick={f.cargarMas}>Cargar más</Button> : null}
    </div>
  );
}
