import { memo } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { DianEnvioResponse, DianZipEstadoResponse } from '@/app/services/dianService';
import { resumenEnvioPrueba } from '@/app/services/dianService';
import { EstadoBadge } from '../../DianConsultaPartes';
import { RespuestaJson } from './RespuestaJson';

interface Props {
  resultado: DianEnvioResponse;
  zipKey: string | null;
  zipLoading: boolean;
  zipResultado: DianZipEstadoResponse | null;
  zipError: string | null;
  onConsultarZip: () => void;
  onCancelar: () => void;
}

/** Resultado del envío de prueba (presentacional y memoizado: no se repinta mientras se escribe el payload). */
export const ResultadoEnvioPrueba = memo(function ResultadoEnvioPrueba({
  resultado, zipKey, zipLoading, zipResultado, zipError, onConsultarZip, onCancelar,
}: Props) {
  const ok = resultado.data?.ok ?? false;
  return (
    <div className="space-y-3">
      <Separator />
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Resultado envío</span>
        <EstadoBadge esValida={ok} />
      </div>
      <p className={`text-xs ${ok ? 'text-success' : 'text-destructive'}`}>{resumenEnvioPrueba(resultado)}</p>

      {zipKey && (
        <div className="rounded-md border bg-success/10 border-success/20 px-3 py-3 space-y-2">
          <p className="text-xs text-success font-medium">ZipKey recibido — úsalo para consultar el estado:</p>
          <p className="font-mono text-xs break-all text-success">{zipKey}</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={onConsultarZip} disabled={zipLoading} className="text-xs h-7">
              {zipLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Search className="h-3 w-3 mr-1" />}
              {zipLoading ? 'Consultando estado...' : 'Consultar estado del ZIP'}
            </Button>
            {zipLoading && (
              <Button size="sm" variant="ghost" onClick={onCancelar} className="text-xs h-7">Cancelar</Button>
            )}
          </div>
        </div>
      )}

      {zipError && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {zipError}
        </div>
      )}

      {zipResultado && <RespuestaJson data={zipResultado} label="Estado del ZIP en DIAN" />}

      <RespuestaJson data={resultado} label="Respuesta envío" />
    </div>
  );
});
