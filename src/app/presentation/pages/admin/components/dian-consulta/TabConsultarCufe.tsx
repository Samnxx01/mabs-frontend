import { Search, Loader2, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { QrScannerModal, EstadoBadge } from '../../DianConsultaPartes';
import { RespuestaJson } from './RespuestaJson';
import { BotonAyudaDian, ReglasDianConAyuda } from '@/app/presentation/components/dian/AyudaDian';
import { ayudaCodigoRespuestaDian } from '@/app/utils/ayudaDian';
import { useTabConsultarCufe } from './hooks/useTabConsultarCufe';

export function TabConsultarCufe() {
  const {
    cufe,
    cambiarCufe,
    loading,
    resultado,
    error,
    scannerAbierto,
    setScannerAbierto,
    handleConsultar,
    handleCufeEscaneado,
  } = useTabConsultarCufe();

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
            onChange={e => cambiarCufe(e.target.value)}
            placeholder="a3f2b1c4d5e6... (96 caracteres)"
            className="font-mono text-xs"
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
              <p className="flex items-center gap-1 font-mono font-semibold">{resultado.data?.codigoEstado || '—'}<BotonAyudaDian ayuda={ayudaCodigoRespuestaDian(resultado.data?.codigoEstado)} etiqueta="Ayuda del código de respuesta" /></p>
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
          {resultado.data?.mensajeError ? <ReglasDianConAyuda fuente={resultado.data.mensajeError} /> : null}
          <RespuestaJson data={resultado} label="Respuesta completa" />
        </div>
      )}
    </div>
  );
}

// ── Tab 2 — Consultar desde XML ───────────────────────────────────────────────
