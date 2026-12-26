/**
 * Hook del selector de devolución de compra en las notas: carga las devoluciones del tenant (las 200 más recientes, el
 * máximo que admite el listado) con la caché del módulo y arma las opciones y el aviso con las reglas puras de
 * `utils/compras/devolucionParaNota`. La caché comparte prefijo con la lista de devoluciones, así que los eventos en
 * tiempo real que la invalidan también refrescan este selector.
 * EN: Purchase-return picker hook for purchase notes.
 */
import { useMemo } from 'react';
import { useConsultaCache } from './useConsultaCache';
import { CLAVES_COMPRAS, claveFiltros } from '@/app/stores/comprasCacheStore';
import { listarDevoluciones } from '@/app/services/compras/devolucionCompraService';
import { avisoDevolucionNota, opcionesDevolucionNota } from '@/app/utils/compras/devolucionParaNota';

const FILTROS = { page: 1, limit: 200 };

/**
 * @param elegidaId Devolución ya elegida en el formulario (se conserva en las opciones).
 * @param habilitado Carga diferida.
 * @returns Opciones del `<select>`, aviso si aún no está despachada, estado de carga y error.
 */
export function useDevolucionesParaNota(elegidaId: string, habilitado = true) {
  const clave = `${CLAVES_COMPRAS.devolucionesLista}${claveFiltros(FILTROS)}`;
  const { data, cargando, error } = useConsultaCache(clave, (signal) => listarDevoluciones(FILTROS, signal), { habilitado, ttlMs: 30_000 });
  const items = useMemo(() => data?.items ?? [], [data]);
  const opciones = useMemo(() => opcionesDevolucionNota(items, elegidaId), [items, elegidaId]);
  const aviso = useMemo(() => avisoDevolucionNota(items, elegidaId), [items, elegidaId]);
  return { opciones, aviso, cargando, error };
}
