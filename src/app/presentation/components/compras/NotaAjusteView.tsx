/**
 * Formulario de nota de ajuste a documento soporte (emisor EMPRESA; exige la orden de compra, que sale del documento elegido
 * en el selector agrupado: orden, recepción o factura de proveedor). Sin lógica (§12.1).
 * EN: Support-document adjustment note form view.
 */
import { Button } from '@/components/ui/button';
import { BannerError, CampoInput, CampoSelect } from './CompraUi';
import SelectorDocumentoCompraView from './SelectorDocumentoCompraView';
import SelectDevolucionCompraView, { type PropsSelectDevolucion } from './SelectDevolucionCompraView';

/** Props del selector de documento de compra (todo llega del hook `useSelectorDocumentoCompra`). */
type PropsSelector = Omit<React.ComponentProps<typeof SelectorDocumentoCompraView>, 'etiqueta'>;

interface Props {
  selector: PropsSelector;
  /** Opciones del selector de devolución (hook `useDevolucionesParaNota`). */
  devolucion: Omit<PropsSelectDevolucion, 'valor' | 'onCambio'>;
  valores: { ordenCompraId: string; conceptoCodigo: string; valorGlobal: string; devolucionCompraId: string };
  conceptos: Array<{ valor: string; etiqueta: string }>;
  error?: string | null;
  guardando: boolean;
  onCambiar: (campo: 'ordenCompraId' | 'conceptoCodigo' | 'valorGlobal' | 'devolucionCompraId', valor: string) => void;
  onCrear: () => void;
  onCerrar: () => void;
}

export default function NotaAjusteView(p: Props): React.ReactElement {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <SelectorDocumentoCompraView etiqueta="Documento de compra (orden, recepción o factura de proveedor)" {...p.selector} />
        <CampoSelect etiqueta="Concepto" valor={p.valores.conceptoCodigo} opciones={p.conceptos} onCambio={(v) => p.onCambiar('conceptoCodigo', v)} />
        <CampoInput etiqueta="Valor del ajuste" tipo="number" valor={p.valores.valorGlobal} onCambio={(v) => p.onCambiar('valorGlobal', v)} />
        <SelectDevolucionCompraView {...p.devolucion} valor={p.valores.devolucionCompraId} onCambio={(v) => p.onCambiar('devolucionCompraId', v)} />
      </div>
      <BannerError mensaje={p.error} />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={p.onCerrar} disabled={p.guardando}>Cerrar</Button>
        <Button onClick={p.onCrear} disabled={p.guardando}>{p.guardando ? 'Creando…' : 'Crear nota de ajuste'}</Button>
      </div>
    </div>
  );
}
