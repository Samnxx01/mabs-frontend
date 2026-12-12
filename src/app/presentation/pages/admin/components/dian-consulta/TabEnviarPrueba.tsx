import { Search, Send, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { EstadoBadge } from '../../DianConsultaPartes';
import { RespuestaJson } from './RespuestaJson';
import { useTabEnviarPrueba } from './hooks/useTabEnviarPrueba';

export function TabEnviarPrueba() {
  const {
    payload,
    setPayload,
    loading,
    resultado,
    error,
    zipKey,
    zipLoading,
    zipResultado,
    zipError,
    handleEnviar,
    handleConsultarZip,
    handleReset,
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
          onChange={e => setPayload(e.target.value)}
          className="font-mono text-xs min-h-64 resize-y"
        />
      </div>

      <Button onClick={handleEnviar} disabled={loading} className="w-full">
        {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
        {loading ? 'Enviando a DIAN...' : 'Generar XML, Firmar y Enviar a DIAN'}
      </Button>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {resultado && (
        <div className="space-y-3">
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Resultado envío</span>
            <EstadoBadge esValida={resultado.data?.ok ?? false} />
          </div>

          {zipKey && (
            <div className="rounded-md border bg-success/10 border-success/20 px-3 py-3 space-y-2">
              <p className="text-xs text-success font-medium">ZipKey recibido — úsalo para consultar el estado:</p>
              <p className="font-mono text-xs break-all text-success">{zipKey}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={handleConsultarZip}
                disabled={zipLoading}
                className="text-xs h-7"
              >
                {zipLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Search className="h-3 w-3 mr-1" />}
                {zipLoading ? 'Consultando estado...' : 'Consultar estado del ZIP'}
              </Button>
            </div>
          )}

          {zipError && (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              {zipError}
            </div>
          )}

          {zipResultado && (
            <RespuestaJson data={zipResultado} label="Estado del ZIP en DIAN" />
          )}

          <RespuestaJson data={resultado} label="Respuesta envío" />
        </div>
      )}
    </div>
  );
}

// ── Tab 4 — Trazabilidad ──────────────────────────────────────────────────────
