import { useState } from 'react';
import { Search, Loader2, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { consultarCufe, type DianConsultaCufeResponse } from '@/app/services/dianService';
import { QrScannerModal, EstadoBadge } from '../../DianConsultaPartes';
import { RespuestaJson } from './RespuestaJson';

export function TabConsultarCufe() {
  const [cufe, setCufe] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianConsultaCufeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scannerAbierto, setScannerAbierto] = useState(false);

  const handleConsultar = async () => {
    if (cufe.trim().length !== 96) {
      setError('El CUFE debe tener exactamente 96 caracteres hexadecimales.');
      return;
    }
    setLoading(true);
    setError(null);
    setResultado(null);
    try {
      const res = await consultarCufe(cufe.trim());
      setResultado(res);
    } catch (err: any) {
      setError(err?.message || 'Error al consultar DIAN');
    } finally {
      setLoading(false);
    }
  };

  const handleCufeEscaneado = (cufeDetectado: string) => {
    setScannerAbierto(false);
    setCufe(cufeDetectado);
    setError(null);
    setResultado(null);
  };

  return (
    <div className="space-y-4">
      {scannerAbierto && (
        <QrScannerModal
          onCufeDetectado={handleCufeEscaneado}
          onClose={() => setScannerAbierto(false)}
        />
      )}

      <div className="space-y-2">
        <Label htmlFor="cufe-input">CUFE (hash SHA384 — 96 caracteres hex)</Label>
        <div className="flex gap-2">
          <Input
            id="cufe-input"
            value={cufe}
            onChange={e => setCufe(e.target.value)}
            placeholder="a3f2b1c4d5e6... (96 caracteres)"
            className="font-mono text-xs"
            maxLength={96}
          />
          <Button
            variant="outline"
            onClick={() => setScannerAbierto(true)}
            disabled={loading}
            title="Escanear QR de la factura"
          >
            <ScanLine className="h-4 w-4" />
          </Button>
          <Button onClick={handleConsultar} disabled={loading || cufe.trim().length === 0}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span className="ml-2">{loading ? 'Consultando...' : 'Consultar'}</span>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Caracteres ingresados: <span className={cufe.length === 96 ? 'text-success font-semibold' : 'text-muted-foreground'}>{cufe.length}/96</span>
          {' · '}
          <button
            type="button"
            className="underline hover:text-foreground transition-colors"
            onClick={() => setScannerAbierto(true)}
          >
            Escanear QR de la factura
          </button>
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {resultado && (
        <div className="space-y-3">
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Resultado</span>
            <EstadoBadge esValida={resultado.data?.esValida ?? false} />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground text-xs">Código estado</span>
              <p className="font-mono font-semibold">{resultado.data?.codigoEstado || '—'}</p>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">Descripción</span>
              <p className="font-semibold">{resultado.data?.descripcion || '—'}</p>
            </div>
          </div>
          {resultado.data?.mensajeError && (
            <div className="rounded-md bg-warning/10 border border-warning/20 px-3 py-2 text-xs text-warning">
              <strong>Error DIAN:</strong> {resultado.data.mensajeError}
            </div>
          )}
          <RespuestaJson data={resultado} label="Respuesta completa" />
        </div>
      )}
    </div>
  );
}

// ── Tab 2 — Consultar desde XML ───────────────────────────────────────────────
