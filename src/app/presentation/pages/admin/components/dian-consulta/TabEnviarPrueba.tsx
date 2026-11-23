import { useState } from 'react';
import { Search, Send, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { enviarFacturaPrueba, consultarEstadoZip, type DianEnvioResponse, type DianZipEstadoResponse } from '@/app/services/dianService';
import { PAYLOAD_INICIAL } from '../../hooks/qrScannerModalTipos';
import { EstadoBadge } from '../../DianConsultaPartes';
import { RespuestaJson } from './RespuestaJson';

export function TabEnviarPrueba() {
  const [payload, setPayload] = useState(JSON.stringify(PAYLOAD_INICIAL, null, 2));
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianEnvioResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [zipKey, setZipKey] = useState<string | null>(null);
  const [zipLoading, setZipLoading] = useState(false);
  const [zipResultado, setZipResultado] = useState<DianZipEstadoResponse | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);

  const handleEnviar = async () => {
    setError(null);
    setResultado(null);
    setZipKey(null);
    setZipResultado(null);

    let parsed: any;
    try {
      parsed = JSON.parse(payload);
    } catch {
      setError('El JSON del payload no es válido. Corrígelo antes de enviar.');
      return;
    }

    setLoading(true);
    try {
      const res = await enviarFacturaPrueba(parsed);
      setResultado(res);
      if (res.data?.zipKey) {
        setZipKey(res.data.zipKey);
      }
    } catch (err: any) {
      setError(err?.message || 'Error al enviar la factura a DIAN');
    } finally {
      setLoading(false);
    }
  };

  const handleConsultarZip = async () => {
    if (!zipKey) return;
    setZipLoading(true);
    setZipError(null);
    try {
      const res = await consultarEstadoZip(zipKey);
      setZipResultado(res);
    } catch (err: any) {
      setZipError(err?.message || 'Error al consultar el estado del ZIP');
    } finally {
      setZipLoading(false);
    }
  };

  const handleReset = () => {
    setPayload(JSON.stringify(PAYLOAD_INICIAL, null, 2));
    setResultado(null);
    setError(null);
    setZipKey(null);
    setZipResultado(null);
  };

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
