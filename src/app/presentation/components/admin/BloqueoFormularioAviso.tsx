import React, { useState } from 'react';
import { Loader2, Lock, LockOpen } from 'lucide-react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import formularioBloqueoService from '@/app/services/formularioBloqueoService';
import type { EstadoBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';

const formatearDesde = (valor?: string): string => {
  if (!valor) return '';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? ''
    : fecha.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
};

/**
 * Aviso de un formulario bloqueado por otro usuario (o cuyo bloqueo se perdió). Quien tenga permiso puede
 * desbloquearlo desde aquí; el servidor valida el permiso.
 */
export default function BloqueoFormularioAviso({ estado }: { estado: EstadoBloqueoFormulario }): React.ReactElement | null {
  const [desbloqueando, setDesbloqueando] = useState(false);

  if (estado.cargando) return null;
  if (!estado.bloqueado && !estado.perdido) return null;

  const quien = estado.bloqueo?.usuarioNombre || estado.bloqueo?.usuarioCorreo || 'otro usuario';
  const desde = formatearDesde(estado.bloqueo?.desde);

  const desbloquear = async (): Promise<void> => {
    if (!estado.bloqueo?.id) return;
    setDesbloqueando(true);
    try {
      await formularioBloqueoService.desbloquear(estado.bloqueo.id);
      toast.success('Formulario desbloqueado');
      estado.reintentar();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo desbloquear el formulario');
    } finally {
      setDesbloqueando(false);
    }
  };

  return (
    <div
      role="alert"
      className="mb-4 flex flex-col gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        {estado.perdido ? (
          <span>
            Tu edición se liberó (la desbloquearon o venció por inactividad). Vuelve a abrirla para seguir editando.
          </span>
        ) : (
          <span>
            Este formulario está bloqueado por <strong>{quien}</strong>
            {desde ? ` desde las ${desde}` : ''}. Solo puedes verlo hasta que lo cierre.
          </span>
        )}
      </div>
      {estado.perdido ? (
        <Button type="button" size="sm" variant="outline" onClick={estado.reintentar}>
          Reintentar
        </Button>
      ) : (
        <Button type="button" size="sm" variant="outline" disabled={desbloqueando} onClick={() => { void desbloquear(); }}>
          {desbloqueando ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <LockOpen className="mr-1 h-3.5 w-3.5" />}
          Desbloquear
        </Button>
      )}
    </div>
  );
}
