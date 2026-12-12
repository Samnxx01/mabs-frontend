/**
 * @module
 * Carga del arbol de referidos (movido tal cual desde ArbolReferidosVouchers).
 * 
 * Capas y carga:
 * - Service: arbolReferidosVouchersService (GET /api/membresia/seguridad/referidos/mi-red).
 * - Cuando llama: al montar, por boton y en silencio por aviso de comisiones en tiempo real.
 * - Entrega data, cargando, actualizando, error, cargar y totalNodos. Cache: NO EXISTE.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { getMembresiaSeguridadReferidosMiRed } from '@/app/services/admin/arbolReferidosVouchersService';

export function useArbolReferidosVouchers<RespuestaArbol extends { resumen?: { totalReferidos?: number } }>() {
  const [data, setData] = useState<RespuestaArbol | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [actualizando, setActualizando] = useState(false);
  const tieneDatos = useRef(false);

  // Solo la primera carga reemplaza el árbol por el spinner. Las siguientes (botón Actualizar o aviso en vivo)
  // refrescan los datos en su sitio: no se pierden los nodos abiertos/cerrados ni se vuelve a mostrar «Consultando…».
  /** Lee el árbol sin marcar el estado previo (cargando/actualizando/error): seguro desde el efecto de montaje, donde ya nace en su valor inicial. */
  const leer = useCallback(async (silencioso = false) => {
    try {
      const response = await getMembresiaSeguridadReferidosMiRed();
      setData(response?.data || null);
      tieneDatos.current = true;
      setError('');
    } catch (err: unknown) {
      // Un fallo en una actualización en vivo no debe tapar los datos que ya se están viendo.
      if (!silencioso) setError((err as { message?: string } | null)?.message || 'No fue posible consultar tu árbol de referidos.');
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, []);

  /** Consulta el árbol marcando primero el estado visible (spinner la primera vez, «actualizando» después). */
  const cargar = useCallback(async (silencioso = false) => {
    const enSitio = silencioso || tieneDatos.current;
    if (enSitio) setActualizando(true); else setCargando(true);
    if (!silencioso) setError('');
    await leer(silencioso);
  }, [leer]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Falso positivo del analizador: la función invocada no escribe estado antes de su primer await (el estado previo lo marca el ajuste en render o el estado inicial); la lectura debe arrancar aquí.
  useEffect(() => { void leer(); }, [leer]);

  // Comisiones y red en tiempo real: cada cambio del servidor actualiza el árbol sin recargar la página.
  useComisionesRealtime(() => cargar(true));

  const totalNodos = useMemo(() => data?.resumen?.totalReferidos || 0, [data]);

  return { data, cargando, error, actualizando, cargar, totalNodos };
}
