import { useCallback, useMemo, useRef, useState } from 'react';
import carritoService, { type AuditoriaWompiResponse } from '@/app/services/carritoService';
import { resumirRespuestaWompi } from './wompiRespuestaResumen';

/**
 * Consulta bajo demanda la respuesta cruda de Wompi de una auditoría de pago (GET auditorias-productos?auditoriaId=, misma ruta que el listado).
 * No viaja en el listado porque el objeto puede ser grande; solo se pide al abrir el visor.
 * Ignora respuestas atrasadas si el usuario abre otra auditoría antes de que termine la anterior.
 */
export function useWompiResponseAuditoria() {
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<AuditoriaWompiResponse | null>(null);
  const peticion = useRef(0);

  const abrir = useCallback(async (auditoriaId: string): Promise<void> => {
    const actual = ++peticion.current;
    setAbierto(true);
    setCargando(true);
    setError(null);
    setDetalle(null);
    try {
      const resultado = await carritoService.obtenerWompiResponseAuditoria(auditoriaId);
      if (actual === peticion.current) setDetalle(resultado);
    } catch (e) {
      if (actual === peticion.current) setError(e instanceof Error ? e.message : 'No se pudo consultar la respuesta de Wompi.');
    } finally {
      if (actual === peticion.current) setCargando(false);
    }
  }, []);

  const cerrar = useCallback((): void => { peticion.current++; setAbierto(false); }, []);

  /** JSON con sangría para mostrar; cadena vacía si la auditoría no guardó respuesta. */
  const json = detalle?.wompiResponse ? JSON.stringify(detalle.wompiResponse, null, 2) : '';

  /** Resumen en lenguaje claro de la respuesta (null si la auditoría no guardó respuesta). */
  const resumen = useMemo(() => (detalle?.wompiResponse ? resumirRespuestaWompi(detalle.wompiResponse) : null), [detalle]);

  return { abierto, cargando, error, detalle, json, resumen, abrir, cerrar };
}
