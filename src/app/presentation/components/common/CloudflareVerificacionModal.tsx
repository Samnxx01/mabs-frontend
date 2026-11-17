import { AlertTriangle, CheckCircle2, Clock, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { TurnstileGate, TurnstileStatus } from '@/app/hooks/useTurnstile';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  captcha: TurnstileGate;
  /** Qué se protege, para el texto del modal (p. ej. «el pago de tu membresía»). */
  contexto?: string;
};

const ESTADO_UI: Record<TurnstileStatus, { titulo: string; icono: typeof ShieldCheck; clase: string }> = {
  deshabilitada: { titulo: 'No se requiere verificación', icono: ShieldCheck, clase: 'text-muted-foreground' },
  pendiente: { titulo: 'Completa la verificación', icono: ShieldCheck, clase: 'text-muted-foreground' },
  cargando: { titulo: 'Preparando verificación…', icono: Loader2, clase: 'text-muted-foreground' },
  verificada: { titulo: 'Verificación completada', icono: CheckCircle2, clase: 'text-primary' },
  expirada: { titulo: 'La verificación expiró', icono: Clock, clase: 'text-amber-600' },
  error: { titulo: 'No se pudo verificar', icono: AlertTriangle, clase: 'text-destructive' },
};

/** Pequeño indicador del estado de la verificación, para mostrarlo junto al botón de pagar. */
export function CloudflareEstadoBadge({ captcha }: { captcha: Pick<TurnstileGate, 'status' | 'enabled'> }) {
  if (!captcha.enabled) return null;
  const { titulo, icono: Icono, clase } = ESTADO_UI[captcha.status];
  return (
    <p className={`mt-4 flex items-center justify-center gap-1.5 text-xs ${clase}`} role="status" aria-live="polite">
      <Icono className={`h-3.5 w-3.5 ${captcha.status === 'cargando' ? 'animate-spin' : ''}`} />
      Verificación de seguridad: {titulo.toLowerCase()}
    </p>
  );
}

/**
 * Modal que gestiona los estados de Cloudflare Turnstile (cargando, pendiente, verificada, expirada, error)
 * para MembershipPayment y Checkout. Úsalo junto con `useCloudflareGate`.
 */
export default function CloudflareVerificacionModal({ open, onOpenChange, captcha, contexto = 'este pago' }: Props) {
  const { titulo, icono: Icono, clase } = ESTADO_UI[captcha.status];
  const verificada = captcha.status === 'verificada';
  const reintentable = captcha.status === 'error' || captcha.status === 'expirada';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" /> Verificación de seguridad
          </DialogTitle>
          <DialogDescription>
            Cloudflare confirma que eres una persona antes de continuar con {contexto}. No guardamos datos adicionales.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4" aria-live="polite">
          <div className={`flex items-center gap-2 text-sm font-medium ${clase}`} role="status">
            <Icono className={`h-4 w-4 ${captcha.status === 'cargando' ? 'animate-spin' : ''}`} />
            {titulo}
          </div>

          {/* Con la verificación vigente no se vuelve a montar el widget: su token ya está en el hook. */}
          {open && !verificada ? captcha.modalWidget : null}

          {captcha.message && !verificada ? (
            <p className="text-xs text-muted-foreground">{captcha.message}</p>
          ) : null}

          {verificada ? (
            <p className="text-xs text-muted-foreground">Listo. Continuamos con tu solicitud…</p>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          {reintentable ? (
            <Button type="button" onClick={captcha.reset}>
              Reintentar verificación
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
