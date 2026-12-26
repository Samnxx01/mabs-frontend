/**
 * Formulario de importación de XML de una nota del proveedor (§12.3 punto 2). Se carga de forma diferida (lazy) desde
 * la pantalla. Flujo visual en dos pasos: validar (sin registrar) -> registrar. Sin lógica: todo viene del hook.
 * EN: XML note import form (lazy-loaded).
 */
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { ImportarXmlForm } from '@/app/hooks/compras/useNotasCompra';
import type { ResultadoImportacion } from '@/app/services/compras/notaCompraService';
import type { ResultadoValidacionDocumento } from '@/app/services/compras/dianConfigService';
import { BannerError, BannerInfo, Campo, CampoInput, CampoSelect, ListaMensajes } from './CompraUi';
import SelectDevolucionCompraView, { type PropsSelectDevolucion } from './SelectDevolucionCompraView';

interface Props {
  form: ImportarXmlForm;
  conceptos: Array<{ valor: string; etiqueta: string }>;
  /** Opciones del selector de devolución (hook `useDevolucionesParaNota`). */
  devolucion: Omit<PropsSelectDevolucion, 'valor' | 'onCambio'>;
  validacion: ResultadoValidacionDocumento | null;
  resultado: ResultadoImportacion | null;
  error?: string | null;
  validando: boolean;
  registrando: boolean;
  onCambiar: <K extends keyof ImportarXmlForm>(campo: K, valor: ImportarXmlForm[K]) => void;
  onArchivo: (f: File | null) => void;
  onValidar: () => void;
  onRegistrar: () => void;
  onCerrar: () => void;
}

export default function ImportarXmlNotaView(p: Props): React.ReactElement {
  const bloqueado = p.validando || p.registrando;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Campo etiqueta="Archivo XML de la nota"><input type="file" accept=".xml,text/xml" onChange={(e) => p.onArchivo(e.target.files?.[0] ?? null)} /></Campo>
        <CampoInput etiqueta="NIT del proveedor" valor={p.form.proveedorNit} onCambio={(v) => p.onCambiar('proveedorNit', v)} />
        <CampoSelect etiqueta="Tipo de documento" valor={p.form.tipoEsperado} vacio="Detectar del XML" opciones={[{ valor: 'NOTA_CREDITO', etiqueta: 'Nota crédito' }, { valor: 'NOTA_DEBITO', etiqueta: 'Nota débito' }]} onCambio={(v) => p.onCambiar('tipoEsperado', (v || 'NOTA') as ImportarXmlForm['tipoEsperado'])} />
        <CampoSelect etiqueta="Concepto" valor={p.form.conceptoCodigo} opciones={p.conceptos} vacio="Según el XML" onCambio={(v) => p.onCambiar('conceptoCodigo', v)} />
        <CampoInput etiqueta="Factura del proveedor (id, opcional)" valor={p.form.facturaProveedorId} onCambio={(v) => p.onCambiar('facturaProveedorId', v)} />
        <SelectDevolucionCompraView {...p.devolucion} valor={p.form.devolucionCompraId} onCambio={(v) => p.onCambiar('devolucionCompraId', v)} />
      </div>
      {p.form.nombreArchivo ? <Campo etiqueta={`Contenido de ${p.form.nombreArchivo}`}><Textarea readOnly rows={4} value={p.form.xml.slice(0, 1200)} /></Campo> : null}
      <BannerError mensaje={p.error} />
      {p.validacion ? (
        <>
          <BannerInfo tipo={p.validacion.valido ? 'success' : 'warning'} mensaje={p.validacion.valido ? 'El documento es válido. Puede registrarlo.' : 'El documento tiene observaciones. Si lo registra quedará marcado como INCONSISTENTE.'} />
          <ListaMensajes tipo="warning" mensajes={p.validacion.errores.map((e) => e.mensaje)} />
        </>
      ) : null}
      {p.resultado ? (
        <>
          <BannerInfo mensaje={`Nota ${p.resultado.nota.numero} registrada.`} />
          <ListaMensajes tipo="warning" mensajes={p.resultado.errores.map((e) => e.mensaje)} />
        </>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={p.onCerrar} disabled={bloqueado}>Cerrar</Button>
        <Button variant="secondary" onClick={p.onValidar} disabled={bloqueado || !p.form.xml}>{p.validando ? 'Validando…' : 'Validar'}</Button>
        <Button onClick={p.onRegistrar} disabled={bloqueado || !p.validacion || Boolean(p.resultado)}>{p.registrando ? 'Registrando…' : 'Registrar nota'}</Button>
      </div>
    </div>
  );
}
