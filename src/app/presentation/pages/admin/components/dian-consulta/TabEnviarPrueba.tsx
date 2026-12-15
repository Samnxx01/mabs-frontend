import { Send, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ResultadoEnvioPrueba } from './ResultadoEnvioPrueba';
import { useTabEnviarPrueba } from './hooks/useTabEnviarPrueba';

/** Pestaña «Enviar prueba»: edita el payload y lo envía al set de pruebas DIAN. Sin lógica: todo viene del hook. */
export function TabEnviarPrueba() {
  const {
    payload, setPayload, loading, resultado, error,
    zipKey, zipLoading, zipResultado, zipError,
    handleEnviar, handleConsultarZip, handleCancelar, handleReset,
  } = useTabEnviarPrueba();

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="payload-input">Payload JSON (POST /api/dian/test/enviar)</Label>
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={handleReset}>
            <RefreshCw className="h-3 w-3 mr-1" /> Datos de prueba
          </Button>
        </div>
        <Textarea
          id="payload-input"
          value={payload}
          onChange={(e) => setPayload(e.target.value)}
          className="font-mono text-xs min-h-64 resize-y"
        />
      </div>

      <div className="flex gap-2">
        <Button onClick={handleEnviar} disabled={loading} className="flex-1">
          {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
          {loading ? 'Enviando a DIAN...' : 'Generar XML, Firmar y Enviar a DIAN'}
        </Button>
        {loading && <Button variant="outline" onClick={handleCancelar}>Cancelar</Button>}
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {resultado && (
        <ResultadoEnvioPrueba
          resultado={resultado}
          zipKey={zipKey}
          zipLoading={zipLoading}
          zipResultado={zipResultado}
          zipError={zipError}
          onConsultarZip={handleConsultarZip}
          onCancelar={handleCancelar}
        />
      )}
    </div>
  );
}
