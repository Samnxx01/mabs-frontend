import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Clock, Loader2, Network, RefreshCcw, Users } from 'lucide-react';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getMembresiaSeguridadReferidosMiRed } from '@/app/services/admin/arbolReferidosVouchersService';

interface Voucher {
  _id?: string;
  iud?: string;
  montoGanado?: number;
  porcentaje?: number;
  status?: 'pendiente' | 'pagado';
  motivo?: string;
  fecha?: string;
  commissionLevel?: { NombreLevel?: string; GeneracionLevel?: number } | string | null;
}

interface NodoReferido {
  usuario: { id: string; nombre?: string | null; apellido?: string | null; correo?: string | null };
  nivel: number;
  vouchersHistoricos: Voucher[];
  referidos: NodoReferido[];
}

interface RespuestaArbol {
  resumen: { totalReferidos: number; totalVouchers: number };
  arbol: NodoReferido[];
}

const dinero = (valor: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 2,
  }).format(Number(valor || 0));

const fecha = (valor?: string) =>
  valor ? new Date(valor).toLocaleString('es-CO') : 'Sin fecha';

function NodoArbol({ nodo }: { nodo: NodoReferido }) {
  const [abierto, setAbierto] = useState(true);
  const nombre = [nodo.usuario.nombre, nodo.usuario.apellido].filter(Boolean).join(' ') || 'Referido';
  const vouchers = nodo.vouchersHistoricos || [];

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setAbierto((valor) => !valor)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-muted/30"
      >
        {abierto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
          <Users className="h-4 w-4 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{nombre}</p>
          <p className="truncate text-xs text-muted-foreground">{nodo.usuario.correo || 'Correo no disponible'}</p>
        </div>
        <Badge variant="outline">Nivel {nodo.nivel}</Badge>
        <Badge variant="secondary">{vouchers.length} voucher(s)</Badge>
      </button>

      {abierto && (
        <div className="ml-5 space-y-3 border-l border-border pl-4">
          {vouchers.length > 0 && (
            <div className="space-y-2">
              {vouchers.map((voucher, indice) => (
                <div
                  key={voucher._id || voucher.iud || `${nodo.usuario.id}-${indice}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/70 p-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Badge variant={voucher.status === 'pagado' ? 'default' : 'secondary'}>
                      {voucher.status || 'pendiente'}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {voucher.motivo || 'referido'} · {fecha(voucher.fecha)}
                    </span>
                  </div>
                  <span className="text-sm font-semibold">{dinero(Number(voucher.montoGanado || 0))}</span>
                </div>
              ))}
            </div>
          )}
          {!vouchers.length && (
            <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
              Este referido todavía no tiene vouchers.
            </p>
          )}
          {nodo.referidos.map((hijo) => <NodoArbol key={hijo.usuario.id} nodo={hijo} />)}
        </div>
      )}
    </div>
  );
}

export default function ArbolReferidosVouchers() {
  const [data, setData] = useState<RespuestaArbol | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [actualizando, setActualizando] = useState(false);
  const tieneDatos = useRef(false);

  // Solo la primera carga reemplaza el árbol por el spinner. Las siguientes (botón Actualizar o aviso en vivo)
  // refrescan los datos en su sitio: no se pierden los nodos abiertos/cerrados ni se vuelve a mostrar «Consultando…».
  const cargar = useCallback(async (silencioso = false) => {
    const enSitio = silencioso || tieneDatos.current;
    if (enSitio) setActualizando(true); else setCargando(true);
    if (!silencioso) setError('');
    try {
      const response = await getMembresiaSeguridadReferidosMiRed();
      setData(response?.data || null);
      tieneDatos.current = true;
      setError('');
    } catch (err: any) {
      // Un fallo en una actualización en vivo no debe tapar los datos que ya se están viendo.
      if (!silencioso) setError(err?.message || 'No fue posible consultar tu árbol de referidos.');
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, []);

  useEffect(() => { void cargar(); }, [cargar]);

  // Comisiones y red en tiempo real: cada cambio del servidor actualiza el árbol sin recargar la página.
  useComisionesRealtime(() => cargar(true));

  const totalNodos = useMemo(() => data?.resumen?.totalReferidos || 0, [data]);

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
        <Button variant="ghost" size="sm" onClick={() => void cargar()} disabled={cargando || actualizando}>
          <RefreshCcw className={`mr-1.5 h-3.5 w-3.5 ${cargando || actualizando ? 'animate-spin' : ''}`} /> Actualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {cargando && (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Consultando árbol...
          </div>
        )}
        {!cargando && error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>
        )}
        {!cargando && data && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-[10px] text-muted-foreground">Referidos en la red</p>
                <p className="text-lg font-semibold">{totalNodos}</p>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-[10px] text-muted-foreground">Vouchers</p>
                <p className="text-lg font-semibold">{data.resumen.totalVouchers || 0}</p>
              </div>
            </div>
            {!data.arbol.length ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Clock className="h-4 w-4" /> Aún no tienes referidos registrados.
              </div>
            ) : (
              <div className="space-y-3">{data.arbol.map((nodo) => <NodoArbol key={nodo.usuario.id} nodo={nodo} />)}</div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}