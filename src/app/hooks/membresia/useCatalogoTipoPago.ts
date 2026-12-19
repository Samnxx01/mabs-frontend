/**
 * @module
 * Catálogo de tipos de pago para elegir una duración.
 *
 * Capas y carga:
 * - Service: configuracionmembresiaService#cargarOpcionesPagoMembresia; presentación: application/membresia/catalogoTipoPago.
 * - Cuándo llama: al activarse (abrir la ventana) y al pedir reintento. Ignora la respuesta si se desactiva antes.
 * - Entrega: opciones, cargando, error y recargar. Sin caché.
 */
import { useCallback, useEffect, useState } from 'react';
import { cargarOpcionesPagoMembresia } from '@/app/services/admin/configuracionmembresiaService';
import { textoDuracion } from '@/app/services/admin/membresiaEdicionService';
import { opcionesTipoPago, type OpcionTipoPago } from '@/app/application/membresia/catalogoTipoPago';

export function useCatalogoTipoPago(activo: boolean) {
  const [opciones, setOpciones] = useState<OpcionTipoPago[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    setCargando(true);
    setError('');
    cargarOpcionesPagoMembresia()
      .then(({ tiposPago }) => { if (vigente) setOpciones(opcionesTipoPago(tiposPago, textoDuracion)); })
      .catch((causa) => {
        if (!vigente) return;
        setOpciones([]);
        setError(causa instanceof Error ? causa.message : 'No se pudo cargar el catálogo de tipos de pago.');
      })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [activo, intento]);

  const recargar = useCallback(() => setIntento(actual => actual + 1), []);

  return { opciones, cargando, error, recargar };
}
