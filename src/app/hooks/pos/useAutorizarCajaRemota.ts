/**
 * Página del supervisor que abre el link de autorización remota (`?t=<token>`): lee la solicitud con su propia sesión,
 * aprueba con su PIN personal o rechaza con motivo. El token se valida con su formato antes de pedir nada y nunca se
 * guarda; los botones se bloquean mientras la petición está en curso y no se reintentan solos.
 * EN: Remote register-authorization page state (supervisor side).
 */
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { autorizacionRemotaService, type DetalleAutorizacionRemota } from '@/app/services/cajasParametrizacionService';
import { tokenValido } from '@/app/services/pos/supervisorPos';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';

export function useAutorizarCajaRemota() {
  const [params] = useSearchParams();
  const token = tokenValido(params.get('t'));
  const [lectura, setLectura] = useState<{ token: string | null; detalle: DetalleAutorizacionRemota | null; error: string }>({ token: null, detalle: null, error: '' });
  const [pin, setPin] = useState('');
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState<'APROBAR' | 'RECHAZAR' | null>(null);

  // Lee la solicitud del token actual; la respuesta se descarta si el token cambió antes de llegar.
  useEffect(() => {
    if (!token) return undefined;
    let vigente = true;
    autorizacionRemotaService.ver(token)
      .then((detalle) => { if (vigente) setLectura({ token, detalle, error: '' }); })
      .catch((e: unknown) => { if (vigente) setLectura({ token, detalle: null, error: extractApiErrorMessage(e) }); });
    return () => { vigente = false; };
  }, [token]);

  const cargando = Boolean(token) && lectura.token !== token;
  const detalle = lectura.token === token ? lectura.detalle : null;
  const pendiente = detalle?.estado === 'PENDIENTE';
  const pinValido = /^\d{4,8}$/.test(pin);

  const decidir = useCallback(async (accion: 'APROBAR' | 'RECHAZAR') => {
    if (!token || !pendiente || enviando || (accion === 'APROBAR' && !pinValido)) return;
    setEnviando(accion);
    try {
      const r = accion === 'APROBAR' ? await autorizacionRemotaService.aprobar(token, pin) : await autorizacionRemotaService.rechazar(token, motivo.trim());
      toast.success(accion === 'APROBAR' ? 'Autorizado: el POS de la cajera continúa solo.' : 'Solicitud rechazada: la cajera ya lo ve en su POS.');
      setLectura((l) => (l.detalle ? { ...l, detalle: { ...l.detalle, estado: r?.estado === 'RECHAZADA' ? 'RECHAZADA' : (accion === 'APROBAR' ? 'APROBADA' : 'RECHAZADA') } } : l));
    } catch (e) {
      toast.error(extractApiErrorMessage(e));
    } finally {
      setPin('');
      setEnviando(null);
    }
  }, [token, pendiente, enviando, pinValido, pin, motivo]);

  return {
    tokenValido: Boolean(token), cargando, detalle, error: lectura.token === token ? lectura.error : '', pendiente,
    pin, cambiarPin: (v: string) => setPin(v.replace(/\D/g, '').slice(0, 8)), pinValido,
    motivo, setMotivo: (v: string) => setMotivo(v.slice(0, 200)), enviando,
    aprobar: () => decidir('APROBAR'), rechazar: () => decidir('RECHAZAR'),
  };
}
