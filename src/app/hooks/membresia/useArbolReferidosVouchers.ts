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
import { usePagosMembresiaRealtime } from '@/app/realtime/usePagosMembresiaRealtime';
import { usePerfilRealtime } from '@/app/realtime/usePerfilRealtime';
import { getMembresiaSeguridadReferidosMiRed } from '@/app/services/admin/arbolReferidosVouchersService';
import type { RespuestaArbol as DatosArbol } from '@/app/services/referidos/redComisionesTipos';

export function useArbolReferidosVouchers<RespuestaArbol extends { resumen?: { totalReferidos?: number }; paginacion?: DatosArbol['paginacion'] }>(desdePerfil = false) {
  const [data, setData] = useState<RespuestaArbol | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [actualizando, setActualizando] = useState(false);
  const tieneDatos = useRef(false);
  const solicitudActual = useRef(0);
  const [pagina, setPagina] = useState(1);
  const [limite, setLimite] = useState(10);

  // Solo la primera carga reemplaza el árbol por el spinner. Las siguientes (botón Actualizar o aviso en vivo)
  // refrescan los datos en su sitio: no se pierden los nodos abiertos/cerrados ni se vuelve a mostrar «Consultando…».
  const cargar = useCallback(async (silencioso = false) => {
    const solicitud = ++solicitudActual.current;
    const enSitio = silencioso || tieneDatos.current;
    if (enSitio) setActualizando(true); else setCargando(true);
    if (!silencioso) setError('');
    try {
      const response = await getMembresiaSeguridadReferidosMiRed(desdePerfil, pagina, limite);
      if (solicitud !== solicitudActual.current) return;
      setData(response?.data || null);
      tieneDatos.current = true;
      if (response?.data?.paginacion?.pagina && response.data.paginacion.pagina !== pagina) {
        setPagina(response.data.paginacion.pagina);
      }
      setError('');
    } catch (err: any) {
      if (solicitud !== solicitudActual.current) return;
      // Un fallo en una actualización en vivo no debe tapar los datos que ya se están viendo.
      if (!silencioso) setError(err?.message || 'No fue posible consultar tu árbol de referidos.');
    } finally {
      if (solicitud === solicitudActual.current) {
        setCargando(false);
        setActualizando(false);
      }
    }
  }, [desdePerfil, pagina, limite]);

  useEffect(() => {
    void cargar();
    return () => { solicitudActual.current++; };
  }, [cargar]);

  // Comisiones y red en tiempo real: cada cambio del servidor actualiza el árbol sin recargar la página.
  useComisionesRealtime(() => cargar(true));
  // Una renovación sin comisión no avisa por comisiones: se entera por el aviso de pagos de membresía.
  usePagosMembresiaRealtime(() => cargar(true));
  usePerfilRealtime(desdePerfil, () => cargar(true), 'enlaces');

  const totalNodos = useMemo(() => data?.resumen?.totalReferidos || 0, [data]);

  return { data, cargando, error, actualizando, cargar, totalNodos, paginacion: data?.paginacion,
    cambiarPagina: setPagina, cambiarLimite: (valor: number) => { setLimite(valor); setPagina(1); } };
}
