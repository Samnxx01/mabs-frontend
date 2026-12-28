import { Loader2, FileSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { XML_EJEMPLO } from '../../DianConsultaPartes';
import { ResultadoConsultaDian } from './ResultadoConsultaDian';
import { useTabConsultarXml } from './hooks/useTabConsultarXml';
import { FacturacionDianLista } from './FacturacionDianLista';
import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';
import { AYUDA_FLUJOS_DIAN } from '@/app/utils/dian/flujosConsultaDian';

const AYUDA = AYUDA_FLUJOS_DIAN.facturacion;

export function TabConsultarXml() {
  const {
    xml,
    setXml,
    loading,
    resultado,
    origen,
    error,
    handleConsultar,
    facturacion,
  } = useTabConsultarXml();

  return (
    <div className="space-y-4">
      <ModuleHelpButton id="ayuda-consultar-desde-xml" title={AYUDA.titulo} description={AYUDA.descripcion} details={[...AYUDA.pasos]} />
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Mi facturación</h3>
        <p className="text-xs text-muted-foreground">Facturas registradas en el sistema: consulte su estado en la DIAN y descargue su ZIP o XML sin entrar al portal.</p>
        <FacturacionDianLista f={facturacion} />
      </div>
      <Separator />
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Otra factura (pegar XML)</h3>
        <div className="flex items-center justify-between">
          <Label htmlFor="xml-input">XML UBL 2.1 de la factura electrónica</Label>
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setXml(XML_EJEMPLO)}>
            Cargar ejemplo
          </Button>
        </div>
        <Textarea
          id="xml-input"
          value={xml}
          onChange={e => setXml(e.target.value)}
          placeholder="Pega aquí el XML de la factura electrónica..."
          className="font-mono text-xs min-h-40 resize-y"
        />
        <p className="text-xs text-muted-foreground">
          El sistema extrae automáticamente el CUFE del campo <code className="bg-muted px-1 rounded">cbc:UUID</code> del XML.
        </p>
      </div>

      <Button onClick={handleConsultar} disabled={loading || !xml.trim()} className="w-full">
        {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileSearch className="h-4 w-4 mr-2" />}
        {loading ? 'Procesando XML...' : 'Extraer CUFE y Consultar DIAN'}
      </Button>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {resultado ? <ResultadoConsultaDian resultado={resultado} via={origen.via} numero={origen.numero} /> : null}
    </div>
  );
}

// ── Tab 3 — Enviar Factura Prueba ─────────────────────────────────────────────
