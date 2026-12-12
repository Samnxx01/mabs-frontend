import { useEffect, useState } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { obtenerTerminosRegistro, type TerminosRegistro } from '@/app/services/terminosRegistroService';

/** La aceptación corresponde a la versión cargada y nunca se premarca. */
export function useTerminosRegistro() {
  const [documento, setDocumento] = useState<TerminosRegistro | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aceptado, setAceptado] = useState(false);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let vigente = true;
    setCargando(true); setError(''); setDocumento(null); setAceptado(false);
    obtenerTerminosRegistro().then(({ documento }) => {
      if (vigente) setDocumento(documento);
    }).catch(() => {
      if (vigente) setError('No pudimos cargar los términos y condiciones.');
    }).finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [intento]);
  // Versión publicada mientras el formulario está abierto: se carga la nueva y hay que volver a aceptarla.
  useContenidoPublicoEnVivo('terminos-registro', () => {
    obtenerTerminosRegistro().then(({ documento: nuevo }) => {
      if (nuevo?.id === documento?.id) return;
      setDocumento(nuevo); setAceptado(false); setError('');
    }).catch(() => {
      // Se conserva la versión ya cargada; el servidor valida la aceptación al registrar.
    });
  });
  return { documento, cargando, error, aceptado, setAceptado, reintentar: () => setIntento(v => v + 1) };
}
