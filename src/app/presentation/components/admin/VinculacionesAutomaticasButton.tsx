import React from 'react';
import { Bell, CheckCircle2, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SINCRONIZAR_VISTA_EVENTO } from '@/app/hooks/useSincronizacionEndpointsVista';
import { useVinculacionesAutomaticasButton } from './hooks/useVinculacionesAutomaticasButton';
import { formatearFecha } from './hooks/vinculacionesAutomaticasButtonTipos';

export default function VinculacionesAutomaticasButton(): React.ReactElement | null {
  const {
    esDios,
    cargar,
    marcarVisto,
    filasVisibles,
    nuevas,
    descartar,
    abierto,
    setAbierto,
    cargando,
    filas,
    visto,
    vistoAlAbrir,
    setVistoAlAbrir,
    aviso,
    setAviso,
  } = useVinculacionesAutomaticasButton();

  if (!esDios) return null;

  const abrir = async (): Promise<void> => {
    setVistoAlAbrir(visto);
    setAviso(null);
    setAbierto(true);
    marcarVisto(await cargar());
  };

  const cambiarAbierto = (valor: boolean): void => {
    setAbierto(valor);
    if (!valor) marcarVisto(filas);
  };

  const titulo = nuevas > 0
    ? `${nuevas} API${nuevas === 1 ? '' : 's'} vinculada${nuevas === 1 ? '' : 's'} automáticamente sin revisar`
    : 'APIs vinculadas automáticamente';

  return (
    <>
      <span className="relative inline-flex">
      <Button variant="ghost" size="icon" className="relative h-9 w-9" onClick={() => void abrir()} title={titulo}>
        <Bell className={`h-5 w-5 ${nuevas > 0 ? 'text-emerald-600' : ''}`} />
        {nuevas > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 animate-pulse items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-semibold text-white">
            {nuevas > 99 ? '99+' : nuevas}
          </span>
        ) : null}
        <span className="sr-only">{titulo}</span>
      </Button>

      {aviso ? (
        <div
          role="status"
          aria-live="polite"
          className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[85vw] rounded-md border border-emerald-600/40 bg-background p-3 text-left text-sm shadow-lg"
        >
          <button type="button" className="flex w-full items-start gap-2 text-left" onClick={() => void abrir()}>
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span className="break-all">API vinculada: {aviso.metodo} {aviso.apiPath} → {aviso.vista}</span>
          </button>
          <button
            type="button"
            className="absolute right-1.5 top-1 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setAviso(null)}
            aria-label="Cerrar aviso"
          >
            ×
          </button>
        </div>
      ) : null}
      </span>

      <Dialog open={abierto} onOpenChange={cambiarAbierto}>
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

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/30 p-3 text-sm">
            <p className="min-w-0 flex-1 text-muted-foreground">
              Al abrir cada vista se sincronizan solos sus endpoints (los grabados y los de sus modales). Si abriste algo
              después, puedes forzarlo ahora.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => window.dispatchEvent(new CustomEvent(SINCRONIZAR_VISTA_EVENTO))}
            >
              <RefreshCw className="h-4 w-4" />
              Sincronizar esta vista
            </Button>
          </div>

          {filasVisibles.length > 0 ? (
            <div className="flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={() => descartar(filasVisibles.map((f) => f.id))}>
                <Trash2 className="h-4 w-4" />
                Limpiar todas
              </Button>
            </div>
          ) : null}

          {cargando && filasVisibles.length === 0 ? (
            <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : filasVisibles.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No hay vinculaciones automáticas pendientes.</p>
          ) : (
            <ul className="space-y-2">
              {filasVisibles.map((fila) => (
                <li key={fila.id} className="rounded-md border border-border p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{fila.metodo}</Badge>
                    <code className="break-all text-xs">{fila.apiPath}</code>
                    {new Date(fila.fecha).getTime() > vistoAlAbrir ? (
                      <Badge className="ml-auto bg-emerald-600 text-white hover:bg-emerald-600">Nuevo</Badge>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={`h-6 w-6 ${new Date(fila.fecha).getTime() > vistoAlAbrir ? '' : 'ml-auto'}`}
                      onClick={() => descartar([fila.id])}
                      title="Quitar de la lista"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span className="sr-only">Quitar de la lista</span>
                    </Button>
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
