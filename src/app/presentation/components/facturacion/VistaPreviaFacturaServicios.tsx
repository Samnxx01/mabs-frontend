/**
 * Vista previa de la factura de servicios con forma de factura: emisor, adquirente, resolución, líneas con sus
 * impuestos y totales calculados por el servidor. Solo presenta: no calcula ni pide datos.
 * EN: Invoice-like preview of a service invoice (presentation only).
 */
import type { ImpuestoVistaPrevia, VistaPreviaFactura } from '@/app/types/facturacionServicios';

const pesos = (valor: number): string => `$ ${valor.toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const nitConDv = (nit: string, dv: string): string => (dv ? `${nit}-${dv}` : nit);

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }): React.ReactElement | null {
  if (!valor) return null;
  return <p><span className="text-muted-foreground">{etiqueta}: </span>{valor}</p>;
}

function FilaTotal({ etiqueta, valor, fuerte = false }: { etiqueta: string; valor: string; fuerte?: boolean }): React.ReactElement {
  return (
    <div className={`flex justify-between gap-6 ${fuerte ? 'border-t pt-1 text-base font-semibold' : ''}`}>
      <span>{etiqueta}</span><span className="tabular-nums">{valor}</span>
    </div>
  );
}

const etiquetaImpuesto = (i: ImpuestoVistaPrevia): string => `${i.nombre} ${i.tarifa} %`;

export default function VistaPreviaFacturaServicios({ vista }: { vista: VistaPreviaFactura }): React.ReactElement {
  const { emisor, adquirente, resolucion, totales } = vista;
  const cargos = vista.impuestos.filter((i) => !i.retencion);
  const retenciones = vista.impuestos.filter((i) => i.retencion);
  return (
    <div className="space-y-4 text-sm">
      {vista.avisos.length ? (
        <ul className="list-disc space-y-1 rounded-md border border-amber-300 bg-amber-50 p-3 pl-7 text-amber-900">
          {vista.avisos.map((aviso) => <li key={aviso}>{aviso}</li>)}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-3">
        <div>
          <p className="text-base font-semibold">{emisor.razonSocial || 'Emisor'}</p>
          <p className="text-muted-foreground">NIT {nitConDv(emisor.nit, emisor.dv)}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold">Factura electrónica de venta</p>
          <p className="text-muted-foreground">Número: {resolucion.prefijo ? `${resolucion.prefijo}-` : ''}se asigna al emitir</p>
          <p className="text-xs text-muted-foreground">
            Resolución {resolucion.numeroResolucion} · rango {resolucion.rangoDesde}–{resolucion.rangoHasta}
            {resolucion.vigenciaHasta ? ` · vigente hasta ${resolucion.vigenciaHasta}` : ''}
          </p>
          <span className={`mt-1 inline-block rounded px-2 py-0.5 text-xs font-medium ${vista.ambiente === 'PRODUCCION'
            ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
            {vista.ambiente === 'PRODUCCION' ? 'Producción' : 'Habilitación'}
          </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border p-3">
          <p className="mb-1 font-medium">Adquirente</p>
          <p>{adquirente.nombre}</p>
          <Dato etiqueta={adquirente.tipoDocumento || 'Documento'} valor={nitConDv(adquirente.documento, adquirente.dv)} />
          <Dato etiqueta="Correo" valor={adquirente.email} />
          <Dato etiqueta="Dirección" valor={[adquirente.direccion, adquirente.ciudad].filter(Boolean).join(', ')} />
        </div>
        <div className="rounded-md border p-3">
          <p className="mb-1 font-medium">Condiciones</p>
          <Dato etiqueta="Fecha de emisión" valor={vista.fechaEmision} />
          <Dato etiqueta="Forma de pago" valor={vista.formaPago === 'CREDITO' ? 'Crédito' : 'Contado'} />
          <Dato etiqueta="Vencimiento" valor={vista.fechaVencimiento || ''} />
          <Dato etiqueta="Medio de pago" valor={vista.medioPago} />
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-left">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Servicio</th>
              <th className="px-3 py-2 text-right">Cant.</th>
              <th className="px-3 py-2 text-right">Valor unitario</th>
              <th className="px-3 py-2">Impuestos</th>
              <th className="px-3 py-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {vista.lineas.map((linea, indice) => (
              <tr key={`${indice}-${linea.codigo}`} className="border-t align-top">
                <td className="px-3 py-2"><span className="text-xs text-muted-foreground">{linea.codigo}</span><br />{linea.descripcion}</td>
                <td className="px-3 py-2 text-right tabular-nums">{linea.cantidad.toLocaleString('es-CO')}</td>
                <td className="px-3 py-2 text-right tabular-nums">{pesos(linea.valorUnitario)}</td>
                <td className="px-3 py-2 text-xs">
                  {linea.impuestos.length ? linea.impuestos.map((i) => (
                    <span key={`${i.nombre}-${i.tarifa}`} className="block">{etiquetaImpuesto(i)}{i.retencion ? ' (retención)' : ''}: {pesos(i.valor)}</span>
                  )) : <span className="text-muted-foreground">Sin impuestos</span>}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{pesos(linea.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-sm text-xs text-muted-foreground">
          {vista.observaciones ? <p><span className="font-medium">Observaciones:</span> {vista.observaciones}</p> : null}
          <p className="mt-1">Importes calculados por el servidor con las reglas contables vigentes. El número y el CUFE se asignan al emitir.</p>
        </div>
        <div className="min-w-[16rem] space-y-1">
          <FilaTotal etiqueta="Subtotal" valor={pesos(totales.subtotal)} />
          {cargos.map((i) => <FilaTotal key={`c-${i.nombre}-${i.tarifa}`} etiqueta={etiquetaImpuesto(i)} valor={pesos(i.valor)} />)}
          <FilaTotal etiqueta="Total factura" valor={pesos(totales.total)} fuerte />
          {retenciones.map((i) => <FilaTotal key={`r-${i.nombre}-${i.tarifa}`} etiqueta={`${etiquetaImpuesto(i)} (retención informada)`} valor={`- ${pesos(i.valor)}`} />)}
        </div>
      </div>
    </div>
  );
}
