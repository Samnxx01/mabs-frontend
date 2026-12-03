import React from 'react';
import { mensajeVisible } from '@/app/modules/parametrizacion-sistema/utils/mensajeError';
import { toast } from 'sonner';
import { useConfirmacion } from '@/app/modules/parametrizacion-sistema/components/DialogoConfirmacion';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useInterruptorCaptcha } from '../hooks/useInterruptorCaptcha';

/** Interruptor del captcha de Cloudflare (login, registro, recuperación y pagos). */
export function InterruptorCaptcha(): React.ReactElement | null {
  const vm = useInterruptorCaptcha();
  const confirmacion = useConfirmacion();
  const activo = vm.estado?.activo ?? false;

  const aplicar = async (valor: boolean) => {
    try {
      await vm.cambiar(valor);
      toast.success(valor ? 'Captcha activado.' : 'Captcha desactivado.');
    } catch (e) {
      toast.error(mensajeVisible(e, 'No se pudo cambiar el captcha.'));
    }
  };

  // Apagarlo quita una protección: se confirma. Encenderlo es directo.
  const cambiar = (valor: boolean) => {
    if (valor) { void aplicar(true); return; }
    confirmacion.pedir({
      titulo: 'Desactivar el captcha',
      descripcion: 'Dejará de pedirse la verificación de Cloudflare.',
      aviso: 'Login, registro, recuperación de contraseña y pagos quedarán sin verificación anti-bots.',
      textoConfirmar: 'Desactivar',
      peligro: true,
      accion: () => aplicar(false),
    });
  };

  if (vm.sinPermiso) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
      {confirmacion.dialogo}
      <div className="min-w-0 flex-1">
        <label htmlFor="interruptor-captcha" className="text-sm font-medium">Captcha de Cloudflare (Turnstile)</label>
        <p className="text-xs text-muted-foreground">Protege login, registro, recuperación de contraseña y pagos.</p>
        {vm.error ? <p role="alert" className="text-xs text-destructive">{vm.error}</p> : null}
      </div>
      <div className="flex items-center gap-2">
        {vm.estado && !vm.estado.configurado ? <Badge variant="outline">Sin clave secreta en el servidor</Badge> : null}
        <Badge variant={activo ? 'default' : 'secondary'}>{!vm.estado ? '—' : activo ? 'Activado' : 'Desactivado'}</Badge>
        <Switch id="interruptor-captcha" checked={activo} disabled={!vm.estado || vm.guardando} onCheckedChange={cambiar} />
      </div>
    </div>
  );
}
