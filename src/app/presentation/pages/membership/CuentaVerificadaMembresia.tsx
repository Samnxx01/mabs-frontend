import { useSearchParams } from 'react-router-dom';
import VerificacionCuentaMembresia, {
  type EstadoMembresiaVerificacion,
  type EstadoVerificacionCuenta,
} from '@/app/presentation/components/membership/VerificacionCuentaMembresia';

const ERRORES: EstadoVerificacionCuenta[] = ['ya-verificado', 'token-invalido', 'servidor'];
const ESTADOS_MEMBRESIA: EstadoMembresiaVerificacion[] = ['activa', 'vencida', 'inactiva', 'sin-membresia'];

/**
 * Destino del redirect de GET /api/verificar/:token?origen=membresia (enlace del correo de activación de membresía).
 * Independiente de /activar-cuenta. Query: `nombre`, `error`, `membresia` (activa|vencida|inactiva|sin-membresia), `vence`.
 */
export default function CuentaVerificadaMembresia() {
  const [params] = useSearchParams();
  const error = String(params.get('error') || '').trim();
  const estado: EstadoVerificacionCuenta = !error
    ? 'verificada'
    : ERRORES.includes(error as EstadoVerificacionCuenta) ? (error as EstadoVerificacionCuenta) : 'token-invalido';
  const m = String(params.get('membresia') || '').trim();
  const membresia = ESTADOS_MEMBRESIA.includes(m as EstadoMembresiaVerificacion) ? (m as EstadoMembresiaVerificacion) : undefined;

  return (
    <VerificacionCuentaMembresia
      estado={estado}
      membresia={membresia}
      vence={params.get('vence') || undefined}
      nombre={params.get('nombre') ?? ''}
      redirectPath={params.get('redirect') || ''}
      redirectLabel={params.get('redirectLabel') || ''}
    />
  );
}
