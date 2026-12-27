/** CRUD paginado de conceptos de facturación: filtros, guardado, activación y carga inicial. */
import { useCallback, useRef, useState } from 'react';
import { useDebouncedValue } from '@/app/hooks/compras/useDebouncedValue';
import { useListadoPaginado } from '@/app/hooks/useListadoPaginado';
import {
  cambiarEstadoConceptoFacturacion, cargarConceptosIniciales, guardarConceptoFacturacion, listarConceptosFacturacion,
} from '@/app/services/facturacion/conceptoFacturacionService';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import { datosConcepto, LIMITES_CONCEPTO } from '@/app/utils/facturacionServicios';
import type { BorradorConcepto, ConceptoFacturacion } from '@/app/types/facturacionServicios';

export type FiltroEstadoConcepto = '' | 'activos' | 'inactivos';

export function useConceptosFacturacion() {
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<FiltroEstadoConcepto>('');
  const q = useDebouncedValue(busqueda.trim().slice(0, LIMITES_CONCEPTO.busqueda));
  const lista = useListadoPaginado<ConceptoFacturacion>(
    (page, limit) => listarConceptosFacturacion({ page, limit, q, activo: estado ? estado === 'activos' : undefined }),
    { clave: `${estado}|${q}`, tamano: 50 },
  );
  const { recargar } = lista;
  const [ocupado, setOcupado] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState('');
  const enVuelo = useRef(false);

  /** Una sola escritura a la vez; el mensaje del backend se muestra tal cual. */
  const escribir = useCallback(async (accion: () => Promise<string>): Promise<boolean> => {
    if (enVuelo.current) return false;
    enVuelo.current = true;
    setOcupado(true);
    setErrorAccion(null);
    setMensaje('');
    try {
      setMensaje(await accion());
      recargar();
      return true;
    } catch (e) {
      setErrorAccion(extractApiErrorMessage(e));
      return false;
    } finally {
      enVuelo.current = false;
      setOcupado(false);
    }
  }, [recargar]);

  const guardar = useCallback((id: string | null, borrador: BorradorConcepto) =>
    escribir(async () => { await guardarConceptoFacturacion(id, datosConcepto(borrador)); return 'Concepto guardado.'; }), [escribir]);
  const alternarEstado = useCallback((c: ConceptoFacturacion) =>
    escribir(async () => { await cambiarEstadoConceptoFacturacion(c.id, !c.activo); return c.activo ? 'Concepto inactivado.' : 'Concepto activado.'; }), [escribir]);
  const cargarIniciales = useCallback(() => escribir(cargarConceptosIniciales), [escribir]);

  return {
    lista,
    errorCarga: lista.error ? extractApiErrorMessage(lista.error) : null,
    errorAccion, mensaje, ocupado,
    busqueda, setBusqueda, estado, setEstado,
    guardar, alternarEstado, cargarIniciales,
  };
}
