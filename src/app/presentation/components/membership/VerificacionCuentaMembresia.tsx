import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, KeyRound, Mail, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getGovernedAccountActivationPath,
  getGovernedLoginPath,
  isGovernedPathConfigured,
} from '@/app/services/governedNavigation';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';

export type EstadoVerificacionCuenta = 'verificada' | 'ya-verificado' | 'token-invalido' | 'servidor';

export type EstadoMembresiaVerificacion = 'activa' | 'vencida' | 'inactiva' | 'sin-membresia';

const ESTADO_MEMBRESIA_UI: Record<EstadoMembresiaVerificacion, { etiqueta: string; detalle: string; clase: string }> = {
  activa: { etiqueta: 'Membresía activa', detalle: 'Tu membresía está vigente.', clase: 'bg-primary/10 text-primary border-primary/20' },
  vencida: { etiqueta: 'Membresía vencida', detalle: 'Tu membresía venció. Renuévala para volver a usar tus beneficios.', clase: 'bg-destructive/10 text-destructive border-destructive/20' },
  inactiva: { etiqueta: 'Membresía inactiva', detalle: 'Tu membresía aún no está activa. Si ya pagaste, se activará en breve.', clase: 'bg-muted text-muted-foreground border-border' },
  'sin-membresia': { etiqueta: 'Sin membresía', detalle: 'Esta cuenta no tiene una membresía asociada.', clase: 'bg-muted text-muted-foreground border-border' },
};

export interface VerificacionCuentaMembresiaProps {
  estado: EstadoVerificacionCuenta;
  /** Estado de la membresía asociada a la cuenta (lo calcula el backend al verificar). */
  membresia?: EstadoMembresiaVerificacion;
  /** Fecha de vencimiento ISO de la membresía (opcional). */
  vence?: string;
  /** Nombre del titular para el saludo (opcional). */
  nombre?: string;
  /** Destino explícito (query `redirect`); debe ser una ruta interna. Tiene prioridad sobre la parametrización. */
  redirectPath?: string;
  /** Texto del botón (query `redirectLabel`); por defecto «Iniciar sesión». */
  redirectLabel?: string;
}

const esRutaInterna = (value: string): boolean =>
  value.startsWith('/') && !value.startsWith('//') && !value.includes('\\');

/**
 * Destino del botón, de mayor a menor prioridad:
 * 1. `redirect` de la URL; 2. Gobernanza → Redirects «Activación de cuenta» (si está configurado);
 * 3. Login parametrizado (Gobernanza → Redirects «Login», por defecto /public/render/login).
 */
export const resolverDestinoVerificacion = (explicito?: string): string => {
  const pedido = String(explicito || '').trim();
  if (pedido && esRutaInterna(pedido)) return pedido;
  if (isGovernedPathConfigured('accountActivation')) {
    const activacion = getGovernedAccountActivationPath();
    if (activacion) return activacion;
  }
  return getGovernedLoginPath();
};

const TEXTOS_ERROR: Record<Exclude<EstadoVerificacionCuenta, 'verificada'>, { titulo: string; descripcion: string }> = {
  'ya-verificado': {
    titulo: 'Cuenta ya verificada',
    descripcion: 'Esta cuenta ya fue activada anteriormente. Puedes iniciar sesión directamente.',
  },
  servidor: {
    titulo: 'No pudimos completar la verificación',
    descripcion: 'Ocurrió un error en el servidor al verificar tu correo. Intenta de nuevo en unos minutos o contacta a soporte.',
  },
  'token-invalido': {
    titulo: 'Enlace inválido o expirado',
    descripcion: 'El enlace de activación no es válido o ha expirado. Contacta a soporte para recibir uno nuevo.',
  },
};

const PASOS = [
  { icon: Mail, texto: 'Ingresa con tu correo y la contraseña temporal que enviamos a tu bandeja de entrada' },
  { icon: KeyRound, texto: 'Al ingresar, el sistema te pedirá que crees una contraseña nueva y segura' },
  { icon: ShieldCheck, texto: 'Listo — tendrás acceso completo a tu membresía y red de referidos' },
];

/** Resultado de la verificación de cuenta creada por una membresía, con botón al login parametrizado. */
export default function VerificacionCuentaMembresia({
  estado,
  membresia,
  vence,
  nombre = '',
  redirectPath,
  redirectLabel,
}: VerificacionCuentaMembresiaProps) {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [razonSocial, setRazonSocial] = useState('');
  const [correoSoporte, setCorreoSoporte] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let activo = true;
    void fetchPerfilCorporativoPublico()
      .then((response) => {
        if (!activo) return;
        setRazonSocial(String(response?.perfil?.razon_social || '').trim());
        setCorreoSoporte(String(response?.perfil?.direccion_empresa_relacion?.correo_empresa || '').trim());
      })
      .catch(() => { if (activo) setRazonSocial(''); });
    return () => { activo = false; };
  }, []);

  const destino = resolverDestinoVerificacion(redirectPath);
  const etiqueta = String(redirectLabel || '').trim() || 'Iniciar sesión';
  const estadoUi = membresia ? ESTADO_MEMBRESIA_UI[membresia] : null;
  const fechaVence = vence && !Number.isNaN(Date.parse(vence))
    ? new Date(vence).toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })
    : '';
  const tarjetaMembresia = estadoUi ? (
    <div className={`rounded-xl border p-4 text-left space-y-1 ${estadoUi.clase}`} role="status">
      <p className="text-sm font-semibold">{estadoUi.etiqueta}</p>
      <p className="text-xs opacity-90">{estadoUi.detalle}</p>
      {membresia === 'activa' && fechaVence ? <p className="text-xs opacity-90">Vigente hasta el {fechaVence}.</p> : null}
    </div>
  ) : null;
  const anim = (extra: string): string =>
    `transition-all duration-500 ${extra} ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`;

  const boton = (
    <Button
      onClick={() => destino && navigate(destino)}
      disabled={!destino}
      className="w-full gap-2 h-11 text-sm font-semibold"
    >
      {destino ? etiqueta : 'Destino no configurado'}
      <ArrowRight className="w-4 h-4" />
    </Button>
  );

  if (estado !== 'verificada') {
    const { titulo, descripcion } = TEXTOS_ERROR[estado];
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-sm text-center space-y-6">
          <div className={`flex justify-center ${anim('')}`}>
            <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center border border-destructive/20">
              <ShieldAlert className="w-10 h-10 text-destructive" />
            </div>
          </div>
          <div className={`space-y-2 ${anim('delay-100')}`}>
            <h1 className="text-xl font-bold text-foreground">{titulo}</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">{descripcion}</p>
          </div>
          {tarjetaMembresia ? <div className={anim('delay-150')}>{tarjetaMembresia}</div> : null}
          <div className={`space-y-3 ${anim('delay-150')}`}>
            {boton}
            {estado !== 'ya-verificado' && correoSoporte ? (
              <p className="text-[11px] text-muted-foreground">
                ¿Necesitas ayuda?{' '}
                <a href={`mailto:${correoSoporte}`} className="text-primary hover:underline font-medium">Contacta soporte</a>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const titulo = razonSocial
    ? nombre ? `¡Bienvenido a ${razonSocial}, ${nombre}!` : `¡Bienvenido a ${razonSocial}!`
    : nombre ? `¡Bienvenido, ${nombre}!` : '¡Tu cuenta ha sido activada!';

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm text-center space-y-7">
        <div className={`flex justify-center ${anim('')}`}>
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/10 scale-[2] blur-2xl opacity-60" />
            <div className="relative w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
              <CheckCircle2 className="w-12 h-12 text-primary" />
            </div>
            <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-primary/70" />
          </div>
        </div>

        <div className={`space-y-3 ${anim('delay-100')}`}>
          <h1 className="text-2xl font-bold text-foreground leading-tight">{titulo}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">
            Tu cuenta fue verificada correctamente. Ya puedes ingresar a la plataforma
            con la contraseña temporal que recibiste en tu correo electrónico.
          </p>
        </div>

        {tarjetaMembresia ? <div className={anim('delay-150')}>{tarjetaMembresia}</div> : null}

        <div className={`flex items-center gap-3 ${anim('delay-150')}`}>
          <div className="flex-1 h-px bg-border/50" />
          <span className="text-[11px] text-muted-foreground uppercase tracking-widest">próximos pasos</span>
          <div className="flex-1 h-px bg-border/50" />
        </div>

        <div className={`rounded-xl border border-border/50 bg-card p-5 text-left space-y-4 ${anim('delay-200')}`}>
          {PASOS.map(({ icon: Icono, texto }) => (
            <div key={texto} className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <Icono className="w-3.5 h-3.5 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{texto}</p>
            </div>
          ))}
        </div>

        <div className={`space-y-3 ${anim('delay-300')}`}>
          {boton}
          {correoSoporte ? (
            <p className="text-[11px] text-muted-foreground">
              ¿No recibiste la contraseña temporal?{' '}
              <a href={`mailto:${correoSoporte}`} className="text-primary hover:underline font-medium">Contacta soporte</a>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
