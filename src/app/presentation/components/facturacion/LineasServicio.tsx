/** Líneas de la factura: se agregan desde conceptos activos; descripción y valor unitario quedan editables. */
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useBusquedaConceptos } from '@/app/hooks/facturacion/useBusquedasFactura';
import { BannerError, CampoInput, CampoSelect } from '@/app/presentation/components/compras/CompraUi';
import { importeLinea, LIMITE_DESCRIPCION_LINEA } from '@/app/utils/facturacionServicios';
import type { ConceptoFacturacion, LineaServicio } from '@/app/types/facturacionServicios';

interface Props {
  lineas: LineaServicio[];
  onAgregar: (concepto: ConceptoFacturacion) => void;
  onCambiar: (uid: string, cambios: Partial<LineaServicio>) => void;
  onQuitar: (uid: string) => void;
}

export default function LineasServicio({ lineas, onAgregar, onCambiar, onQuitar }: Props): React.ReactElement {
  const b = useBusquedaConceptos();
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <CampoInput etiqueta="Buscar concepto" placeholder="Código o nombre" valor={b.texto} onCambio={b.setTexto} />
        <CampoSelect
          etiqueta="Agregar servicio"
          valor=""
          vacio={b.cargando ? 'Cargando…' : b.datos.length ? 'Seleccione para agregar' : 'No hay conceptos activos'}
          opciones={b.datos.map((c) => ({ valor: c.id, etiqueta: `${c.codigo} · ${c.nombre}` }))}
          onCambio={(id) => { const concepto = b.datos.find((c) => c.id === id); if (concepto) onAgregar(concepto); }}
        />
      </div>
      <BannerError mensaje={b.error} />
      {lineas.map((l, i) => (
        <div key={l.uid} className="space-y-2 rounded-md border border-border p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{i + 1}. {l.conceptoEtiqueta}</span>
            <Button type="button" size="sm" variant="ghost" onClick={() => onQuitar(l.uid)}>Quitar</Button>
          </div>
          <Textarea rows={2} maxLength={LIMITE_DESCRIPCION_LINEA} aria-label={`Descripción de la línea ${i + 1}`} value={l.descripcion} onChange={(e) => onCambiar(l.uid, { descripcion: e.target.value })} />
          <div className="grid grid-cols-3 items-center gap-2 text-sm">
            <label className="space-y-1"><span>Cantidad</span><Input type="number" min="0" step="any" value={l.cantidad} onChange={(e) => onCambiar(l.uid, { cantidad: e.target.value })} /></label>
            <label className="space-y-1"><span>Valor unitario</span><Input type="number" min="0" step="any" value={l.valorUnitario} onChange={(e) => onCambiar(l.uid, { valorUnitario: e.target.value })} /></label>
            <p className="text-right text-muted-foreground">{importeLinea(l).toLocaleString('es-CO')}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
