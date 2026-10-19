import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getSocket } from '@/app/socket/socketService';
import { SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';
import vinculacionesAutomaticasService, {
  VINCULACION_AUTOMATICA_EVENTO,
  type VinculacionAutomatica,
} from '@/app/services/vinculacionesAutomaticasService';

const CLAVE_VISTO = 'mabs_vinculaciones_vistas_hasta';
const MAXIMO_EN_LISTA = 50;

const leerVisto = (): number => {
  try {
    return Number(localStorage.getItem(CLAVE_VISTO)) || 0;
  } catch {
    return 0;
  }
};

const guardarVisto = (marca: number): void => {
  try {
    localStorage.setItem(CLAVE_VISTO, String(marca));
  } catch {
    /* almacenamiento no disponible */
  }
};

const formatearFecha = (valor: string): string => {
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? ''
    : fecha.toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
};

/**
 * Campana del navbar (solo DIOS): muestra las APIs que se vincularon solas a su vista. Se actualiza en vivo por
 * socket; el contador cuenta las que llegaron después de la última vez que se abrió el panel.
 */
export default function VinculacionesAutomaticasButton(): React.ReactElement | null {
  const { user } = useAuth();
  const u = user as any;
  const esDios = [u?.rolInfo?.nombre, u?.auth?.rol?.nombre, u?.auth?.tenantScope?.rol?.nombre, u?.rol, u?.role]
    .some((valor) => typeof valor === 'string' && valor.trim().toUpperCase() === 'DIOS');

  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [filas, setFilas] = useState<VinculacionAutomatica[]>([]);
  const [visto, setVisto] = useState<number>(leerVisto);

  const cargar = useCallback(async (): Promise<void> => {
    setCargando(true);
    try {
      setFilas(await vinculacionesAutomaticasService.listar());
    } catch {
      /* se conserva la última lista */
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (esDios) void cargar();
  }, [esDios, cargar]);

  // Avisos en vivo: la instancia del socket puede crearse después de montar el botón.
  useEffect(() => {
    if (!esDios) return undefined;
    const alLlegar = (nueva: VinculacionAutomatica): void => {
      setFilas((previas) => (previas.some((f) => f.id === nueva.id) ? previas : [nueva, ...previas].slice(0, MAXIMO_EN_LISTA)));
      toast.success(`API vinculada: ${nueva.metodo} ${nueva.apiPath} → ${nueva.vista}`, { toastId: `vinculo-${nueva.id}` });
    };
    let observado = getSocket();
    observado?.on(VINCULACION_AUTOMATICA_EVENTO, alLlegar);
    const alCrearSocket = (evento: Event): void => {
      const socket = (evento as CustomEvent).detail;
      if (!socket || socket === observado) return;
      observado?.off(VINCULACION_AUTOMATICA_EVENTO, alLlegar);
      observado = socket;
      observado?.on(VINCULACION_AUTOMATICA_EVENTO, alLlegar);
    };
    window.addEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
    return () => {
      window.removeEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
      observado?.off(VINCULACION_AUTOMATICA_EVENTO, alLlegar);
    };
  }, [esDios]);

  const nuevas = useMemo(
    () => filas.filter((f) => new Date(f.fecha).getTime() > visto).length,
    [filas, visto],
  );

  if (!esDios) return null;

  const abrir = (): void => {
    setAbierto(true);
    void cargar();
    const marca = Date.now();
    guardarVisto(marca);
    setVisto(marca);
  };

  return (
    <>
      <Button variant="ghost" size="icon" className="relative h-9 w-9" onClick={abrir} title="APIs vinculadas automáticamente">
        <Bell className="h-5 w-5" />
        {nuevas > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-semibold text-white">
            {nuevas}
          </span>
        ) : null}
        <span className="sr-only">APIs vinculadas automáticamente</span>
      </Button>

      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Vinculaciones automáticas
              <Button type="button" variant="ghost" size="icon" className="ml-auto h-8 w-8" onClick={() => void cargar()} disabled={cargando}>
                <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
                <span className="sr-only">Actualizar</span>
              </Button>
            </DialogTitle>
            <DialogDescription>
              APIs que quedaron registradas solas, enlazadas a la vista desde la que se consumieron. Desde ese momento rigen para todos los usuarios.
            </DialogDescription>
          </DialogHeader>

          {cargando && filas.length === 0 ? (
            <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : filas.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Todavía no se ha vinculado ninguna API automáticamente.</p>
          ) : (
            <ul className="space-y-2">
              {filas.map((fila) => (
                <li key={fila.id} className="rounded-md border border-border p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{fila.metodo}</Badge>
                    <code className="break-all text-xs">{fila.apiPath}</code>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Vista: <span className="font-medium text-foreground">{fila.vista}</span>
                    {fila.usuario ? ` · por ${fila.usuario}` : ''}
                    {formatearFecha(fila.fecha) ? ` · ${formatearFecha(fila.fecha)}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
