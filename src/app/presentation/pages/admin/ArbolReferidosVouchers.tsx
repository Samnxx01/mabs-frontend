import { useEffect } from 'react';
import { List, Network, RefreshCcw } from 'lucide-react';
import Precarga from '@/app/presentation/components/common/Precarga';
import RedReferidosContenido from '@/app/presentation/components/referidos/RedReferidosContenido';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useArbolReferidosVouchers } from '@/app/hooks/membresia/useArbolReferidosVouchers';
import { useVistaRed } from '@/app/hooks/referidos/useVistaRed';
import type { RespuestaArbol, ResumenRed } from '@/app/services/referidos/redReferidosTipos';

/**
 * Capas y carga:
 * - Carga: segun quien la monte (lazy por nombre si es ruta dinamica).
 * - Componente -> hook (hooks/membresia/useArbolReferidosVouchers.ts) -> arbolReferidosVouchersService -> cliente HTTP.
 * - Peticiones: una al montar.
 * - Recarga y cache: boton y aviso de comisiones en tiempo real; cache NO EXISTE.
 */
export default function ArbolReferidosVouchers({ onResumen }: { onResumen?: (resumen: ResumenRed | null) => void }) {
  const { data, cargando, error, actualizando, cargar } = useArbolReferidosVouchers<RespuestaArbol>();
  const red = useVistaRed(data?.arbol ?? SIN_REFERIDOS, data?.resumen.totalPropio || 0);

  useEffect(() => { onResumen?.(data?.resumen ?? null); }, [data, onResumen]);

  return (
    <Card className="border border-border shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Network className="h-4 w-4" /> Árbol de referidos
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Tus referidos directos y todos los niveles de su subárbol.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg border border-border p-1">
            <Button size="sm" variant={red.vista === 'mapa' ? 'default' : 'ghost'} aria-pressed={red.vista === 'mapa'} onClick={() => red.setVista('mapa')}>
              <Network className="mr-1 h-3.5 w-3.5" /> Mapa
            </Button>
            <Button size="sm" variant={red.vista === 'lista' ? 'default' : 'ghost'} aria-pressed={red.vista === 'lista'} onClick={() => red.setVista('lista')}>
              <List className="mr-1 h-3.5 w-3.5" /> Lista
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void cargar()} disabled={cargando || actualizando}>
            <RefreshCcw className={`mr-1.5 h-3.5 w-3.5 ${cargando || actualizando ? 'animate-spin' : ''}`} /> Actualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {cargando && <Precarga variante="seccion" mensaje="Consultando árbol" />}
        {!cargando && error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>
        )}
        {!cargando && data && <RedReferidosContenido resumen={data.resumen} red={red} />}
      </CardContent>
    </Card>
  );
}

const SIN_REFERIDOS: RespuestaArbol['arbol'] = [];
