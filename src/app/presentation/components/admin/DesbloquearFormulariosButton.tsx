import React, { useCallback, useEffect, useState } from 'react';
import { History, Loader2, LockOpen, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import formularioBloqueoService, { type FormularioBloqueo } from '@/app/services/formularioBloqueoService';
import AuditoriaCrudModal from '@/app/presentation/components/auditoria/AuditoriaCrudModal';

const REFRESCO_CONTADOR_MS = 60_000;
const REFRESCO_LISTA_MS = 10_000;

const NOMBRES_FORMULARIO: Record<string, string> = {
  USUARIO_TENANT: 'Edición de usuario',
};

const formatearFecha = (valor: string): string => {
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? ''
    : fecha.toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
};

/**
 * Botón general de las vistas privadas: lista los formularios que algún usuario tiene abiertos (y por tanto
 * bloqueados para los demás) y permite desbloquearlos. Solo lo ven DIOS y los usuarios principales; el servidor
 * valida el permiso de cada desbloqueo.
 */
export default function DesbloquearFormulariosButton(): React.ReactElement | null {
  const { user } = useAuth();
  const u = user as any;
  const esDios = [u?.rolInfo?.nombre, u?.auth?.rol?.nombre, u?.auth?.tenantScope?.rol?.nombre, u?.rol, u?.role]
    .some((valor) => typeof valor === 'string' && valor.trim().toUpperCase() === 'DIOS');
  const autorizado = Boolean(user) && (esDios || u?.usuarioPrincipalRol === true);

  const [abierto, setAbierto] = useState(false);

  const [auditoriaAbierta, setAuditoriaAbierta] = useState(false);
  const [bloqueos, setBloqueos] = useState<FormularioBloqueo[]>([]);
  const [cargando, setCargando] = useState(false);
  const [desbloqueandoId, setDesbloqueandoId] = useState<string | null>(null);

  const cargar = useCallback(async (silencioso = false, forzar = false): Promise<void> => {
    if (!silencioso) setCargando(true);
    try {
      setBloqueos(await formularioBloqueoService.listar(forzar || !silencioso));
    } catch {
      /* se conserva la última lista */
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  // El contador del botón se actualiza de forma pasiva; con el panel abierto, más seguido.
  useEffect(() => {
    if (!autorizado) return undefined;
    void cargar(true);
    const timer = setInterval(() => {
      // Con la pestaña oculta no se consulta: al volver se refresca en el siguiente ciclo.
      if (typeof document !== 'undefined' && document.hidden) return;
      void cargar(true);
    }, abierto ? REFRESCO_LISTA_MS : REFRESCO_CONTADOR_MS);
    return () => clearInterval(timer);
  }, [autorizado, abierto, cargar]);

  if (!autorizado) return null;

  const desbloquear = async (bloqueo: FormularioBloqueo): Promise<void> => {
    setDesbloqueandoId(bloqueo.id);
    try {
      await formularioBloqueoService.desbloquear(bloqueo.id);
      toast.success('Formulario desbloqueado');
      await cargar(true, true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo desbloquear el formulario');
    } finally {
      setDesbloqueandoId(null);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="relative h-9 w-9"
        onClick={() => { setAbierto(true); void cargar(); }}
        title="Formularios bloqueados"
      >
        <LockOpen className="h-5 w-5" />
        {bloqueos.length > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-semibold text-white">
            {bloqueos.length}
          </span>
        ) : null}
        <span className="sr-only">Formularios bloqueados</span>
      </Button>

      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LockOpen className="h-5 w-5 text-primary" />
              Formularios bloqueados
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="ml-auto h-8 w-8"
                title="Ver auditoría de desbloqueos"
                onClick={() => setAuditoriaAbierta(true)}
              >
                <History className="h-4 w-4" />
                <span className="sr-only">Auditoría de desbloqueos</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => { void cargar(); }}
                disabled={cargando}
              >
                <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
                <span className="sr-only">Actualizar</span>
              </Button>
            </DialogTitle>
          </DialogHeader>

          {cargando && bloqueos.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Cargando…
            </div>
          ) : bloqueos.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
              No hay formularios bloqueados en este momento.
            </p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-border overflow-auto rounded-lg border border-border">
              {bloqueos.map((bloqueo) => (
                <li key={bloqueo.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {NOMBRES_FORMULARIO[bloqueo.recurso] ?? bloqueo.recurso}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      Abierto por {bloqueo.usuarioNombre || bloqueo.usuarioCorreo}
                      {bloqueo.propio ? ' (tú)' : ''} · {formatearFecha(bloqueo.desde)}
                    </p>
                    {bloqueo.vista ? (
                      <p className="truncate text-[11px] text-muted-foreground">{bloqueo.vista}</p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={desbloqueandoId === bloqueo.id}
                    onClick={() => { void desbloquear(bloqueo); }}
                  >
                    {desbloqueandoId === bloqueo.id ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : null}
                    Desbloquear
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <AuditoriaCrudModal
        open={auditoriaAbierta}
        onOpenChange={setAuditoriaAbierta}
        entidad="BLOQUEO_FORMULARIO"
        titulo="Auditoría · Desbloqueo de formularios"
      />
    </>
  );
}
