/**
 * Líneas del documento soporte: descripción, cantidad, valor, fecha de compra, forma de generación y tarifas de IVA,
 * ReteIVA y ReteRenta. Solo presentación: los cambios suben al hook.
 * EN: Support document lines editor (presentation only).
 */
import { Button } from '@/components/ui/button';
import { CampoInput, CampoSelect } from '@/app/presentation/components/compras/CompraUi';
import { FORMAS_GENERACION, LIMITES_SOPORTE, TARIFAS_IVA_SOPORTE, TARIFAS_RETE_IVA_SOPORTE } from '@/app/utils/documentoSoporte';
import type { FormaGeneracion, LineaSoporte } from '@/app/types/documentoSoporte';

const opciones = (valores: string[]) => valores.map((v) => ({ valor: v, etiqueta: `${v} %` }));
const IVA = opciones(TARIFAS_IVA_SOPORTE);
const RETE_IVA = opciones(TARIFAS_RETE_IVA_SOPORTE);

export default function LineasDocumentoSoporte({ lineas, onAgregar, onCambiar, onQuitar }: {
  lineas: LineaSoporte[];
  onAgregar: () => void;
  onCambiar: (uid: string, cambios: Partial<LineaSoporte>) => void;
  onQuitar: (uid: string) => void;
}): React.ReactElement {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold">Bienes o servicios adquiridos</h2>
      {lineas.map((l, i) => (
        <div key={l.uid} className="space-y-2 rounded-md border border-border p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Línea {i + 1}</span>
            {lineas.length > 1 ? <Button type="button" size="sm" variant="ghost" onClick={() => onQuitar(l.uid)}>Quitar</Button> : null}
          </div>
          <CampoInput etiqueta="Descripción *" valor={l.descripcion} onCambio={(v) => onCambiar(l.uid, { descripcion: v.slice(0, LIMITES_SOPORTE.descripcion) })} />
          <div className="grid gap-2 md:grid-cols-4">
            <CampoInput etiqueta="Cantidad *" tipo="number" valor={l.cantidad} onCambio={(v) => onCambiar(l.uid, { cantidad: v })} />
            <CampoInput etiqueta="Valor unitario *" tipo="number" valor={l.valorUnitario} onCambio={(v) => onCambiar(l.uid, { valorUnitario: v })} />
            <CampoInput etiqueta="Fecha de compra *" tipo="date" valor={l.fechaCompra} onCambio={(v) => onCambiar(l.uid, { fechaCompra: v })} />
            <CampoSelect etiqueta="Generación" valor={l.formaGeneracion} vacio="" opciones={FORMAS_GENERACION} onCambio={(v) => onCambiar(l.uid, { formaGeneracion: (v === '2' ? '2' : '1') as FormaGeneracion })} />
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            <CampoSelect etiqueta="IVA" valor={l.tarifaIva} vacio="" opciones={IVA} onCambio={(v) => onCambiar(l.uid, { tarifaIva: v, ...(v === '0' ? { tarifaReteIva: '0' } : {}) })} />
            <CampoSelect etiqueta="ReteIVA (sobre el IVA)" valor={l.tarifaReteIva} vacio="" opciones={RETE_IVA} deshabilitado={l.tarifaIva === '0'} onCambio={(v) => onCambiar(l.uid, { tarifaReteIva: v })} />
            <CampoInput etiqueta="ReteRenta (%)" tipo="number" valor={l.tarifaReteRenta} onCambio={(v) => onCambiar(l.uid, { tarifaReteRenta: v })} ayuda="Entre 0 y 20 %." />
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={onAgregar} disabled={lineas.length >= LIMITES_SOPORTE.lineas}>Agregar línea</Button>
    </div>
  );
}
