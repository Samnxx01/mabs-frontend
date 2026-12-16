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
import { usePerfilRealtime } from '@/app/realtime/usePerfilRealtime';
import { getMembresiaSeguridadReferidosMiRed } from '@/app/services/admin/arbolReferidosVouchersService';

export function useArbolReferidosVouchers<RespuestaArbol extends { resumen?: { totalReferidos?: number } }>(desdePerfil = false) {
  const [data, setData] = useState<RespuestaArbol | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [actualizando, setActualizando] = useState(false);
  const tieneDatos = useRef(false);

  // Solo la primera carga reemplaza el árbol por el spinner. Las siguientes (botón Actualizar o aviso en vivo)
  // refrescan los datos en su sitio: no se pierden los nodos abiertos/cerrados ni se vuelve a mostrar «Consultando…».
  const cargar = useCallback(async (silencioso = false) => {
    const enSitio = silencioso || tieneDatos.current;
    if (enSitio) setActualizando(true); else setCargando(true);
    if (!silencioso) setError('');
    try {
      const response = await getMembresiaSeguridadReferidosMiRed(desdePerfil);
      setData(response?.data || null);
      tieneDatos.current = true;
      setError('');
    } catch (err: any) {
      // Un fallo en una actualización en vivo no debe tapar los datos que ya se están viendo.
      if (!silencioso) setError(err?.message || 'No fue posible consultar tu árbol de referidos.');
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, [desdePerfil]);

  useEffect(() => { void cargar(); }, [cargar]);

  // Comisiones y red en tiempo real: cada cambio del servidor actualiza el árbol sin recargar la página.
  useComisionesRealtime(() => cargar(true));
  usePerfilRealtime(desdePerfil, () => cargar(true), 'enlaces');

  const totalNodos = useMemo(() => data?.resumen?.totalReferidos || 0, [data]);

  return { data, cargando, error, actualizando, cargar, totalNodos };
}
