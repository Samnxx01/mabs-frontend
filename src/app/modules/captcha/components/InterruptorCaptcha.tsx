import React from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useInterruptorCaptcha } from '../hooks/useInterruptorCaptcha';

/** Interruptor del captcha de Cloudflare (login, registro, recuperación y pagos). */
export function InterruptorCaptcha(): React.ReactElement | null {
  const vm = useInterruptorCaptcha();
  const activo = vm.estado?.activo ?? false;

  const cambiar = async (valor: boolean) => {
    if (!valor && !window.confirm('¿Desactivar el captcha? Login, registro, recuperación y pagos quedarán sin verificación anti-bots.')) return;
    try {
      await vm.cambiar(valor);
      toast.success(valor ? 'Captcha activado.' : 'Captcha desactivado.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cambiar el captcha.');
    }
  };

  if (vm.sinPermiso) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
      <div className="min-w-0 flex-1">
        <label htmlFor="interruptor-captcha" className="text-sm font-medium">Captcha de Cloudflare (Turnstile)</label>
        <p className="text-xs text-muted-foreground">Protege login, registro, recuperación de contraseña y pagos.</p>
        {vm.error ? <p role="alert" className="text-xs text-destructive">{vm.error}</p> : null}
      </div>
      <div className="flex items-center gap-2">
        {vm.estado && !vm.estado.configurado ? <Badge variant="outline">Sin clave secreta en el servidor</Badge> : null}
        <Badge variant={activo ? 'default' : 'secondary'}>{!vm.estado ? '—' : activo ? 'Activado' : 'Desactivado'}</Badge>
        <Switch id="interruptor-captcha" checked={activo} disabled={!vm.estado || vm.guardando} onCheckedChange={(valor) => void cambiar(valor)} />
      </div>
    </div>
  );
}
