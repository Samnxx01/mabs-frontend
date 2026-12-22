/**
 * @module
 * Catálogo de tipos de pago para elegir una duración.
 *
 * Capas y carga:
 * - Service: configuracionmembresiaService#cargarOpcionesPagoMembresia; presentación: application/membresia/catalogoTipoPago.
 * - Cuándo llama: al activarse (abrir la ventana), al pedir reintento y cuando el socket avisa que cambió la
 *   parametrización de membresía. Ignora la respuesta si se desactiva antes.
 * - Entrega: opciones, cargando, error y recargar. Sin caché.
 */
import { useCallback, useEffect, useState } from 'react';
import { cargarOpcionesPagoMembresia } from '@/app/services/admin/configuracionmembresiaService';
import { textoDuracion } from '@/app/services/admin/membresiaEdicionService';
import { opcionesTipoPago, type TipoPagoCatalogo, tiposParaBeneficio } from '@/app/application/membresia/catalogoTipoPago';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';

export function useCatalogoTipoPago(activo: boolean) {
  const [tipos, setTipos] = useState<TipoPagoCatalogo[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    setCargando(true);
    setError('');
    cargarOpcionesPagoMembresia()
      .then(({ tiposPago }) => { if (vigente) setTipos(tiposPago); })
      .catch((causa) => {
        if (!vigente) return;
        setTipos([]);
        setError(causa instanceof Error ? causa.message : 'No se pudo cargar el catálogo de tipos de pago.');
      })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [activo, intento]);

  const recargar = useCallback(() => setIntento(actual => actual + 1), []);

  // Tiempo real: si el catálogo cambia en esta u otra sesión, la ventana abierta se actualiza.
  useParametrizacionRealtime(['membresia-parametrizacion'], recargar, activo);

  return { opciones: opcionesTipoPago(tipos, textoDuracion), beneficios: tiposParaBeneficio(tipos, textoDuracion), cargando, error, recargar };
}
