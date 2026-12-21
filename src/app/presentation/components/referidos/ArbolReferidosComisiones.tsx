import type { RespuestaArbol, ResumenComisionesRed } from '@/app/services/referidos/redComisionesTipos';
import NodoReferidoComisiones from './NodoReferidoComisiones';
import { dinero } from '@/app/utils/formatoComisionesRed';
export type { ResumenComisionesRed } from '@/app/services/referidos/redComisionesTipos';
import Precarga from '@/app/presentation/components/common/Precarga';
import { useEffect } from 'react';
import { Clock, List, Network, RefreshCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useArbolReferidosVouchers } from '@/app/hooks/membresia/useArbolReferidosVouchers';
import ConciliacionComisionesModal from './ConciliacionComisionesModal';
import PaginacionRed from './PaginacionRed';
import FiltroUsuarioRed from './FiltroUsuarioRed';
import { useVistaRed } from '@/app/hooks/referidos/useVistaRed';
import MapaRedReferidos from './MapaRedReferidos';
import { usePaginaRed } from '@/app/hooks/referidos/usePaginaRed';

/**
 * Capas y carga:
 * - Carga: segun quien la monte (lazy por nombre si es ruta dinamica).
 * - Componente -> hook (hooks/membresia/useArbolReferidosVouchers.ts) -> arbolReferidosVouchersService -> cliente HTTP.
 * - Peticiones: una al montar.
 * - Recarga y cache: boton y aviso de comisiones en tiempo real; cache NO EXISTE.
 */
export default function ArbolReferidosVouchers({ desdePerfil = false, onResumen }: { desdePerfil?: boolean; onResumen?: (resumen: ResumenComisionesRed | null) => void }) {
  const estado = useArbolReferidosVouchers<RespuestaArbol>(desdePerfil);
  const { data } = estado;
  useEffect(() => { onResumen?.(data?.resumen || null); }, [data, onResumen]);
  return <ArbolReferidosVista estado={estado} desdePerfil={desdePerfil} />;
}

export function ArbolReferidosVista({ estado, desdePerfil = false, onInvitar }: {
  estado: ReturnType<typeof useArbolReferidosVouchers<RespuestaArbol>>; desdePerfil?: boolean;
  /** Acción del botón «Invitar» del mapa; sin ella no se muestra. */
  onInvitar?: () => void;
}) {
  const [vista, setVista] = useVistaRed();
  const { data, cargando, error, actualizando, cargar, totalNodos, paginacion, cambiarPagina, cambiarLimite } = estado;
  const beneficiarios = usePaginaRed(data?.resumen.beneficiarios || []);

  return (
    <Card className="border border-border shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Network className="h-4 w-4" /> Árbol de referidos
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Tus referidos directos y todos los niveles de su subárbol.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
        {!desdePerfil && <ConciliacionComisionesModal onProcesado={() => cargar(true)} />}
        <div role="group" aria-label="Cómo ver la red" className="flex rounded-lg border border-border p-0.5">
          <Button type="button" variant={vista === 'mapa' ? 'secondary' : 'ghost'} size="sm" className="h-7 px-2 text-xs" aria-pressed={vista === 'mapa'} onClick={() => setVista('mapa')}>
            <Network className="mr-1 h-3.5 w-3.5" /> Mapa
          </Button>
          <Button type="button" variant={vista === 'lista' ? 'secondary' : 'ghost'} size="sm" className="h-7 px-2 text-xs" aria-pressed={vista === 'lista'} onClick={() => setVista('lista')}>
            <List className="mr-1 h-3.5 w-3.5" /> Lista
          </Button>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void cargar()} disabled={cargando || actualizando}>
          <RefreshCcw className={`mr-1.5 h-3.5 w-3.5 ${cargando || actualizando ? 'animate-spin' : ''}`} /> Actualizar
        </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {cargando && (
          <Precarga variante="seccion" mensaje="Consultando árbol" />
        )}
        {!cargando && error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>
        )}
        {!cargando && data && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-[10px] text-muted-foreground">Referidos en la red</p>
                <p className="text-lg font-semibold">{totalNodos}</p>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-[10px] text-muted-foreground">Vouchers</p>
                <p className="text-lg font-semibold">{data.resumen.totalVouchers || 0}</p>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-[10px] text-muted-foreground">Total generado en esta red</p>
                <p className="text-lg font-semibold">{dinero(data.resumen.totalGenerado || 0)}</p>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-[10px] text-muted-foreground">Tu ganancia en esta red</p>
                <p className="text-lg font-semibold">{dinero(data.resumen.totalPropio || 0)}</p>
              </div>
            </div>
            <FiltroUsuarioRed beneficiarios={data.resumen.beneficiarios || []} comisiones={data.comisiones || []}>
            {vista === 'lista' && desdePerfil && <p className="rounded-lg border p-3 text-xs">
              <span className="font-semibold">Tu referidor directo: </span>
              {data.referidor ? <>{data.referidor.nombre !== data.referidor.correo && `${data.referidor.nombre} · `}{data.referidor.correo}</> : 'No tienes un referidor registrado.'}
            </p>}
            {vista === 'mapa' ? (
              <MapaRedReferidos arbol={data.arbol} referidor={data.referidor} ganancia={data.resumen.totalPropio || 0} onInvitar={onInvitar} />
            ) : !data.arbol.length ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Clock className="h-4 w-4" /> Aún no tienes referidos registrados.
              </div>
            ) : (
              <div className="space-y-3">{data.arbol.map((nodo) => <NodoReferidoComisiones key={nodo.usuario.id} nodo={nodo} />)}</div>
            )}
            {paginacion && <PaginacionRed {...paginacion} nombre="Ramas principales" cambiarPagina={cambiarPagina}
              cambiarLimite={cambiarLimite} disabled={cargando || actualizando} />}
            {!!data.resumen.beneficiarios?.length && <div className="space-y-1 rounded-lg border p-3 text-xs">
              <p className="font-semibold">Acumulado por beneficiario</p>
              {beneficiarios.items.map(fila => <p key={fila.usuarioId}>{fila.correo || 'Beneficiario'}: <strong>{dinero(fila.totalGenerado)}</strong> · Pendiente {dinero(fila.totalPendiente)} · Pagado {dinero(fila.totalPagado)}</p>)}
              <PaginacionRed {...beneficiarios} nombre="Beneficiarios" />
            </div>}
            </FiltroUsuarioRed>
          </>
        )}
      </CardContent>
    </Card>
  );
}
